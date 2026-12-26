import { Injectable, Logger } from '@nestjs/common';
import { Cron, Interval } from '@nestjs/schedule';
import * as Sentry from '@sentry/node';
import { daysFromNow } from '../common/util.js';
import { AuditService } from '../platform/audit.service.js';
import { EmailService } from '../platform/email.service.js';
import { NotificationsService } from '../platform/notifications.service.js';
import { SettingsService } from '../platform/settings.service.js';
import { StorageService } from '../platform/storage.service.js';
import { PrismaService } from '../prisma.js';

/** Every job can run twice, or on several instances at once, without doing anything twice. */
@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly notifications: NotificationsService,
    private readonly settings: SettingsService,
    private readonly storage: StorageService,
    private readonly audit: AuditService,
  ) {}

  @Interval(5000)
  sendEmail(): Promise<void> {
    return this.guard('email', () => this.email.sendDue());
  }

  @Cron('7 * * * *')
  hourly(): Promise<void> {
    return this.guard('hourly', async () => {
      await this.expireConnections();
      await this.expireScouts();
      await this.purgeAccounts();
    });
  }

  private async guard(name: string, job: () => Promise<void>): Promise<void> {
    try {
      await job();
    } catch (error) {
      this.logger.error(`Job ${name} failed: ${error instanceof Error ? error.message : String(error)}`);
      Sentry.captureException(error);
    }
  }

  async expireConnections(): Promise<void> {
    const rows = await this.prisma.connectionRequest.updateManyAndReturn({
      where: { status: 'PENDING', expiresAt: { lte: new Date() } },
      data: { status: 'EXPIRED' },
      select: { scout: { select: { userId: true } }, athlete: { select: { displayName: true } } },
    });
    for (const row of rows) {
      await this.notifications.notify(row.scout.userId, {
        title: 'A contact request expired',
        body: `${row.athlete.displayName} did not answer in time.`,
        href: '/scout/requests',
        email: false,
      });
    }
  }

  async expireScouts(): Promise<void> {
    const rows = await this.prisma.scoutProfile.updateManyAndReturn({
      where: { verification: 'VERIFIED', verifiedUntil: { lte: new Date() } },
      data: { verification: 'EXPIRED' },
      select: { id: true, userId: true },
    });
    for (const row of rows) {
      await this.prisma.verificationCase.updateMany({
        where: { scoutProfileId: row.id, status: 'VERIFIED' },
        data: { status: 'EXPIRED' },
      });
      await this.notifications.notify(row.userId, {
        title: 'Your scout verification needs renewing',
        body: 'Submit up-to-date documents to get back into player discovery.',
        href: '/scout/organisation',
      });
    }
  }

  /** Erases accounts whose grace period is over: files first, then every personal record. */
  async purgeAccounts(): Promise<void> {
    const { deletionGraceDays } = await this.settings.get();
    const due = await this.prisma.user.findMany({
      where: { deletionRequestedAt: { lte: daysFromNow(-deletionGraceDays) } },
      select: { id: true, email: true, athlete: { select: { id: true } } },
      take: 50,
    });
    for (const user of due) {
      const files = await this.prisma.mediaAsset.findMany({
        where: {
          OR: [
            { ownerId: user.id },
            { athleteId: user.athlete?.id ?? undefined, NOT: { athleteId: null } },
          ].slice(0, user.athlete ? 2 : 1),
        },
        select: { storageKey: true, thumbKey: true },
      });
      await this.storage.remove(files.flatMap((file) => [file.storageKey, file.thumbKey]));
      await this.prisma.$transaction(async (tx) => {
        await tx.emailOutbox.deleteMany({ where: { to: user.email } });
        await tx.user.deleteMany({ where: { id: user.id } });
        await this.audit.log(
          { actorId: null, action: 'user.purged', entityType: 'User', entityId: user.id },
          tx,
        );
      });
    }
  }
}
