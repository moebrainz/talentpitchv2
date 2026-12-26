import { Inject, Injectable } from '@nestjs/common';
import type { NotificationDto, Paged } from '@unboxtalent/shared';
import { CONFIG, type Config } from '../config.js';
import { paged, skipTake } from '../common/util.js';
import { type Db, PrismaService } from '../prisma.js';
import { EmailService } from './email.service.js';

const PAGE_SIZE = 20;

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  /** Creates an in-app notification and, unless told otherwise, an email that says the same thing. */
  async notify(
    userId: string,
    message: { title: string; body: string; href?: string; email?: boolean },
    db: Db = this.prisma,
  ): Promise<void> {
    const { title, body, href, email = true } = message;
    await db.notification.create({ data: { userId, title, body, href } });
    if (!email) return;
    const user = await db.user.findUnique({ where: { id: userId }, select: { email: true, status: true } });
    if (user && user.status !== 'DELETED') {
      await this.email.queue(
        user.email,
        title,
        [body, `Open unboxtalent: ${this.config.WEB_URL}${href ?? '/dashboard'}`],
        db,
      );
    }
  }

  async list(userId: string, page: number): Promise<Paged<NotificationDto>> {
    const [rows, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...skipTake(page, PAGE_SIZE),
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);
    const items = rows.map(({ id, title, body, href, readAt, createdAt }) => ({
      id,
      title,
      body,
      href,
      read: readAt !== null,
      createdAt: createdAt.toISOString(),
    }));
    return paged(items, total, page, PAGE_SIZE);
  }

  async markAllRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
  }
}
