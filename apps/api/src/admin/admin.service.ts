import { Injectable } from '@nestjs/common';
import type {
  AdminAthleteDto,
  adminAthleteQuery,
  AdminMediaDto,
  adminMediaQuery,
  adminOrganisationQuery,
  AdminOverviewDto,
  adminPermissionsSchema,
  AdminUserDto,
  adminAuditQuery,
  adminUserQuery,
  athleteAdminSchema,
  AthleteProfileDto,
  AuditLogDto,
  correctBirthDateSchema,
  mediaModerationSchema,
  Paged,
  PlatformSettings,
  SportId,
  userStatusSchema,
} from '@unboxtalent/shared';
import type { z } from 'zod';
import { AthletesService } from '../athletes/athletes.service.js';
import { conflict, forbidden, notFound } from '../common/errors.js';
import { paged, parseDay, skipTake } from '../common/util.js';
import type { Prisma } from '../generated/prisma/client.js';
import { MediaService } from '../media/media.service.js';
import { AccessService, type SessionUser } from '../platform/access.service.js';
import { AuditService } from '../platform/audit.service.js';
import { NotificationsService } from '../platform/notifications.service.js';
import { SettingsService } from '../platform/settings.service.js';
import { PrismaService } from '../prisma.js';

const PAGE_SIZE = 25;
const contains = (value: string) => ({ contains: value, mode: 'insensitive' as const });

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly settings: SettingsService,
    private readonly media: MediaService,
    private readonly athletes: AthletesService,
  ) {}

  async overview(): Promise<AdminOverviewDto> {
    const open = { status: { in: ['OPEN', 'IN_REVIEW'] } } satisfies Prisma.ReportWhereInput;
    const queue = { status: { in: ['PENDING', 'IN_REVIEW'] } } satisfies Prisma.VerificationCaseWhereInput;
    const [
      users,
      publishedProfiles,
      openVerifications,
      openReports,
      safeguardingReports,
      pendingMedia,
      activeConnections,
      oldest,
    ] = await Promise.all([
      this.prisma.user.count({ where: { status: { not: 'DELETED' } } }),
      this.prisma.athlete.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.verificationCase.count({ where: queue }),
      this.prisma.report.count({ where: open }),
      this.prisma.report.count({ where: { ...open, category: 'SAFEGUARDING' } }),
      this.prisma.mediaAsset.count({ where: { moderation: 'PENDING', purpose: { not: 'EVIDENCE' } } }),
      this.prisma.connectionRequest.count({ where: { status: { in: ['PENDING', 'ACCEPTED'] } } }),
      this.prisma.verificationCase.findFirst({
        where: queue,
        orderBy: { submittedAt: 'asc' },
        select: { submittedAt: true },
      }),
    ]);
    return {
      users,
      publishedProfiles,
      openVerifications,
      openReports,
      safeguardingReports,
      pendingMedia,
      activeConnections,
      oldestOpenVerification: oldest?.submittedAt.toISOString() ?? null,
    };
  }

  // ---- Users ----------------------------------------------------------------

  async users(query: z.infer<typeof adminUserQuery>): Promise<Paged<AdminUserDto>> {
    const where: Prisma.UserWhereInput = {
      status: query.status,
      ...(query.role && { roles: { some: { role: query.role } } }),
      ...(query.q && { OR: [{ name: contains(query.q) }, { email: contains(query.q) }] }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        include: {
          roles: true,
          adminGrants: true,
          athlete: { select: { publicId: true } },
          scoutProfile: { select: { publicId: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        ...skipTake(query.page, PAGE_SIZE),
      }),
      this.prisma.user.count({ where }),
    ]);
    const items = rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      roles: row.roles.map(({ role }) => role),
      permissions: row.adminGrants.map(({ permission }) => permission),
      status: row.status,
      statusReason: row.statusReason,
      emailVerified: row.emailVerified,
      athletePublicId: row.athlete?.publicId ?? null,
      scoutPublicId: row.scoutProfile?.publicId ?? null,
      createdAt: row.createdAt.toISOString(),
    }));
    return paged(items, total, query.page, PAGE_SIZE);
  }

  private async otherUser(actor: SessionUser, id: string) {
    if (id === actor.id) throw forbidden('You cannot change your own account here.');
    const target = await this.prisma.user.findUnique({
      where: { id },
      include: { roles: true, adminGrants: true },
    });
    if (!target) throw notFound('That user');
    return target;
  }

  async setUserStatus(actor: SessionUser, id: string, body: z.infer<typeof userStatusSchema>): Promise<void> {
    const target = await this.otherUser(actor, id);
    if (target.roles.some(({ role }) => role === 'ADMIN') && !actor.permissions.includes('SUPER')) {
      throw forbidden('Only a super administrator can change another administrator.');
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: { status: body.status, statusReason: body.status === 'ACTIVE' ? null : body.reason },
      });
      if (body.status === 'SUSPENDED') {
        const pending = { status: 'PENDING' } satisfies Prisma.ConnectionRequestWhereInput;
        await tx.connectionRequest.updateMany({
          where: { ...pending, scout: { userId: id } },
          data: { status: 'WITHDRAWN', respondedAt: new Date() },
        });
        await tx.connectionRequest.updateMany({
          where: { ...pending, athlete: { userId: id } },
          data: { status: 'DECLINED', respondedAt: new Date() },
        });
      }
      await this.audit.log(
        {
          actorId: actor.id,
          action: 'user.status',
          entityType: 'User',
          entityId: id,
          metadata: { from: target.status, to: body.status, reason: body.reason },
        },
        tx,
      );
      const words = {
        ACTIVE: 'Your account has been restored',
        RESTRICTED: 'Your account has been restricted',
        SUSPENDED: 'Your account has been suspended',
      };
      await this.notifications.notify(
        id,
        { title: words[body.status], body: body.reason, href: '/account' },
        tx,
      );
    });
  }

  async setPermissions(
    actor: SessionUser,
    id: string,
    body: z.infer<typeof adminPermissionsSchema>,
  ): Promise<void> {
    const target = await this.otherUser(actor, id);
    const permissions = [...new Set(body.permissions)];
    await this.prisma.$transaction(async (tx) => {
      await tx.adminGrant.deleteMany({ where: { userId: id } });
      await tx.userRole.deleteMany({ where: { userId: id, role: 'ADMIN' } });
      if (permissions.length) {
        await tx.userRole.create({ data: { userId: id, role: 'ADMIN' } });
        await tx.adminGrant.createMany({
          data: permissions.map((permission) => ({ userId: id, permission })),
        });
      }
      await this.audit.log(
        {
          actorId: actor.id,
          action: 'user.permissions',
          entityType: 'User',
          entityId: id,
          metadata: {
            from: target.adminGrants.map((grant) => grant.permission),
            to: permissions,
            reason: body.reason,
          },
        },
        tx,
      );
    });
  }

  // ---- Athletes -------------------------------------------------------------

  async athleteList(query: z.infer<typeof adminAthleteQuery>): Promise<Paged<AdminAthleteDto>> {
    const where: Prisma.AthleteWhereInput = {
      status: query.status,
      ...(query.sport && { sports: { some: { sportId: query.sport } } }),
      ...(query.q && { OR: [{ displayName: contains(query.q) }, { publicId: query.q.toUpperCase() }] }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.athlete.findMany({
        where,
        include: { sports: true, private: true, guardians: { orderBy: { createdAt: 'desc' }, take: 1 } },
        orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
        ...skipTake(query.page, PAGE_SIZE),
      }),
      this.prisma.athlete.count({ where }),
    ]);
    const items = await Promise.all(
      rows.map(async (row) => ({
        publicId: row.publicId,
        displayName: row.displayName,
        sports: row.sports.map((entry) => entry.sportId as SportId),
        status: row.status,
        visibility: row.visibility,
        isMinor: await this.access.isMinor(row.private!.dateOfBirth),
        consent: row.guardians[0]?.status ?? null,
        featured: row.featured,
        completeness: row.completeness,
        updatedAt: row.updatedAt.toISOString(),
      })),
    );
    return paged(items, total, query.page, PAGE_SIZE);
  }

  private async athlete(ref: string) {
    const row = await this.prisma.athlete.findUnique({ where: { publicId: ref } });
    if (!row) throw notFound('That athlete profile');
    return row;
  }

  async athleteProfile(actor: SessionUser, ref: string): Promise<AthleteProfileDto> {
    const { id } = await this.athlete(ref);
    await this.audit.log({
      actorId: actor.id,
      action: 'athlete.admin_view',
      entityType: 'Athlete',
      entityId: id,
    });
    return this.athletes.adminProfile(id);
  }

  async athleteAction(
    actor: SessionUser,
    ref: string,
    body: z.infer<typeof athleteAdminSchema>,
  ): Promise<void> {
    const row = await this.athlete(ref);
    let data: Prisma.AthleteUpdateInput;
    if (body.action === 'FEATURE') {
      const visible = await this.prisma.athlete.count({
        where: { AND: [{ id: row.id }, await this.access.visibleTo({})] },
      });
      if (!visible) throw conflict('Only profiles that anyone can see can be featured on the home page.');
      data = { featured: true };
    } else if (body.action === 'UNFEATURE') {
      data = { featured: false };
    } else if (body.action === 'RESTRICT') {
      data = { status: 'RESTRICTED', statusReason: body.reason, featured: false };
    } else {
      if (row.status !== 'RESTRICTED') throw conflict('This profile is not restricted.');
      // The owner chooses when it becomes visible again.
      data = { status: 'DEACTIVATED', statusReason: null };
    }
    await this.prisma.$transaction(async (tx) => {
      // Moderation does not count as the athlete updating their profile.
      await tx.athlete.update({ where: { id: row.id }, data: { ...data, updatedAt: row.updatedAt } });
      await this.audit.log(
        {
          actorId: actor.id,
          action: `athlete.${body.action.toLowerCase()}`,
          entityType: 'Athlete',
          entityId: row.id,
          metadata: { reason: body.reason },
        },
        tx,
      );
      if (body.action === 'RESTRICT' || body.action === 'RESTORE') {
        const title =
          body.action === 'RESTRICT'
            ? 'Your profile has been hidden by a moderator'
            : 'Your profile restriction was lifted';
        await this.notifications.notify(row.userId, { title, body: body.reason, href: '/athlete' }, tx);
      }
    });
  }

  /** A changed birth date can turn an adult into a minor, so the profile goes back to draft in that case. */
  async correctBirthDate(
    actor: SessionUser,
    ref: string,
    body: z.infer<typeof correctBirthDateSchema>,
  ): Promise<void> {
    const row = await this.athlete(ref);
    const dateOfBirth = parseDay(body.dateOfBirth);
    const consent = await this.prisma.guardianRelationship.count({
      where: { athleteId: row.id, status: 'GRANTED' },
    });
    const needsConsent = (await this.access.isMinor(dateOfBirth)) && !consent;
    await this.prisma.$transaction(async (tx) => {
      await tx.athletePrivate.update({ where: { athleteId: row.id }, data: { dateOfBirth } });
      if (needsConsent && row.status === 'PUBLISHED') {
        await tx.athlete.update({ where: { id: row.id }, data: { status: 'DEACTIVATED', featured: false } });
      }
      await this.audit.log(
        {
          actorId: actor.id,
          action: 'athlete.birth_date_corrected',
          entityType: 'Athlete',
          entityId: row.id,
          metadata: { reason: body.reason },
        },
        tx,
      );
      await this.notifications.notify(
        row.userId,
        {
          title: 'Your date of birth was corrected',
          body: needsConsent
            ? 'You now need a parent or guardian’s consent before your profile can be shown.'
            : body.reason,
          href: '/athlete/account',
        },
        tx,
      );
    });
  }

  // ---- Media ----------------------------------------------------------------

  async mediaQueue(query: z.infer<typeof adminMediaQuery>): Promise<Paged<AdminMediaDto>> {
    const where: Prisma.MediaAssetWhereInput = {
      purpose: { not: 'EVIDENCE' },
      moderation: query.state ?? 'PENDING',
    };
    const [rows, total] = await Promise.all([
      this.prisma.mediaAsset.findMany({
        where,
        include: { athlete: { select: { publicId: true, displayName: true, private: true } } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        ...skipTake(query.page, PAGE_SIZE),
      }),
      this.prisma.mediaAsset.count({ where }),
    ]);
    const items = await Promise.all(
      rows.map(async (row) => ({
        ...(await this.media.toManaged(row)),
        athlete: row.athlete
          ? {
              publicId: row.athlete.publicId,
              displayName: row.athlete.displayName,
              isMinor: await this.access.isMinor(row.athlete.private!.dateOfBirth),
            }
          : null,
      })),
    );
    return paged(items, total, query.page, PAGE_SIZE);
  }

  async moderate(actor: SessionUser, id: string, body: z.infer<typeof mediaModerationSchema>): Promise<void> {
    const row = await this.prisma.mediaAsset.findFirst({
      where: { id, purpose: { not: 'EVIDENCE' } },
      include: { athlete: { select: { publicId: true, userId: true } } },
    });
    if (!row) throw notFound('That item');
    if (row.ownerId === actor.id) throw forbidden('You cannot review your own upload.');
    await this.prisma.mediaAsset.update({
      where: { id },
      data: {
        moderation: body.state,
        moderationReason: body.reason,
        moderatedById: actor.id,
        moderatedAt: new Date(),
      },
    });
    await this.audit.log({
      actorId: actor.id,
      action: `media.${body.state.toLowerCase()}`,
      entityType: 'MediaAsset',
      entityId: id,
      metadata: { type: row.type, reason: body.reason },
    });
    if (body.state === 'APPROVED' && row.purpose === 'PROFILE_PHOTO' && row.athleteId) {
      const older = await this.prisma.mediaAsset.findMany({
        where: {
          athleteId: row.athleteId,
          purpose: 'PROFILE_PHOTO',
          id: { not: id },
          createdAt: { lt: row.createdAt },
        },
      });
      for (const asset of older) await this.media.erase(asset);
    }
    const what = row.type === 'VIDEO' ? 'video' : 'photo';
    await this.notifications.notify(row.ownerId, {
      title: body.state === 'APPROVED' ? `Your ${what} was approved` : `Your ${what} was not approved`,
      body: body.reason ?? 'It now appears on the profile.',
      href:
        row.athlete && row.athlete.userId !== row.ownerId
          ? `/guardian/athletes/${row.athlete.publicId}/media`
          : '/athlete/media',
      email: body.state === 'REJECTED',
    });
  }

  // ---- Organisations, audit log and settings --------------------------------

  async organisations(query: z.infer<typeof adminOrganisationQuery>) {
    const where: Prisma.OrganisationWhereInput = {
      verification: query.status,
      ...(query.q && { name: contains(query.q) }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.organisation.findMany({
        where,
        include: { country: true, _count: { select: { scouts: true } } },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        ...skipTake(query.page, PAGE_SIZE),
      }),
      this.prisma.organisation.count({ where }),
    ]);
    const items = rows.map((row) => ({
      id: row.id,
      name: row.name,
      type: row.type,
      countryId: row.countryId,
      country: row.country.name,
      website: row.website,
      verification: row.verification,
      scouts: row._count.scouts,
    }));
    return paged(items, total, query.page, PAGE_SIZE);
  }

  async auditLog(query: z.infer<typeof adminAuditQuery>): Promise<Paged<AuditLogDto>> {
    const uuid = /^[0-9a-f-]{36}$/i;
    const where: Prisma.AuditLogWhereInput = {
      ...(query.action && { action: { startsWith: query.action } }),
      ...(query.entityId &&
        (uuid.test(query.entityId)
          ? { OR: [{ entityId: query.entityId }, { actorId: query.entityId }] }
          : { entityId: query.entityId })),
    };
    const [rows, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        ...skipTake(query.page, PAGE_SIZE),
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    const actors = await this.prisma.user.findMany({
      where: { id: { in: rows.flatMap((row) => row.actorId ?? []) } },
      select: { id: true, name: true },
    });
    const items = rows.map((row) => ({
      id: row.id,
      at: row.createdAt.toISOString(),
      actor:
        actors.find((actor) => actor.id === row.actorId)?.name ??
        (row.actorId ? 'Deleted user' : 'Visitor or system'),
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
      metadata: row.metadata as Record<string, unknown>,
    }));
    return paged(items, total, query.page, PAGE_SIZE);
  }

  async saveSettings(actor: SessionUser, body: PlatformSettings): Promise<void> {
    const before = await this.settings.get();
    await this.settings.set(body);
    const changed = Object.fromEntries(
      Object.entries(body)
        .filter(([key, value]) => before[key as keyof PlatformSettings] !== value)
        .map(([key, value]) => [key, { from: before[key as keyof PlatformSettings], to: value }]),
    );
    await this.audit.log({
      actorId: actor.id,
      action: 'settings.update',
      entityType: 'SiteSetting',
      entityId: 'platform',
      metadata: changed,
    });
  }
}
