import { Inject, Injectable, Logger } from '@nestjs/common';
import type { TestMessageDto } from '@unboxtalent/shared';
import { createTransport, type Transporter } from 'nodemailer';
import { notFound } from '../common/errors.js';
import { CONFIG, type Config } from '../config.js';
import { type Db, PrismaService } from '../prisma.js';

const MAX_ATTEMPTS = 6;
const TEST_MODE_NOTE = 'Not sent: test mode';

/**
 * Messages are written to an outbox, inside the caller's transaction where there is one, and sent by a
 * background job. A mail outage therefore delays messages instead of failing requests.
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly transport?: Transporter;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(CONFIG) private readonly config: Config,
  ) {
    if (config.SMTP_URL) this.transport = createTransport(config.SMTP_URL);
  }

  async queue(to: string, subject: string, lines: string[], db: Db = this.prisma): Promise<void> {
    const body = [...lines, 'unboxtalent will never ask you for money or for your password.'].join('\n\n');
    await db.emailOutbox.create({
      data: {
        to,
        subject,
        body,
        // Closed from the start, so that adding a mail server later does not send old test messages.
        ...(this.config.TEST_MODE && { failedAt: new Date(), lastError: TEST_MODE_NOTE }),
      },
    });
    if (!this.transport && this.config.NODE_ENV === 'development') {
      this.logger.log(`Email not sent (no SMTP_URL). To: ${to}. Subject: ${subject}\n${body}`);
    }
  }

  /** The newest messages of a test site, including their one-time links. Closed everywhere else. */
  async testMailbox(): Promise<TestMessageDto[]> {
    if (!this.config.TEST_MODE) throw notFound('That page');
    const rows = await this.prisma.emailOutbox.findMany({
      where: { lastError: TEST_MODE_NOTE },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return rows.map(({ id, to, subject, body, createdAt }) => ({
      id,
      to,
      subject,
      body: body ?? '',
      createdAt: createdAt.toISOString(),
    }));
  }

  async sendDue(limit = 20): Promise<void> {
    if (!this.transport) return;
    // Claiming a row pushes its next attempt into the future, so two instances never send the same message.
    const due = await this.prisma.$queryRaw<
      { id: string; to: string; subject: string; body: string; attempts: number }[]
    >`
      UPDATE email_outbox SET attempts = attempts + 1, "nextAttemptAt" = now() + (interval '1 minute' * power(2, attempts))
      WHERE id IN (
        SELECT id FROM email_outbox
        WHERE "sentAt" IS NULL AND "failedAt" IS NULL AND "nextAttemptAt" <= now()
        ORDER BY "createdAt" LIMIT ${limit} FOR UPDATE SKIP LOCKED
      )
      RETURNING id, "to", subject, body, attempts`;
    for (const message of due) {
      try {
        await this.transport.sendMail({
          from: this.config.EMAIL_FROM,
          to: message.to,
          subject: message.subject,
          text: message.body,
          html: toHtml(message.body),
        });
        await this.prisma.emailOutbox.update({
          where: { id: message.id },
          data: { sentAt: new Date(), body: null, lastError: null },
        });
      } catch (error) {
        const lastError = error instanceof Error ? error.message.slice(0, 300) : 'Unknown error';
        const failed = message.attempts >= MAX_ATTEMPTS;
        this.logger.warn(`Email ${message.id} attempt ${message.attempts} failed: ${lastError}`);
        await this.prisma.emailOutbox.update({
          where: { id: message.id },
          data: { lastError, ...(failed && { failedAt: new Date(), body: null }) },
        });
      }
    }
  }
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function toHtml(body: string): string {
  const paragraphs = body
    .split('\n\n')
    .map((line) =>
      escapeHtml(line).replace(
        /https?:\/\/[^\s<]+/g,
        (url) => `<a href="${url}" style="color:#0b5a3c">${url}</a>`,
      ),
    )
    .map((line) => `<p style="margin:0 0 16px">${line}</p>`)
    .join('');
  return `<div style="font:16px/1.5 Arial,sans-serif;color:#14201b;max-width:560px;margin:0 auto;padding:24px">${paragraphs}</div>`;
}
