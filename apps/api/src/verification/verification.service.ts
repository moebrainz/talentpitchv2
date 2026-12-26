import { Injectable } from '@nestjs/common';
import {
  type AdminVerificationDetailDto,
  type AdminVerificationDto,
  type adminVerificationQuery,
  CONSENT_STATUS_LABELS,
  type DecisionReason,
  OPEN_VERIFICATION_STATUSES,
  ORGANISATION_TYPE_LABELS,
  type Paged,
  type reviewDecisionSchema,
  type scoutVerificationSchema,
  STAT_SOURCE_LABELS,
  type submitVerificationSchema,
  TEAM_TYPE_LABELS,
  VERIFICATION_TYPE_LABELS,
  type VerificationDecision,
  type VerificationStatus,
} from '@unboxtalent/shared';
import type { z } from 'zod';
import { conflict, forbidden, invalid, notFound } from '../common/errors.js';
import { isoDay, paged, skipTake } from '../common/util.js';
import type { Prisma, VerificationCase } from '../generated/prisma/client.js';
import { AccessService, type SessionUser } from '../platform/access.service.js';
import { AuditService } from '../platform/audit.service.js';
import { NotificationsService } from '../platform/notifications.service.js';
import { SettingsService } from '../platform/settings.service.js';
import { StorageService } from '../platform/storage.service.js';
import { type Db, PrismaService } from '../prisma.js';
import { toCaseDto } from './case.mapper.js';

const PAGE_SIZE = 20;
const OPEN = [...OPEN_VERIFICATION_STATUSES];

const NEXT_STATUS: Record<VerificationDecision, VerificationStatus> = {
  START_REVIEW: 'IN_REVIEW',
  APPROVE: 'VERIFIED',
  REJECT: 'REJECTED',
  REQUEST_INFO: 'MORE_INFO_REQUIRED',
  EXPIRE: 'EXPIRED',
};
const ALLOWED: Record<VerificationStatus, VerificationDecision[]> = {
  NOT_SUBMITTED: [],
  PENDING: ['START_REVIEW', 'APPROVE', 'REQUEST_INFO', 'REJECT'],
  IN_REVIEW: ['APPROVE', 'REQUEST_INFO', 'REJECT'],
  MORE_INFO_REQUIRED: ['REJECT'],
  VERIFIED: ['EXPIRE'],
  REJECTED: [],
  EXPIRED: [],
};

const caseInclude = {
  submitter: { select: { name: true } },
  reviewer: { select: { name: true } },
  athlete: {
    include: {
      private: true,
      country: true,
      region: true,
      guardians: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
  },
  teamHistory: { include: { team: true } },
  statistics: {
    include: { season: true, competition: true, team: true, values: { include: { metric: true } } },
  },
  achievement: true,
  scoutProfile: { include: { country: true, organisation: true } },
  organisation: { include: { country: true } },
} satisfies Prisma.VerificationCaseInclude;
type CaseRow = Prisma.VerificationCaseGetPayload<{ include: typeof caseInclude }>;

interface Submission {
  note: string | null;
  evidenceUrl: string | null;
  evidenceIds: string[];
}
type Subject = Pick<
  Prisma.VerificationCaseUncheckedCreateInput,
  | 'type'
  | 'athleteId'
  | 'scoutProfileId'
  | 'organisationId'
  | 'teamHistoryId'
  | 'statisticsId'
  | 'achievementId'
>;

@Injectable()
export class VerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly settings: SettingsService,
    private readonly storage: StorageService,
  ) {}

  // ---- Submitting -----------------------------------------------------------

  async submitForAthlete(
    user: SessionUser,
    ref: string,
    body: z.infer<typeof submitVerificationSchema>,
  ): Promise<void> {
    const athlete = await this.access.managed(user, ref);
    const subject: Subject = { type: body.type, athleteId: athlete.id };
    if (body.type !== 'ATHLETE_IDENTITY') {
      const where = { id: body.subjectId!, athleteId: athlete.id };
      const [found, key] =
        body.type === 'TEAM_HISTORY'
          ? ([await this.prisma.athleteTeamHistory.count({ where }), 'teamHistoryId'] as const)
          : body.type === 'STATISTICS'
            ? ([await this.prisma.athleteSeasonStatistics.count({ where }), 'statisticsId'] as const)
            : ([await this.prisma.achievement.count({ where }), 'achievementId'] as const);
      if (!found) throw notFound('That record');
      subject[key] = body.subjectId;
    }
    await this.prisma.$transaction((tx) => this.submit(tx, user, subject, body));
  }

  /** One submission covers the scout's identity and, unless it is already verified, their organisation. */
  async submitForScout(user: SessionUser, body: z.infer<typeof scoutVerificationSchema>): Promise<void> {
    const scout = await this.prisma.scoutProfile.findUnique({
      where: { userId: user.id },
      include: { organisation: true },
    });
    if (!scout) throw conflict('Complete your scout profile first.');
    const current =
      scout.verification === 'VERIFIED' && scout.verifiedUntil && scout.verifiedUntil > new Date();
    if (current && scout.organisation.verification === 'VERIFIED')
      throw conflict('You are already verified.');
    await this.prisma.$transaction(async (tx) => {
      if (!current) await this.submit(tx, user, { type: 'SCOUT_IDENTITY', scoutProfileId: scout.id }, body);
      const open = await tx.verificationCase.count({
        where: {
          organisationId: scout.organisationId,
          type: 'ORGANISATION',
          status: { in: ['PENDING', 'IN_REVIEW'] },
        },
      });
      if (scout.organisation.verification !== 'VERIFIED' && !open) {
        await this.submit(tx, user, { type: 'ORGANISATION', organisationId: scout.organisationId }, body);
      }
    });
  }

  private async submit(tx: Db, user: SessionUser, subject: Subject, body: Submission): Promise<void> {
    const owned = await tx.mediaAsset.count({
      where: { id: { in: body.evidenceIds }, ownerId: user.id, purpose: 'EVIDENCE' },
    });
    if (owned !== new Set(body.evidenceIds).size)
      throw invalid('evidenceIds', 'One of the documents could not be found. Upload it again.');
    const latest = await tx.verificationCase.findFirst({ where: subject, orderBy: { submittedAt: 'desc' } });
    if (latest && (latest.status === 'PENDING' || latest.status === 'IN_REVIEW'))
      throw conflict('This is already waiting for review.');
    if (latest?.status === 'VERIFIED' && subject.type !== 'SCOUT_IDENTITY')
      throw conflict('This has already been verified.');

    const evidence = { create: [...new Set(body.evidenceIds)].map((mediaId) => ({ mediaId })) };
    const event = { create: { actorId: user.id, toStatus: 'PENDING' as const } };
    const details = { note: body.note, evidenceUrl: body.evidenceUrl };
    let id: string;
    if (latest?.status === 'MORE_INFO_REQUIRED') {
      await tx.verificationEvidence.deleteMany({
        where: { caseId: latest.id, mediaId: { in: body.evidenceIds } },
      });
      ({ id } = await tx.verificationCase.update({
        where: { id: latest.id },
        data: {
          ...details,
          status: 'PENDING',
          submitterId: user.id,
          submittedAt: new Date(),
          decidedAt: null,
          evidence,
          events: event,
        },
      }));
    } else {
      ({ id } = await tx.verificationCase.create({
        data: {
          ...subject,
          ...details,
          submitterId: user.id,
          previousCaseId: latest?.id,
          evidence,
          events: event,
        },
      }));
    }
    await this.applyToSubject(tx, { ...subject, id }, 'PENDING');
    await this.audit.log(
      {
        actorId: user.id,
        action: 'verification.submit',
        entityType: 'VerificationCase',
        entityId: id,
        metadata: { type: subject.type },
      },
      tx,
    );
  }

  // ---- Reviewing ------------------------------------------------------------

  async list(query: z.infer<typeof adminVerificationQuery>): Promise<Paged<AdminVerificationDto>> {
    const where: Prisma.VerificationCaseWhereInput = {
      type: query.type?.length ? { in: query.type } : undefined,
      status: query.status ?? (query.open ? { in: ['PENDING', 'IN_REVIEW'] } : undefined),
    };
    const [rows, total] = await Promise.all([
      this.prisma.verificationCase.findMany({
        where,
        include: caseInclude,
        orderBy: [{ submittedAt: query.open ? 'asc' : 'desc' }, { id: 'asc' }],
        ...skipTake(query.page, PAGE_SIZE),
      }),
      this.prisma.verificationCase.count({ where }),
    ]);
    return paged(
      rows.map((row) => ({
        ...toCaseDto(row, {}, subjectOf(row)),
        submittedBy: row.submitter.name,
        reviewer: row.reviewer?.name ?? null,
      })),
      total,
      query.page,
      PAGE_SIZE,
    );
  }

  async detail(id: string, reviewer: SessionUser): Promise<AdminVerificationDetailDto> {
    const row = await this.prisma.verificationCase.findUnique({
      where: { id },
      include: {
        ...caseInclude,
        evidence: { include: { media: true } },
        events: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!row) throw notFound('That verification request');
    const actors = await this.prisma.user.findMany({
      where: { id: { in: row.events.flatMap((event) => event.actorId ?? []) } },
      select: { id: true, name: true },
    });
    // Opening someone's documents is a sensitive action, so it leaves a trace.
    await this.audit.log({
      actorId: reviewer.id,
      action: 'verification.view',
      entityType: 'VerificationCase',
      entityId: id,
    });
    return {
      ...toCaseDto(row, {}, subjectOf(row)),
      submittedBy: row.submitter.name,
      reviewer: row.reviewer?.name ?? null,
      note: row.note,
      evidenceUrl: row.evidenceUrl,
      evidence: await Promise.all(
        row.evidence.map(async ({ media }) => ({
          id: media.id,
          name: media.fileName ?? 'Document',
          mime: media.mimeType ?? '',
          url: await this.storage.url(media.storageKey!),
        })),
      ),
      internalNote: row.internalNote,
      facts: await this.facts(row),
      athletePublicId: row.athlete?.publicId ?? null,
      events: row.events.map((event) => ({
        at: event.createdAt.toISOString(),
        actor: actors.find((actor) => actor.id === event.actorId)?.name ?? 'System',
        to: event.toStatus,
        reasonCode: event.reasonCode as DecisionReason | null,
        note: event.note,
      })),
      decisions: row.submitterId === reviewer.id ? [] : ALLOWED[row.status],
    };
  }

  async decide(reviewer: SessionUser, id: string, body: z.infer<typeof reviewDecisionSchema>): Promise<void> {
    const row = await this.prisma.verificationCase.findUnique({ where: { id }, include: { ...caseInclude } });
    if (!row) throw notFound('That verification request');
    if (row.submitterId === reviewer.id) throw forbidden('You cannot review your own request.');
    if (!ALLOWED[row.status].includes(body.decision))
      throw conflict('Someone has already dealt with this request. Refresh the page.');
    const status = NEXT_STATUS[body.decision];

    await this.prisma.$transaction(async (tx) => {
      // Matching on the old status means two reviewers cannot both decide the same request.
      const { count } = await tx.verificationCase.updateMany({
        where: { id, status: row.status },
        data: {
          status,
          reviewerId: reviewer.id,
          reasonCode: body.reasonCode ?? null,
          decisionNote: body.note,
          ...(body.internalNote && { internalNote: body.internalNote }),
          ...(status !== 'IN_REVIEW' && { decidedAt: new Date() }),
        },
      });
      if (!count) throw conflict('Someone has already dealt with this request. Refresh the page.');
      await tx.verificationEvent.create({
        data: {
          caseId: id,
          actorId: reviewer.id,
          toStatus: status,
          reasonCode: body.reasonCode,
          note: body.note,
        },
      });
      await this.applyToSubject(tx, row, status, reviewer.id, body.note);
      await this.audit.log(
        {
          actorId: reviewer.id,
          action: `verification.${body.decision.toLowerCase()}`,
          entityType: 'VerificationCase',
          entityId: id,
          metadata: { type: row.type, from: row.status, to: status, reasonCode: body.reasonCode ?? null },
        },
        tx,
      );
      if (status !== 'IN_REVIEW') await this.tell(tx, row, status, body.note);
    });
  }

  /** Carries a decision over to the thing that was reviewed. */
  private async applyToSubject(
    tx: Db,
    row: Subject & { id?: string },
    status: VerificationStatus,
    reviewerId?: string,
    note?: string | null,
  ): Promise<void> {
    const decided = status === 'VERIFIED' || status === 'REJECTED';
    switch (row.type) {
      case 'TEAM_HISTORY':
        await tx.athleteTeamHistory.update({
          where: { id: row.teamHistoryId! },
          data: { verification: status },
        });
        break;
      case 'STATISTICS':
        await tx.athleteSeasonStatistics.update({
          where: { id: row.statisticsId! },
          data: { verification: status, ...(decided && { reviewerId, reviewedAt: new Date() }) },
        });
        break;
      case 'ACHIEVEMENT':
        await tx.achievement.update({ where: { id: row.achievementId! }, data: { verification: status } });
        break;
      case 'ORGANISATION':
        await tx.organisation.update({ where: { id: row.organisationId! }, data: { verification: status } });
        break;
      case 'SCOUT_IDENTITY': {
        const until = new Date();
        until.setUTCMonth(until.getUTCMonth() + (await this.settings.get()).scoutVerificationMonths);
        await tx.scoutProfile.update({
          where: { id: row.scoutProfileId! },
          data: { verification: status, verifiedUntil: status === 'VERIFIED' ? until : null },
        });
        break;
      }
      case 'PROFILE_PUBLICATION':
        await this.applyPublication(tx, row.athleteId!, status, note);
        break;
      case 'ATHLETE_IDENTITY':
        break; // Read straight from the latest case.
    }
  }

  private async applyPublication(
    tx: Db,
    athleteId: string,
    status: VerificationStatus,
    note?: string | null,
  ): Promise<void> {
    if (status === 'VERIFIED') {
      const athlete = await tx.athlete.findUniqueOrThrow({
        where: { id: athleteId },
        include: { private: true, guardians: { where: { status: 'GRANTED' } } },
      });
      if (athlete.status !== 'IN_REVIEW')
        throw conflict('This profile is no longer waiting to be published.');
      if ((await this.access.isMinor(athlete.private!.dateOfBirth)) && athlete.guardians.length === 0) {
        throw conflict('This athlete is under age and has no current guardian consent.');
      }
      const now = new Date();
      await tx.athlete.update({
        where: { id: athleteId },
        data: { status: 'PUBLISHED', statusReason: null, approvedAt: now, publishedAt: now },
      });
    } else if (status === 'REJECTED' || status === 'MORE_INFO_REQUIRED') {
      await tx.athlete.update({
        where: { id: athleteId },
        data: { status: 'CHANGES_REQUIRED', statusReason: note },
      });
      // The athlete resubmits by publishing again, which opens a new case.
      await tx.verificationCase.updateMany({
        where: { athleteId, type: 'PROFILE_PUBLICATION', status: 'MORE_INFO_REQUIRED' },
        data: { status: 'REJECTED' },
      });
    } else if (status === 'EXPIRED') {
      await tx.athlete.update({
        where: { id: athleteId },
        data: { status: 'CHANGES_REQUIRED', approvedAt: null, statusReason: note, featured: false },
      });
    }
  }

  private async tell(
    tx: Db,
    row: CaseRow,
    status: VerificationStatus,
    note: string | null | undefined,
  ): Promise<void> {
    const label = VERIFICATION_TYPE_LABELS[row.type].toLowerCase();
    const publication = row.type === 'PROFILE_PUBLICATION';
    const title = {
      VERIFIED: publication ? 'Your profile is published' : `Verified: ${label}`,
      REJECTED: publication ? 'Your profile needs changes' : `Not verified: ${label}`,
      MORE_INFO_REQUIRED: publication ? 'Your profile needs changes' : `More information needed: ${label}`,
      EXPIRED: `No longer verified: ${label}`,
    }[status as 'VERIFIED' | 'REJECTED' | 'MORE_INFO_REQUIRED' | 'EXPIRED'];
    const scoutSide = row.type === 'SCOUT_IDENTITY' || row.type === 'ORGANISATION';
    const byGuardian = row.athlete !== null && row.athlete.userId !== row.submitterId;
    const base = byGuardian ? `/guardian/athletes/${row.athlete!.publicId}` : '/athlete';
    const body = [subjectOf(row), note].filter(Boolean).join('. ');
    await this.notifications.notify(
      row.submitterId,
      { title, body, href: scoutSide ? '/scout/organisation' : publication ? base : `${base}/verification` },
      tx,
    );
    if (byGuardian)
      await this.notifications.notify(
        row.athlete!.userId,
        { title, body, href: '/athlete', email: false },
        tx,
      );
  }

  private async facts(row: CaseRow): Promise<{ label: string; value: string }[]> {
    const facts: [string, string | null | undefined][] = [];
    if (row.athlete) {
      const { athlete } = row;
      const minor = await this.access.isMinor(athlete.private!.dateOfBirth);
      facts.push(
        ['Display name', athlete.displayName],
        ['Date of birth', isoDay(athlete.private!.dateOfBirth)],
        ['Location', [athlete.region?.name, athlete.country.name].filter(Boolean).join(', ')],
      );
      if (minor) {
        const link = athlete.guardians[0];
        facts.push(
          ['Under age', 'Yes. Guardian consent is required.'],
          ['Guardian consent', link ? `${CONSENT_STATUS_LABELS[link.status]} (${link.invitedName})` : 'None'],
        );
      }
      if (row.type === 'PROFILE_PUBLICATION') facts.push(['Biography', athlete.bio]);
    }
    if (row.teamHistory) {
      const { team, role, startDate, endDate } = row.teamHistory;
      facts.push(
        ['Team', `${team.name} (${TEAM_TYPE_LABELS[team.type]})`],
        ['Role', role],
        ['Dates', `${isoDay(startDate)} to ${endDate ? isoDay(endDate) : 'now'}`],
      );
    }
    if (row.statistics) {
      const { season, competition, team, sourceType, sourceReference, values } = row.statistics;
      facts.push(
        ['Season', season.name],
        ['Competition', competition.name],
        ['Team', team.name],
        ['Source', [STAT_SOURCE_LABELS[sourceType], sourceReference].filter(Boolean).join(': ')],
        ...values.map(({ metric, value }): [string, string] => [metric.name, String(value)]),
      );
    }
    if (row.achievement) {
      const { title, issuer, year, description } = row.achievement;
      facts.push(
        ['Achievement', title],
        ['Awarded by', issuer],
        ['Year', String(year)],
        ['Description', description],
      );
    }
    if (row.scoutProfile) {
      const { fullName, jobTitle, country, organisation } = row.scoutProfile;
      facts.push(
        ['Full name', fullName],
        ['Job title', jobTitle],
        ['Country', country.name],
        ['Says they represent', organisation.name],
      );
    }
    if (row.organisation) {
      const { name, type, country, website } = row.organisation;
      facts.push(
        ['Organisation', name],
        ['Type', ORGANISATION_TYPE_LABELS[type]],
        ['Country', country.name],
        ['Website', website],
      );
    }
    return facts.flatMap(([label, value]) => (value ? [{ label, value }] : []));
  }

  openCount(): Promise<number> {
    return this.prisma.verificationCase.count({ where: { status: { in: OPEN } } });
  }
}

function subjectOf(row: CaseRow & VerificationCase): string {
  if (row.teamHistory) return `${row.athlete?.displayName}: ${row.teamHistory.team.name}`;
  if (row.statistics)
    return `${row.athlete?.displayName}: ${row.statistics.competition.name}, ${row.statistics.season.name}`;
  if (row.achievement) return `${row.athlete?.displayName}: ${row.achievement.title}`;
  return row.athlete?.displayName ?? row.scoutProfile?.fullName ?? row.organisation?.name ?? 'Unknown';
}
