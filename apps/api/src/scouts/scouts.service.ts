import { Injectable } from '@nestjs/common';
import type {
  AthleteProfileDto,
  comparisonSchema,
  ConnectionStatus,
  EvaluationNoteDto,
  evaluationNoteSchema,
  Paged,
  SavedComparisonDto,
  ScoutDto,
  ScoutOverviewDto,
  scoutProfileSchema,
  shortlistAthleteSchema,
  ShortlistDto,
  ShortlistSummaryDto,
  SportId,
} from '@unboxtalent/shared';
import type { z } from 'zod';
import { AthletesService } from '../athletes/athletes.service.js';
import { conflict, invalid, notFound } from '../common/errors.js';
import { normalizeName, paged, publicId, skipTake } from '../common/util.js';
import type { Prisma } from '../generated/prisma/client.js';
import { AccessService, type SessionUser } from '../platform/access.service.js';
import { AuditService } from '../platform/audit.service.js';
import { type Db, PrismaService } from '../prisma.js';
import { toCaseDto } from '../verification/case.mapper.js';

const PAGE_SIZE = 20;
const MAX_SHORTLISTS = 50;

@Injectable()
export class ScoutsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly audit: AuditService,
    private readonly athletes: AthletesService,
  ) {}

  // ---- Profile --------------------------------------------------------------

  async profile(user: SessionUser): Promise<ScoutDto> {
    const row = await this.prisma.scoutProfile.findUnique({
      where: { userId: user.id },
      include: {
        organisation: { include: { cases: { orderBy: { submittedAt: 'desc' } } } },
        cases: { orderBy: { submittedAt: 'desc' } },
      },
    });
    if (!row) throw notFound('Your scout profile');
    const { organisation } = row;
    return {
      publicId: row.publicId,
      fullName: row.fullName,
      jobTitle: row.jobTitle,
      bio: row.bio,
      countryId: row.countryId,
      sports: row.sports as SportId[],
      organisation: {
        id: organisation.id,
        name: organisation.name,
        type: organisation.type,
        countryId: organisation.countryId,
        website: organisation.website,
        verification: organisation.verification,
      },
      identityStatus: row.verification,
      verifiedUntil: row.verifiedUntil?.toISOString() ?? null,
      access: (await this.access.scoutAccess(user)) !== undefined,
      // Another scout from the same organisation may have submitted it. Reviewer notes to them stay private.
      cases: [
        ...row.cases.map((entry) => toCaseDto(entry, {}, row.fullName)),
        ...organisation.cases
          .filter((entry) => entry.submitterId === user.id)
          .map((entry) => toCaseDto(entry, {}, organisation.name)),
      ],
    };
  }

  /** Changing the name or organisation that was checked ends the current verification. */
  async saveProfile(user: SessionUser, body: z.infer<typeof scoutProfileSchema>): Promise<void> {
    const { organisation, ...fields } = body;
    const countries = await this.prisma.country.count({
      where: { id: { in: [body.countryId, organisation.countryId] }, active: true },
    });
    if (countries !== new Set([body.countryId, organisation.countryId]).size)
      throw invalid('countryId', 'Choose a country from the list.');
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.scoutProfile.findUnique({ where: { userId: user.id } });
      const organisationId = await this.organisation(tx, organisation, existing?.organisationId);
      if (!existing) {
        const created = await tx.scoutProfile.create({
          data: { ...fields, organisationId, userId: user.id, publicId: publicId('SC') },
        });
        await this.audit.log(
          { actorId: user.id, action: 'scout.create', entityType: 'ScoutProfile', entityId: created.id },
          tx,
        );
        return;
      }
      const reset = existing.organisationId !== organisationId || existing.fullName !== fields.fullName;
      await tx.scoutProfile.update({
        where: { id: existing.id },
        data: {
          ...fields,
          organisationId,
          ...(reset && { verification: 'NOT_SUBMITTED', verifiedUntil: null }),
        },
      });
      if (reset) {
        await tx.verificationCase.updateMany({
          where: {
            scoutProfileId: existing.id,
            status: { in: ['PENDING', 'IN_REVIEW', 'MORE_INFO_REQUIRED', 'VERIFIED'] },
          },
          data: {
            status: 'EXPIRED',
            decidedAt: new Date(),
            decisionNote: 'The name or organisation was changed.',
          },
        });
      }
      await this.audit.log(
        {
          actorId: user.id,
          action: 'scout.update',
          entityType: 'ScoutProfile',
          entityId: existing.id,
          metadata: { verificationReset: reset },
        },
        tx,
      );
    });
  }

  private async organisation(
    tx: Db,
    body: z.infer<typeof scoutProfileSchema>['organisation'],
    currentId?: string,
  ): Promise<string> {
    const key = { countryId: body.countryId, normalizedName: normalizeName(body.name) };
    if (!key.normalizedName) throw invalid('organisation.name', 'Enter the organisation’s name.');
    const found = await tx.organisation.findUnique({
      where: { countryId_normalizedName: key },
      include: { _count: { select: { scouts: true } } },
    });
    if (!found)
      return (
        await tx.organisation.create({
          data: { ...key, name: body.name, type: body.type, website: body.website },
        })
      ).id;
    // Details can only be corrected before review, and only by the one scout who belongs to it.
    if (
      found.id === currentId &&
      found._count.scouts === 1 &&
      ['NOT_SUBMITTED', 'MORE_INFO_REQUIRED', 'REJECTED'].includes(found.verification)
    ) {
      await tx.organisation.update({
        where: { id: found.id },
        data: { name: body.name, type: body.type, website: body.website },
      });
    }
    return found.id;
  }

  async overview(user: SessionUser): Promise<ScoutOverviewDto> {
    const scout = await this.access.requireScout(user);
    const [shortlists, shortlistedAthletes, notes, requests] = await Promise.all([
      this.prisma.shortlist.count({ where: { ownerId: scout.id } }),
      this.prisma.shortlistAthlete.count({ where: { shortlist: { ownerId: scout.id } } }),
      this.prisma.evaluationNote.count({ where: { authorId: scout.id } }),
      this.prisma.connectionRequest.groupBy({ by: ['status'], where: { scoutId: scout.id }, _count: true }),
    ]);
    return {
      shortlists,
      shortlistedAthletes,
      notes,
      requests: Object.fromEntries(requests.map((row) => [row.status, row._count])) as Partial<
        Record<ConnectionStatus, number>
      >,
    };
  }

  // ---- Shortlists -----------------------------------------------------------

  async shortlists(user: SessionUser): Promise<ShortlistSummaryDto[]> {
    const scout = await this.access.requireScout(user);
    const rows = await this.prisma.shortlist.findMany({
      where: { ownerId: scout.id },
      include: { _count: { select: { athletes: true } } },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      count: row._count.athletes,
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  async createShortlist(user: SessionUser, name: string): Promise<{ id: string }> {
    const scout = await this.access.requireScout(user);
    if ((await this.prisma.shortlist.count({ where: { ownerId: scout.id } })) >= MAX_SHORTLISTS)
      throw conflict(`You can keep up to ${MAX_SHORTLISTS} shortlists.`);
    if (await this.prisma.shortlist.findFirst({ where: { ownerId: scout.id, name } }))
      throw invalid('name', 'You already have a shortlist with this name.');
    return this.prisma.shortlist.create({ data: { ownerId: scout.id, name }, select: { id: true } });
  }

  private async ownShortlist(user: SessionUser, id: string) {
    const scout = await this.access.requireScout(user);
    const row = await this.prisma.shortlist.findFirst({
      where: { id, ownerId: scout.id },
      include: { athletes: { orderBy: { createdAt: 'desc' } } },
    });
    if (!row) throw notFound('That shortlist');
    return { row, viewer: { user, scout } };
  }

  async shortlist(user: SessionUser, id: string): Promise<ShortlistDto> {
    const { row, viewer } = await this.ownShortlist(user, id);
    const cards = await this.athletes.cards(
      viewer,
      row.athletes.map((entry) => entry.athleteId),
    );
    const items = row.athletes.flatMap((entry) => {
      const athlete = cards.get(entry.athleteId);
      return athlete ? [{ athlete, note: entry.note, addedAt: entry.createdAt.toISOString() }] : [];
    });
    return { id: row.id, name: row.name, items, unavailable: row.athletes.length - items.length };
  }

  async deleteShortlist(user: SessionUser, id: string): Promise<void> {
    const { row } = await this.ownShortlist(user, id);
    await this.prisma.shortlist.delete({ where: { id: row.id } });
  }

  async addToShortlist(
    user: SessionUser,
    id: string,
    body: z.infer<typeof shortlistAthleteSchema>,
  ): Promise<void> {
    const { row, viewer } = await this.ownShortlist(user, id);
    const athleteId = await this.athletes.visibleId(viewer, body.athleteId);
    const isNew = !row.athletes.some((entry) => entry.athleteId === athleteId);
    await this.prisma.shortlistAthlete.upsert({
      where: { shortlistId_athleteId: { shortlistId: id, athleteId } },
      create: { shortlistId: id, athleteId, note: body.note },
      update: { note: body.note },
    });
    await this.prisma.shortlist.update({ where: { id }, data: { updatedAt: new Date() } });
    if (isNew) await this.athletes.count('shortlist_add');
  }

  async removeFromShortlist(user: SessionUser, id: string, athletePublicId: string): Promise<void> {
    await this.ownShortlist(user, id);
    await this.prisma.shortlistAthlete.deleteMany({
      where: { shortlistId: id, athlete: { publicId: athletePublicId } },
    });
  }

  // ---- Comparison -----------------------------------------------------------

  /** Full profiles side by side, leaving out any this scout cannot see or that do not play the sport. */
  async compare(user: SessionUser, sport: SportId, ids: string[]): Promise<AthleteProfileDto[]> {
    const scout = await this.access.requireScout(user);
    const profiles = await Promise.all(
      ids.map((id) => this.athletes.profile({ user, scout }, id).catch(() => null)),
    );
    return profiles
      .filter((profile) => profile !== null)
      .filter((profile) => profile.sports.some((entry) => entry.sport === sport));
  }

  async comparisons(user: SessionUser): Promise<SavedComparisonDto[]> {
    const scout = await this.access.requireScout(user);
    const rows = await this.prisma.comparison.findMany({
      where: { ownerId: scout.id },
      include: { athletes: { include: { athlete: { select: { publicId: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      sport: row.sportId as SportId,
      athleteIds: row.athletes.map((entry) => entry.athlete.publicId),
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async saveComparison(user: SessionUser, body: z.infer<typeof comparisonSchema>): Promise<void> {
    const scout = await this.access.requireScout(user);
    const ids = await Promise.all(body.athleteIds.map((id) => this.athletes.visibleId({ user, scout }, id)));
    await this.prisma.comparison.create({
      data: {
        ownerId: scout.id,
        name: body.name,
        sportId: body.sport,
        athletes: { create: ids.map((athleteId) => ({ athleteId })) },
      },
    });
  }

  async deleteComparison(user: SessionUser, id: string): Promise<void> {
    const scout = await this.access.requireScout(user);
    const { count } = await this.prisma.comparison.deleteMany({ where: { id, ownerId: scout.id } });
    if (!count) throw notFound('That comparison');
  }

  // ---- Evaluation notes -----------------------------------------------------

  /** A scout sees their own notes, and notes colleagues shared with the organisation the scout is verified for. */
  async notes(user: SessionUser, page: number, athletePublicId?: string): Promise<Paged<EvaluationNoteDto>> {
    const scout = await this.access.requireScout(user);
    const where: Prisma.EvaluationNoteWhereInput = {
      OR: [{ authorId: scout.id }, { organisationId: scout.organisationId }],
      ...(athletePublicId && { athlete: { publicId: athletePublicId } }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.evaluationNote.findMany({
        where,
        include: { author: { select: { fullName: true } } },
        orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
        ...skipTake(page, PAGE_SIZE),
      }),
      this.prisma.evaluationNote.count({ where }),
    ]);
    const cards = await this.athletes.cards(
      { user, scout },
      rows.map((row) => row.athleteId),
    );
    const items = rows.map((row) => {
      const card = cards.get(row.athleteId);
      return {
        id: row.id,
        athlete: card ? { publicId: card.publicId, displayName: card.displayName } : null,
        body: row.body,
        sharedWithOrganisation: row.organisationId !== null,
        authorName: row.author.fullName,
        mine: row.authorId === scout.id,
        updatedAt: row.updatedAt.toISOString(),
      };
    });
    return paged(items, total, page, PAGE_SIZE);
  }

  async addNote(
    user: SessionUser,
    athletePublicId: string,
    body: z.infer<typeof evaluationNoteSchema>,
  ): Promise<void> {
    const scout = await this.access.requireScout(user);
    const athleteId = await this.athletes.visibleId({ user, scout }, athletePublicId);
    await this.prisma.evaluationNote.create({
      data: {
        authorId: scout.id,
        athleteId,
        body: body.body,
        organisationId: body.sharedWithOrganisation ? scout.organisationId : null,
      },
    });
  }

  async editNote(user: SessionUser, id: string, body: z.infer<typeof evaluationNoteSchema>): Promise<void> {
    const scout = await this.access.requireScout(user);
    const { count } = await this.prisma.evaluationNote.updateMany({
      where: { id, authorId: scout.id },
      data: { body: body.body, organisationId: body.sharedWithOrganisation ? scout.organisationId : null },
    });
    if (!count) throw notFound('That note');
  }

  async deleteNote(user: SessionUser, id: string): Promise<void> {
    const scout = await this.access.requireScout(user);
    const { count } = await this.prisma.evaluationNote.deleteMany({ where: { id, authorId: scout.id } });
    if (!count) throw notFound('That note');
  }
}
