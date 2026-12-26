import { randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  CONSENT_VERSION,
  type GuardianAthleteDto,
  type guardianDecisionSchema,
  type GuardianInviteDto,
  type guardianPermissionsSchema,
  type inviteGuardianSchema,
} from '@unboxtalent/shared';
import type { z } from 'zod';
import { AppError, conflict, forbidden, invalid, notFound } from '../common/errors.js';
import { daysFromNow, sha256 } from '../common/util.js';
import { CONFIG, type Config } from '../config.js';
import type { GuardianRelationship } from '../generated/prisma/client.js';
import { AthletesService } from '../athletes/athletes.service.js';
import { AccessService, type SessionUser } from '../platform/access.service.js';
import { AuditService } from '../platform/audit.service.js';
import { EmailService } from '../platform/email.service.js';
import { NotificationsService } from '../platform/notifications.service.js';
import { StorageService } from '../platform/storage.service.js';
import { type Db, PrismaService } from '../prisma.js';

const INVITE_DAYS = 14;

/**
 * Consent for under-age athletes. The age limits, wording and what counts as proof of responsibility are
 * placeholders until qualified safeguarding and privacy reviewers sign them off.
 */
@Injectable()
export class GuardiansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly athletes: AthletesService,
    private readonly audit: AuditService,
    private readonly email: EmailService,
    private readonly notifications: NotificationsService,
    private readonly storage: StorageService,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  /** Creates the invitation, or replaces one that has not been answered. */
  async invite(user: SessionUser, body: z.infer<typeof inviteGuardianSchema>): Promise<void> {
    const athlete = await this.access.managed(user, 'me');
    if (!athlete.minor) throw conflict('You are old enough to manage your own profile.');
    if (body.email === user.email) throw invalid('email', 'Use your parent or guardian’s own email address.');
    const live = await this.prisma.guardianRelationship.findFirst({
      where: { athleteId: athlete.id, status: { in: ['PENDING', 'GRANTED'] } },
    });
    if (live?.status === 'GRANTED') throw conflict('Your guardian has already given consent.');
    const token = randomBytes(32).toString('base64url');
    await this.prisma.$transaction(async (tx) => {
      if (live) await tx.guardianRelationship.delete({ where: { id: live.id } });
      const link = await tx.guardianRelationship.create({
        data: {
          athleteId: athlete.id,
          invitedName: body.name,
          invitedEmail: body.email,
          relationship: body.relationship,
          tokenHash: sha256(token),
          tokenExpiresAt: daysFromNow(INVITE_DAYS),
        },
      });
      await this.email.queue(
        body.email,
        `${athlete.displayName} needs your consent on unboxtalent`,
        [
          `Hello ${body.name},`,
          `${athlete.displayName} is under age and has named you as their parent or guardian. They want to create a sports profile that verified scouts can find.`,
          'Nothing is shown to anyone until you agree. You choose who can see the profile and whether scouts may ask to make contact. All contact goes through you.',
          `${this.config.WEB_URL}/guardian/invitation?token=${token}`,
          `This link expires in ${INVITE_DAYS} days. If you do not know this person, ignore this email or report it at ${this.config.WEB_URL}/report.`,
        ],
        tx,
      );
      await this.audit.log(
        {
          actorId: user.id,
          action: 'guardian.invite',
          entityType: 'GuardianRelationship',
          entityId: link.id,
        },
        tx,
      );
    });
  }

  private async byToken(
    token: string,
  ): Promise<GuardianRelationship & { athlete: { displayName: string; id: string; userId: string } }> {
    const link = await this.prisma.guardianRelationship.findUnique({
      where: { tokenHash: sha256(token) },
      include: { athlete: { select: { id: true, displayName: true, userId: true } } },
    });
    if (!link || !link.tokenExpiresAt || link.tokenExpiresAt < new Date()) {
      throw new AppError(
        404,
        'BAD_TOKEN',
        'This invitation has expired or has been replaced. Ask the athlete to send a new one.',
      );
    }
    return link;
  }

  async invitation(user: SessionUser, token: string): Promise<GuardianInviteDto> {
    const link = await this.byToken(token);
    const emailMatches = link.invitedEmail === user.email;
    return {
      athleteName: emailMatches ? link.athlete.displayName : '',
      relationship: link.relationship,
      emailMatches,
      status: link.status,
    };
  }

  async decide(
    user: SessionUser,
    token: string,
    body: z.infer<typeof guardianDecisionSchema>,
  ): Promise<void> {
    const link = await this.byToken(token);
    // Holding the link is not enough: the invited address must also have been confirmed by signing up with it.
    if (link.invitedEmail !== user.email)
      throw forbidden('This invitation was sent to a different email address.', 'WRONG_ACCOUNT');
    if (link.athlete.userId === user.id) throw forbidden('You cannot give consent for yourself.');
    if (link.status !== 'PENDING') throw conflict('This invitation has already been answered.');
    const granted = body.decision === 'GRANT';
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.guardianRelationship.updateMany({
        where: { id: link.id, status: 'PENDING' },
        data: {
          status: granted ? 'GRANTED' : 'DECLINED',
          guardianId: user.id,
          decidedAt: new Date(),
          consentVersion: CONSENT_VERSION,
          tokenHash: null,
          tokenExpiresAt: null,
          ...(granted && {
            allowPublicProfile: body.allowPublicProfile,
            allowConnectionRequests: body.allowConnectionRequests,
          }),
        },
      });
      if (!count) throw conflict('This invitation has already been answered.');
      if (granted) {
        await tx.userRole.upsert({
          where: { userId_role: { userId: user.id, role: 'GUARDIAN' } },
          create: { userId: user.id, role: 'GUARDIAN' },
          update: {},
        });
      }
      await this.audit.log(
        {
          actorId: user.id,
          action: granted ? 'guardian.consent_granted' : 'guardian.consent_declined',
          entityType: 'GuardianRelationship',
          entityId: link.id,
          metadata: { consentVersion: CONSENT_VERSION },
        },
        tx,
      );
      await this.notifications.notify(
        link.athlete.userId,
        granted
          ? {
              title: 'Your guardian gave consent',
              body: 'You can now submit your profile to be published.',
              href: '/athlete',
            }
          : {
              title: 'Your guardian declined',
              body: 'Your profile stays hidden. Talk to them before you send another invitation.',
              href: '/athlete/account',
            },
        tx,
      );
    });
    await this.athletes.touch(link.athlete.id);
  }

  async list(user: SessionUser): Promise<GuardianAthleteDto[]> {
    const links = await this.prisma.guardianRelationship.findMany({
      where: {
        guardianId: user.id,
        status: 'GRANTED',
        athlete: { private: { dateOfBirth: { gt: await this.access.adultCutoff() } } },
      },
      include: {
        athlete: {
          include: {
            media: {
              where: { purpose: 'PROFILE_PHOTO', moderation: { not: 'REJECTED' } },
              orderBy: { createdAt: 'desc' },
              take: 1,
            },
            _count: {
              select: { connections: { where: { status: 'PENDING', guardianDecision: 'PENDING' } } },
            },
          },
        },
      },
      orderBy: { decidedAt: 'desc' },
    });
    return Promise.all(
      links.map(async (link) => {
        const photo = link.athlete.media[0]?.thumbKey;
        return {
          publicId: link.athlete.publicId,
          displayName: link.athlete.displayName,
          status: link.athlete.status,
          photoUrl: photo ? await this.storage.url(photo) : null,
          pendingRequests: link.athlete._count.connections,
          link: {
            status: link.status,
            name: link.invitedName,
            email: link.invitedEmail,
            relationship: link.relationship,
            allowPublicProfile: link.allowPublicProfile,
            allowConnectionRequests: link.allowConnectionRequests,
            decidedAt: link.decidedAt?.toISOString() ?? null,
          },
        };
      }),
    );
  }

  private async granted(user: SessionUser, ref: string, db: Db = this.prisma) {
    const link = await db.guardianRelationship.findFirst({
      where: { guardianId: user.id, status: 'GRANTED', athlete: { publicId: ref } },
      include: { athlete: true },
    });
    if (!link) throw notFound('That athlete');
    return link;
  }

  async setPermissions(
    user: SessionUser,
    ref: string,
    body: z.infer<typeof guardianPermissionsSchema>,
  ): Promise<void> {
    const link = await this.granted(user, ref);
    await this.prisma.guardianRelationship.update({ where: { id: link.id }, data: body });
    await this.audit.log({
      actorId: user.id,
      action: 'guardian.permissions',
      entityType: 'GuardianRelationship',
      entityId: link.id,
      metadata: body,
    });
  }

  /** Withdrawing consent hides the profile at once and closes any open requests. */
  async withdraw(user: SessionUser, ref: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const link = await this.granted(user, ref, tx);
      const now = new Date();
      await tx.guardianRelationship.update({
        where: { id: link.id },
        data: { status: 'WITHDRAWN', withdrawnAt: now },
      });
      await tx.athlete.updateMany({
        where: { id: link.athleteId, status: { not: 'RESTRICTED' } },
        data: { status: 'DEACTIVATED', featured: false },
      });
      await tx.verificationCase.updateMany({
        where: {
          athleteId: link.athleteId,
          type: 'PROFILE_PUBLICATION',
          status: { in: ['PENDING', 'IN_REVIEW'] },
        },
        data: { status: 'EXPIRED', decidedAt: now, decisionNote: 'Guardian consent was withdrawn.' },
      });
      await tx.connectionRequest.updateMany({
        where: { athleteId: link.athleteId, status: 'PENDING' },
        data: { status: 'DECLINED', guardianDecision: 'DECLINED', respondedAt: now },
      });
      await this.audit.log(
        {
          actorId: user.id,
          action: 'guardian.consent_withdrawn',
          entityType: 'GuardianRelationship',
          entityId: link.id,
        },
        tx,
      );
      await this.notifications.notify(
        link.athlete.userId,
        {
          title: 'Your guardian withdrew consent',
          body: 'Your profile is now hidden from everyone.',
          href: '/athlete/account',
        },
        tx,
      );
    });
  }
}
