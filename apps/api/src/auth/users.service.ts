import { Injectable } from '@nestjs/common';
import type { MeDto } from '@unboxtalent/shared';
import type { SessionUser } from '../platform/access.service.js';
import { AccessService } from '../platform/access.service.js';
import { AuditService } from '../platform/audit.service.js';
import { NotificationsService } from '../platform/notifications.service.js';
import { SettingsService } from '../platform/settings.service.js';
import { PrismaService } from '../prisma.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly settings: SettingsService,
  ) {}

  async me(user: SessionUser): Promise<MeDto> {
    const [unreadNotifications, athlete, scout, access] = await Promise.all([
      this.prisma.notification.count({ where: { userId: user.id, readAt: null } }),
      this.prisma.athlete.findUnique({ where: { userId: user.id }, select: { id: true } }),
      this.prisma.scoutProfile.findUnique({ where: { userId: user.id }, select: { id: true } }),
      this.access.scoutAccess(user),
    ]);
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      status: user.status,
      statusReason: user.statusReason,
      roles: user.roles,
      adminPermissions: user.permissions,
      deletionRequestedAt: user.deletionRequestedAt?.toISOString() ?? null,
      unreadNotifications,
      onboarded: !((user.roles.includes('ATHLETE') && !athlete) || (user.roles.includes('SCOUT') && !scout)),
      scoutAccess: access !== undefined,
    };
  }

  async rename(user: SessionUser, name: string): Promise<void> {
    await this.prisma.user.update({ where: { id: user.id }, data: { name } });
    await this.audit.log({
      actorId: user.id,
      action: 'user.update',
      entityType: 'User',
      entityId: user.id,
      metadata: { fields: ['name'] },
    });
  }

  /** Hides everything now. A background job erases the account after the grace period. */
  async requestDeletion(user: SessionUser): Promise<void> {
    const { deletionGraceDays } = await this.settings.get();
    await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      await tx.user.update({ where: { id: user.id }, data: { deletionRequestedAt: now } });
      await tx.athlete.updateMany({
        where: { userId: user.id, status: { not: 'RESTRICTED' } },
        data: { status: 'DEACTIVATED', featured: false },
      });
      await tx.connectionRequest.updateMany({
        where: { status: 'PENDING', athlete: { userId: user.id } },
        data: { status: 'DECLINED', respondedAt: now },
      });
      await tx.connectionRequest.updateMany({
        where: { status: 'PENDING', scout: { userId: user.id } },
        data: { status: 'WITHDRAWN', respondedAt: now },
      });
      const consents = await tx.guardianRelationship.findMany({
        where: { guardianId: user.id, status: 'GRANTED' },
        select: { id: true, athlete: { select: { id: true, userId: true } } },
      });
      for (const { id, athlete } of consents) {
        await tx.guardianRelationship.update({
          where: { id },
          data: { status: 'WITHDRAWN', withdrawnAt: now },
        });
        await tx.athlete.updateMany({
          where: { id: athlete.id, status: { not: 'RESTRICTED' } },
          data: { status: 'DEACTIVATED', featured: false },
        });
        await this.notifications.notify(
          athlete.userId,
          {
            title: 'Your guardian closed their account',
            body: 'Your profile is hidden until another parent or guardian gives consent.',
            href: '/athlete/account',
          },
          tx,
        );
      }
      await this.audit.log(
        { actorId: user.id, action: 'user.deletion_requested', entityType: 'User', entityId: user.id },
        tx,
      );
      await this.notifications.notify(
        user.id,
        {
          title: 'Your account will be deleted',
          body: `Everything is hidden now and will be erased in ${deletionGraceDays} days. Sign in before then if you change your mind.`,
          href: '/account',
        },
        tx,
      );
    });
  }

  async cancelDeletion(user: SessionUser): Promise<void> {
    await this.prisma.user.update({ where: { id: user.id }, data: { deletionRequestedAt: null } });
    await this.audit.log({
      actorId: user.id,
      action: 'user.deletion_cancelled',
      entityType: 'User',
      entityId: user.id,
    });
  }
}
