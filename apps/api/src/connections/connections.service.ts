import { Injectable } from '@nestjs/common';
import type {
  connectionActionSchema,
  ConnectionDto,
  createConnectionSchema,
  Paged,
} from '@unboxtalent/shared';
import type { z } from 'zod';
import { AthletesService } from '../athletes/athletes.service.js';
import { conflict, forbidden, notFound } from '../common/errors.js';
import { daysFromNow, paged, skipTake } from '../common/util.js';
import type { Prisma } from '../generated/prisma/client.js';
import { AccessService, type SessionUser } from '../platform/access.service.js';
import { AuditService } from '../platform/audit.service.js';
import { NotificationsService } from '../platform/notifications.service.js';
import { SettingsService } from '../platform/settings.service.js';
import { PrismaService } from '../prisma.js';

const PAGE_SIZE = 20;
const include = {
  athlete: { include: { private: true, guardians: { where: { status: 'GRANTED' } } } },
  scout: { include: { organisation: true, user: { select: { id: true, email: true } } } },
} satisfies Prisma.ConnectionRequestInclude;
type Row = Prisma.ConnectionRequestGetPayload<{ include: typeof include }>;
type Direction = ConnectionDto['direction'];

/**
 * Structured contact requests. There is no direct messaging. For an under-age athlete the guardian decides,
 * and contact details are only ever exchanged between the guardian and the scout.
 */
@Injectable()
export class ConnectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly athletes: AthletesService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly settings: SettingsService,
  ) {}

  async create(user: SessionUser, body: z.infer<typeof createConnectionSchema>): Promise<void> {
    const scout = await this.access.requireScout(user);
    const athleteId = await this.athletes.visibleId({ user, scout }, body.athleteId);
    const athlete = await this.prisma.athlete.findUniqueOrThrow({
      where: { id: athleteId },
      include: include.athlete.include,
    });
    if (athlete.userId === user.id) throw conflict('You cannot send a request to yourself.');
    const minor = await this.access.isMinor(athlete.private!.dateOfBirth);
    const guardian = athlete.guardians[0];
    if (minor && !(guardian?.guardianId && guardian.allowConnectionRequests)) {
      throw forbidden('This athlete’s guardian is not accepting contact requests.', 'CONTACT_NOT_ALLOWED');
    }
    const open = await this.prisma.connectionRequest.findFirst({
      where: { scoutId: scout.id, athleteId, status: { in: ['PENDING', 'ACCEPTED'] } },
    });
    if (open)
      throw conflict(
        open.status === 'PENDING'
          ? 'You already have a request waiting for an answer.'
          : 'You are already connected.',
      );
    const { connectionExpiryDays } = await this.settings.get();
    await this.prisma.$transaction(async (tx) => {
      const request = await tx.connectionRequest.create({
        data: {
          scoutId: scout.id,
          athleteId,
          organisationName: scout.organisationName,
          purpose: body.purpose,
          message: body.message,
          guardianDecision: minor ? 'PENDING' : 'NOT_REQUIRED',
          guardianId: minor ? guardian!.guardianId : null,
          expiresAt: daysFromNow(connectionExpiryDays),
        },
      });
      await this.audit.log(
        {
          actorId: user.id,
          action: 'connection.create',
          entityType: 'ConnectionRequest',
          entityId: request.id,
          metadata: { minor },
        },
        tx,
      );
      const message = {
        title: 'New contact request',
        body: `A verified scout from ${scout.organisationName} would like to make contact.`,
      };
      if (minor) {
        await this.notifications.notify(
          guardian!.guardianId!,
          {
            ...message,
            body: `${message.body} It is about ${athlete.displayName}, and it is your decision.`,
            href: '/guardian/requests',
          },
          tx,
        );
      } else {
        await this.notifications.notify(athlete.userId, { ...message, href: '/athlete/requests' }, tx);
      }
    });
  }

  async list(user: SessionUser, page: number, direction?: Direction): Promise<Paged<ConnectionDto>> {
    const own: Record<Direction, Prisma.ConnectionRequestWhereInput> = {
      SENT: { scout: { userId: user.id } },
      // A minor only sees a request once their guardian has approved it.
      RECEIVED: { athlete: { userId: user.id }, guardianDecision: { in: ['NOT_REQUIRED', 'APPROVED'] } },
      GUARDIAN: { guardianId: user.id },
    };
    const where = direction ? own[direction] : { OR: Object.values(own) };
    const [rows, total] = await Promise.all([
      this.prisma.connectionRequest.findMany({
        where,
        include,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        ...skipTake(page, PAGE_SIZE),
      }),
      this.prisma.connectionRequest.count({ where }),
    ]);
    return paged(await Promise.all(rows.map((row) => this.toDto(row, user))), total, page, PAGE_SIZE);
  }

  private direction(row: Row, user: SessionUser): Direction | null {
    if (row.scout.userId === user.id) return 'SENT';
    if (row.guardianId === user.id) return 'GUARDIAN';
    if (row.athlete.userId === user.id && ['NOT_REQUIRED', 'APPROVED'].includes(row.guardianDecision))
      return 'RECEIVED';
    return null;
  }

  private actions(row: Row, direction: Direction): ConnectionDto['actions'] {
    const pending = row.status === 'PENDING' && row.expiresAt > new Date();
    if (direction === 'SENT') return pending ? ['WITHDRAW'] : [];
    const report: ConnectionDto['actions'] = ['PENDING', 'ACCEPTED', 'DECLINED'].includes(row.status)
      ? ['REPORT']
      : [];
    if (!pending) return report;
    if (direction === 'GUARDIAN') {
      const consents = row.athlete.guardians.some((link) => link.guardianId === row.guardianId);
      return consents ? ['GUARDIAN_APPROVE', 'GUARDIAN_DECLINE', ...report] : report;
    }
    return row.guardianDecision === 'NOT_REQUIRED' ? ['ACCEPT', 'DECLINE', ...report] : report;
  }

  async act(user: SessionUser, id: string, body: z.infer<typeof connectionActionSchema>): Promise<void> {
    const row = await this.prisma.connectionRequest.findUnique({ where: { id }, include });
    const direction = row && this.direction(row, user);
    if (!row || !direction) throw notFound('That request');
    if (!this.actions(row, direction).includes(body.action))
      throw conflict('That is no longer possible for this request.');

    const now = new Date();
    const accepts = body.action === 'ACCEPT' || body.action === 'GUARDIAN_APPROVE';
    const data: Prisma.ConnectionRequestUpdateManyMutationInput =
      body.action === 'REPORT'
        ? { status: 'REPORTED', respondedAt: now, contactEmail: null, contactLabel: null }
        : {
            status: accepts ? 'ACCEPTED' : body.action === 'WITHDRAW' ? 'WITHDRAWN' : 'DECLINED',
            respondedAt: now,
            responseMessage: body.action === 'WITHDRAW' ? null : body.message,
            ...(accepts && {
              scoutEmail: row.scout.user.email,
              ...(body.shareEmail && {
                contactEmail: user.email,
                contactLabel:
                  body.action === 'GUARDIAN_APPROVE' ? `${user.name} (guardian)` : row.athlete.displayName,
              }),
            }),
          };
    if (direction === 'GUARDIAN' && body.action !== 'REPORT') {
      data.guardianDecision = accepts ? 'APPROVED' : 'DECLINED';
      data.guardianAt = now;
    }

    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.connectionRequest.updateMany({ where: { id, status: row.status }, data });
      if (!count) throw conflict('This request has just changed. Refresh the page.');
      await this.audit.log(
        {
          actorId: user.id,
          action: `connection.${body.action.toLowerCase()}`,
          entityType: 'ConnectionRequest',
          entityId: id,
        },
        tx,
      );
      if (body.action === 'REPORT') {
        await tx.report.create({
          data: {
            reporterId: user.id,
            subjectType: 'CONNECTION',
            subjectUserId: row.scout.userId,
            connectionId: id,
            category: row.guardianDecision === 'NOT_REQUIRED' ? 'HARASSMENT' : 'SAFEGUARDING',
            description: body.message!,
          },
        });
        await tx.block.createMany({
          data: { athleteId: row.athleteId, scoutId: row.scoutId },
          skipDuplicates: true,
        });
        return; // The scout is not told who reported them.
      }
      if (direction === 'SENT') return;
      await this.notifications.notify(
        row.scout.userId,
        {
          title: accepts ? 'Your contact request was accepted' : 'Your contact request was declined',
          body: `${row.athlete.displayName}${accepts ? ': open the request to see how to get in touch.' : ' is not taking this further.'}`,
          href: '/scout/requests',
        },
        tx,
      );
      if (direction === 'GUARDIAN' && accepts) {
        await this.notifications.notify(
          row.athlete.userId,
          {
            title: 'Your guardian approved a contact request',
            body: `${row.organisationName} will be in touch with your guardian.`,
            href: '/athlete/requests',
          },
          tx,
        );
      }
    });
  }

  private async toDto(row: Row, user: SessionUser): Promise<ConnectionDto> {
    const direction = this.direction(row, user)!;
    const accepted = row.status === 'ACCEPTED';
    // Minors never see contact details, in either direction.
    const viaGuardian = direction === 'RECEIVED' && row.guardianDecision !== 'NOT_REQUIRED';
    const { scout, athlete } = row;
    return {
      id: row.id,
      direction,
      athlete: { publicId: athlete.publicId, displayName: athlete.displayName },
      scout: {
        publicId: scout.publicId,
        fullName: scout.fullName,
        jobTitle: scout.jobTitle,
        organisation: row.organisationName,
        identityVerified:
          scout.verification === 'VERIFIED' &&
          Boolean(scout.verifiedUntil && scout.verifiedUntil > new Date()),
        organisationVerified:
          scout.organisation.verification === 'VERIFIED' && scout.organisation.name === row.organisationName,
      },
      purpose: row.purpose,
      message: row.message,
      status: row.status,
      guardianDecision: row.guardianDecision,
      responseMessage: row.responseMessage,
      sharedContact:
        accepted && !viaGuardian && row.contactEmail
          ? { label: row.contactLabel ?? athlete.displayName, email: row.contactEmail }
          : null,
      scoutContactEmail: accepted && !viaGuardian ? row.scoutEmail : null,
      actions: this.actions(row, direction),
      createdAt: row.createdAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      respondedAt: row.respondedAt?.toISOString() ?? null,
    };
  }
}
