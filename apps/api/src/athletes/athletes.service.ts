import { Injectable } from '@nestjs/common';
import {
  ageBandOf,
  ageInYears,
  type AthleteActivityDto,
  type AthleteCardDto,
  type AthleteProfileDto,
  type basketballProfileSchema,
  type createAthleteSchema,
  type DiscoverSearch,
  type footballProfileSchema,
  type HideableField,
  type ManagedAthleteDto,
  type Paged,
  type privacySchema,
  type SportId,
  type updateAthleteSchema,
} from '@unboxtalent/shared';
import type { z } from 'zod';
import { AppError, conflict, invalid, notFound } from '../common/errors.js';
import { daysFromNow, isoDay, paged, parseDay, publicId, skipTake, today } from '../common/util.js';
import type { Prisma } from '../generated/prisma/client.js';
import { MediaService } from '../media/media.service.js';
import {
  AccessService,
  type ManagedAthlete,
  type SessionUser,
  type Viewer,
} from '../platform/access.service.js';
import { AuditService } from '../platform/audit.service.js';
import { SettingsService } from '../platform/settings.service.js';
import { StorageService } from '../platform/storage.service.js';
import { type Db, PrismaService } from '../prisma.js';
import { toCaseDto } from '../verification/case.mapper.js';
import {
  cardSelect,
  profileInclude,
  type ProfileRow,
  toAchievement,
  toCard,
  toCareer,
  toLabels,
  toSportProfiles,
  toStatistics,
} from './athlete.mapper.js';
import { completionOf } from './completion.js';
import { discoveryWhere } from './discovery.js';

const ORDER = {
  updated: [{ updatedAt: 'desc' }, { id: 'asc' }],
  completeness: [{ completeness: 'desc' }, { updatedAt: 'desc' }, { id: 'asc' }],
  newest: [{ publishedAt: 'desc' }, { id: 'asc' }],
  name: [{ displayName: 'asc' }, { id: 'asc' }],
} satisfies Record<string, Prisma.AthleteOrderByWithRelationInput[]>;

@Injectable()
export class AthletesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly settings: SettingsService,
    private readonly audit: AuditService,
    private readonly storage: StorageService,
    private readonly media: MediaService,
  ) {}

  // ---- Creating and editing -------------------------------------------------

  async create(user: SessionUser, body: z.infer<typeof createAthleteSchema>): Promise<ManagedAthleteDto> {
    const { minimumAge } = await this.settings.get();
    const dateOfBirth = parseDay(body.dateOfBirth);
    if (ageInYears(dateOfBirth) < minimumAge) {
      throw invalid('dateOfBirth', `You need to be at least ${minimumAge} to create a profile.`);
    }
    await this.assertPlace(body.countryId, body.regionId);
    if (await this.prisma.athlete.findUnique({ where: { userId: user.id } }))
      throw conflict('You already have an athlete profile.');
    const athlete = await this.prisma.athlete.create({
      data: {
        publicId: publicId('UT'),
        userId: user.id,
        displayName: body.displayName,
        countryId: body.countryId,
        regionId: body.regionId,
        private: { create: { dateOfBirth } },
        sports: { create: { sportId: body.sport, isPrimary: true } },
      },
    });
    await this.audit.log({
      actorId: user.id,
      action: 'athlete.create',
      entityType: 'Athlete',
      entityId: athlete.id,
    });
    await this.touch(athlete.id);
    return this.managedDto(user, 'me');
  }

  async update(user: SessionUser, ref: string, body: z.infer<typeof updateAthleteSchema>): Promise<void> {
    const athlete = await this.access.managed(user, ref);
    const { primarySport, ...fields } = body;
    if (fields.countryId !== undefined || fields.regionId !== undefined) {
      const countryId = fields.countryId ?? athlete.countryId;
      // Moving country without choosing a region clears the old one.
      if (countryId !== athlete.countryId && fields.regionId === undefined) fields.regionId = null;
      await this.assertPlace(countryId, fields.regionId === undefined ? athlete.regionId : fields.regionId);
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.athlete.update({ where: { id: athlete.id }, data: fields });
      if (primarySport) {
        if (!athlete.sports.some((entry) => entry.sportId === primarySport))
          throw invalid('primarySport', 'Add that sport to your profile first.');
        await tx.athleteSport.updateMany({ where: { athleteId: athlete.id }, data: { isPrimary: false } });
        await tx.athleteSport.update({
          where: { athleteId_sportId: { athleteId: athlete.id, sportId: primarySport } },
          data: { isPrimary: true },
        });
      }
      await this.changed(user, athlete, 'athlete.update', Object.keys(body), tx);
    });
  }

  async setPrivacy(user: SessionUser, ref: string, body: z.infer<typeof privacySchema>): Promise<void> {
    const athlete = await this.access.managed(user, ref);
    await this.prisma.athlete.update({
      where: { id: athlete.id },
      data: { ...body, hiddenFields: [...new Set(body.hiddenFields)] },
    });
    await this.changed(user, athlete, 'athlete.privacy', ['visibility', 'hiddenFields']);
  }

  async setFootball(
    user: SessionUser,
    ref: string,
    body: z.infer<typeof footballProfileSchema>,
  ): Promise<void> {
    const { primaryPositionId, secondaryPositionIds, ...fields } = body;
    await this.setSport(user, ref, 'football', primaryPositionId, secondaryPositionIds, (tx, athleteId) =>
      tx.footballProfile.upsert({ where: { athleteId }, create: { athleteId, ...fields }, update: fields }),
    );
  }

  async setBasketball(
    user: SessionUser,
    ref: string,
    body: z.infer<typeof basketballProfileSchema>,
  ): Promise<void> {
    const { primaryPositionId, secondaryPositionIds, ...fields } = body;
    await this.setSport(user, ref, 'basketball', primaryPositionId, secondaryPositionIds, (tx, athleteId) =>
      tx.basketballProfile.upsert({ where: { athleteId }, create: { athleteId, ...fields }, update: fields }),
    );
  }

  private async setSport(
    user: SessionUser,
    ref: string,
    sportId: SportId,
    primaryId: string,
    secondaryIds: string[],
    save: (tx: Db, athleteId: string) => Promise<unknown>,
  ): Promise<void> {
    const athlete = await this.access.managed(user, ref);
    const adding = !athlete.sports.some((entry) => entry.sportId === sportId);
    if (adding && !(await this.settings.get()).allowMultipleSports) {
      throw new AppError(403, 'ONE_SPORT_ONLY', 'Profiles can only cover one sport at the moment.');
    }
    const ids = [primaryId, ...secondaryIds];
    const valid = await this.prisma.position.count({ where: { id: { in: ids }, sportId, active: true } });
    if (valid !== ids.length)
      throw invalid('primaryPositionId', 'Choose positions from the list for this sport.');
    await this.prisma.$transaction(async (tx) => {
      if (adding) await tx.athleteSport.create({ data: { athleteId: athlete.id, sportId } });
      await tx.athletePosition.deleteMany({ where: { athleteId: athlete.id, position: { sportId } } });
      await tx.athletePosition.createMany({
        data: ids.map((positionId, index) => ({ athleteId: athlete.id, positionId, isPrimary: index === 0 })),
      });
      await save(tx, athlete.id);
      await this.changed(user, athlete, `athlete.${sportId}_profile`, ['positions', 'attributes'], tx);
    });
  }

  private async assertPlace(countryId: string, regionId: string | null): Promise<void> {
    const country = await this.prisma.country.findFirst({
      where: { id: countryId, active: true },
      select: { regions: { where: { active: true }, select: { id: true } } },
    });
    if (!country) throw invalid('countryId', 'Choose a country from the list.');
    if (regionId && !country.regions.some((region) => region.id === regionId)) {
      throw invalid('regionId', 'Choose a state or region in that country.');
    }
  }

  /** Records who changed what, then refreshes completeness and the last-updated date. */
  async changed(
    user: SessionUser,
    athlete: Pick<ManagedAthlete, 'id' | 'byGuardian'>,
    action: string,
    fields: string[],
    db: Db = this.prisma,
  ): Promise<void> {
    await this.audit.log(
      {
        actorId: user.id,
        action,
        entityType: 'Athlete',
        entityId: athlete.id,
        metadata: { fields, ...(athlete.byGuardian && { byGuardian: true }) },
      },
      db,
    );
    await this.touch(athlete.id, db);
  }

  async touch(athleteId: string, db: Db = this.prisma): Promise<void> {
    const row = await db.athlete.findUniqueOrThrow({ where: { id: athleteId }, include: profileInclude });
    const { percent } = await this.completion(row, db);
    await db.athlete.update({
      where: { id: athleteId },
      data: { completeness: percent, updatedAt: new Date() },
    });
  }

  private async completion(row: ProfileRow, db: Db = this.prisma) {
    const regions = await db.region.count({ where: { countryId: row.countryId, active: true } });
    return completionOf(row, regions > 0, await this.access.isMinor(row.private!.dateOfBirth));
  }

  // ---- Publishing -----------------------------------------------------------

  async publish(user: SessionUser, ref: string): Promise<void> {
    const athlete = await this.access.managed(user, ref);
    if (athlete.status === 'RESTRICTED')
      throw conflict('A moderator has restricted this profile. You can appeal from your account page.');
    if (athlete.status === 'IN_REVIEW' || athlete.status === 'PUBLISHED')
      throw conflict('This profile has already been submitted.');
    const row = await this.prisma.athlete.findUniqueOrThrow({
      where: { id: athlete.id },
      include: profileInclude,
    });
    const missing = (await this.completion(row)).items.filter((item) => item.required && !item.done);
    if (missing.length > 0) {
      throw new AppError(
        409,
        'PROFILE_INCOMPLETE',
        `Before you publish: ${missing.map((item) => item.label.toLowerCase()).join(', ')}.`,
      );
    }
    await this.prisma.$transaction(async (tx) => {
      if (athlete.approvedAt) {
        await tx.athlete.update({
          where: { id: athlete.id },
          data: { status: 'PUBLISHED', statusReason: null },
        });
      } else {
        await tx.athlete.update({
          where: { id: athlete.id },
          data: { status: 'IN_REVIEW', statusReason: null },
        });
        await tx.verificationCase.create({
          data: {
            type: 'PROFILE_PUBLICATION',
            submitterId: user.id,
            athleteId: athlete.id,
            events: { create: { actorId: user.id, toStatus: 'PENDING' } },
          },
        });
      }
      await this.audit.log(
        { actorId: user.id, action: 'athlete.publish', entityType: 'Athlete', entityId: athlete.id },
        tx,
      );
    });
  }

  async deactivate(user: SessionUser, ref: string): Promise<void> {
    const athlete = await this.access.managed(user, ref);
    if (athlete.status === 'RESTRICTED') throw conflict('A moderator has already hidden this profile.');
    await this.prisma.$transaction(async (tx) => {
      await tx.athlete.update({
        where: { id: athlete.id },
        data: { status: 'DEACTIVATED', featured: false },
      });
      await tx.verificationCase.updateMany({
        where: {
          athleteId: athlete.id,
          type: 'PROFILE_PUBLICATION',
          status: { in: ['PENDING', 'IN_REVIEW', 'MORE_INFO_REQUIRED'] },
        },
        data: {
          status: 'EXPIRED',
          decidedAt: new Date(),
          decisionNote: 'The profile was deactivated before review finished.',
        },
      });
      await this.audit.log(
        { actorId: user.id, action: 'athlete.deactivate', entityType: 'Athlete', entityId: athlete.id },
        tx,
      );
    });
  }

  // ---- Reading --------------------------------------------------------------

  async managedDto(user: SessionUser, ref: string): Promise<ManagedAthleteDto> {
    const athlete = await this.access.managed(user, ref);
    const row = await this.prisma.athlete.findUniqueOrThrow({
      where: { id: athlete.id },
      include: profileInclude,
    });
    const completion = await this.completion(row);
    const link = row.guardians[0];
    const media = await Promise.all(row.media.map((item) => this.media.toManaged(item)));
    return {
      publicId: row.publicId,
      displayName: row.displayName,
      bio: row.bio,
      dateOfBirth: isoDay(athlete.dateOfBirth),
      isMinor: athlete.minor,
      ageBand: ageBandOf(athlete.dateOfBirth),
      countryId: row.countryId,
      regionId: row.regionId,
      city: row.city,
      photoUrl:
        media.find((item) => item.purpose === 'PROFILE_PHOTO' && item.moderation !== 'REJECTED')?.thumbUrl ??
        null,
      status: row.status,
      statusReason: row.statusReason,
      visibility: row.visibility,
      effectiveVisibility: this.access.effectiveVisibility(row.visibility, athlete.minor, link),
      hiddenFields: row.hiddenFields as HideableField[],
      sports: toSportProfiles(row),
      career: row.career.map((entry) => ({ ...toCareer(entry, true), countryId: entry.team.countryId })),
      statistics: row.statistics.map((entry) => ({
        ...toStatistics(entry, true),
        seasonId: entry.seasonId,
        competitionId: entry.competitionId,
        teamType: entry.team.type,
        countryId: entry.team.countryId,
      })),
      achievements: row.achievements.map(toAchievement),
      media,
      verifications: row.cases.map((entry) => toCaseDto(entry, row)),
      identityStatus: row.cases.find((entry) => entry.type === 'ATHLETE_IDENTITY')?.status ?? 'NOT_SUBMITTED',
      completion,
      publishBlockers: completion.items
        .filter((item) => item.required && !item.done)
        .map((item) => item.label),
      guardian: link
        ? {
            status: link.status,
            name: link.invitedName,
            email: link.invitedEmail,
            relationship: link.relationship,
            allowPublicProfile: link.allowPublicProfile,
            allowConnectionRequests: link.allowConnectionRequests,
            decidedAt: link.decidedAt?.toISOString() ?? null,
          }
        : null,
      managedByGuardian: athlete.byGuardian,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async profile(viewer: Viewer, id: string): Promise<AthleteProfileDto> {
    const visible = await this.prisma.athlete.findFirst({
      where: { AND: [{ publicId: id }, await this.access.visibleTo(viewer)] },
      select: { id: true },
    });
    if (!visible) throw notFound('That profile');
    return this.profileDto(visible.id, viewer, viewer.scout ? 'SCOUT' : 'PUBLIC');
  }

  /** What other people would see, for the owner or guardian, whether or not the profile is published. */
  async preview(user: SessionUser, ref: string): Promise<AthleteProfileDto> {
    const athlete = await this.access.managed(user, ref);
    return this.profileDto(athlete.id, { user }, athlete.byGuardian ? 'GUARDIAN' : 'OWNER');
  }

  /** For reviewers, who also see hidden sections. Callers must check the permission first. */
  adminProfile(id: string): Promise<AthleteProfileDto> {
    return this.profileDto(id, {}, 'ADMIN');
  }

  private async profileDto(
    id: string,
    viewer: Viewer,
    kind: AthleteProfileDto['viewer']['kind'],
  ): Promise<AthleteProfileDto> {
    const row = await this.prisma.athlete.findUniqueOrThrow({ where: { id }, include: profileInclude });
    const admin = kind === 'ADMIN';
    const hidden = admin ? [] : (row.hiddenFields as HideableField[]);
    const shows = (field: HideableField) => !hidden.includes(field);
    const minor = await this.access.isMinor(row.private!.dateOfBirth);
    const media = row.media.filter((item) => item.moderation === 'APPROVED');
    const photos = shows('photos') ? media.filter((item) => item.type === 'PHOTO') : [];
    const portrait = photos.find((item) => item.purpose === 'PROFILE_PHOTO');
    return {
      publicId: row.publicId,
      displayName: row.displayName,
      bio: row.bio,
      ageBand: ageBandOf(row.private!.dateOfBirth),
      country: row.country.name,
      region: shows('region') ? (row.region?.name ?? null) : null,
      city: shows('city') && (!minor || admin) ? row.city : null,
      photoUrl: portrait?.storageKey ? await this.storage.url(portrait.storageKey) : null,
      sports: toSportProfiles(row).map((sport) =>
        shows('height') ? sport : { ...sport, heightCm: null, wingspanCm: null },
      ),
      currentTeams: shows('currentTeam')
        ? row.career
            .filter((entry) => !entry.endDate && entry.verification === 'VERIFIED')
            .map((entry) => ({
              sport: entry.sportId as SportId,
              teamName: toCareer(entry, admin).teamName,
              verification: entry.verification,
            }))
        : [],
      career: shows('careerHistory')
        ? row.career
            .filter((entry) => shows('currentTeam') || entry.endDate)
            .map((entry) => toCareer(entry, admin))
        : [],
      statistics: shows('statistics')
        ? row.statistics.map((entry) => {
            const secret =
              !shows('currentTeam') &&
              row.career.some((spell) => !spell.endDate && spell.teamId === entry.teamId);
            return { ...toStatistics(entry, admin), ...(secret && { teamName: 'Team not shown' }) };
          })
        : [],
      achievements: shows('achievements') ? row.achievements.map(toAchievement) : [],
      videos: media
        .filter((item) => item.type === 'VIDEO')
        .map((item) => ({
          id: item.id,
          sport: item.sportId as SportId,
          provider: item.provider!,
          providerId: item.providerVideoId!,
          title: item.title ?? 'Highlight',
          description: item.description,
          eventDate: item.eventDate ? isoDay(item.eventDate) : null,
          competitionName: item.competitionName,
        })),
      photos: await Promise.all(
        photos
          .filter((item) => item.purpose === 'GALLERY')
          .map(async (item) => ({
            id: item.id,
            url: await this.storage.url(item.storageKey!),
            thumbUrl: await this.storage.url(item.thumbKey!),
            title: item.title,
          })),
      ),
      verification: toLabels(row, hidden),
      isSample: row.isSample,
      updatedAt: row.updatedAt.toISOString(),
      viewer: { kind, contact: await this.contactPath(viewer, row, minor) },
    };
  }

  private async contactPath(
    viewer: Viewer,
    row: ProfileRow,
    minor: boolean,
  ): Promise<AthleteProfileDto['viewer']['contact']> {
    if (!viewer.user) return 'SIGN_IN';
    if (!viewer.scout) return 'NOT_AVAILABLE';
    const latest = await this.prisma.connectionRequest.findFirst({
      where: { scoutId: viewer.scout.id, athleteId: row.id, status: { in: ['PENDING', 'ACCEPTED'] } },
      select: { status: true },
    });
    if (latest) return latest.status === 'ACCEPTED' ? 'CONNECTED' : 'OPEN_REQUEST';
    if (!minor) return 'AVAILABLE';
    return row.guardians[0]?.status === 'GRANTED' && row.guardians[0].allowConnectionRequests
      ? 'AVAILABLE_VIA_GUARDIAN'
      : 'NOT_AVAILABLE';
  }

  async search(viewer: Viewer, query: DiscoverSearch): Promise<Paged<AthleteCardDto>> {
    const where: Prisma.AthleteWhereInput = {
      AND: [await this.access.visibleTo(viewer), discoveryWhere(query)],
    };
    const [rows, total] = await Promise.all([
      this.prisma.athlete.findMany({
        where,
        select: cardSelect,
        orderBy: ORDER[query.sort],
        ...skipTake(query.page, query.pageSize),
      }),
      this.prisma.athlete.count({ where }),
    ]);
    const items = await Promise.all(rows.map((row) => toCard(row, this.storage, query.sport)));
    if (query.page === 1) await this.count('search');
    return paged(items, total, query.page, query.pageSize);
  }

  async featured(sport: SportId, take = 4): Promise<AthleteCardDto[]> {
    const rows = await this.prisma.athlete.findMany({
      where: {
        AND: [await this.access.visibleTo({}), { featured: true, sports: { some: { sportId: sport } } }],
      },
      select: cardSelect,
      orderBy: ORDER.updated,
      take,
    });
    return Promise.all(rows.map((row) => toCard(row, this.storage, sport)));
  }

  /** Cards for specific athletes, in the order given, leaving out any this viewer may not see. */
  async cards(viewer: Viewer, ids: string[], sport?: SportId): Promise<Map<string, AthleteCardDto>> {
    const rows = await this.prisma.athlete.findMany({
      where: { AND: [{ id: { in: ids } }, await this.access.visibleTo(viewer)] },
      select: cardSelect,
    });
    return new Map(
      await Promise.all(rows.map(async (row) => [row.id, await toCard(row, this.storage, sport)] as const)),
    );
  }

  /** The internal id of an athlete this viewer can see. */
  async visibleId(viewer: Viewer, id: string): Promise<string> {
    const row = await this.prisma.athlete.findFirst({
      where: { AND: [{ publicId: id }, await this.access.visibleTo(viewer)] },
      select: { id: true },
    });
    if (!row) throw notFound('That profile');
    return row.id;
  }

  // ---- Activity -------------------------------------------------------------

  /** Counts one view per viewer per day. The viewer key is a keyed hash, so the viewer cannot be recovered. */
  async recordView(viewer: Viewer, id: string, viewerKey: string, fromSearch: boolean): Promise<void> {
    const athleteId = await this.visibleId(viewer, id);
    await this.prisma.profileView.createMany({
      data: { athleteId, viewerKey, byScout: Boolean(viewer.scout), fromSearch, day: today() },
      skipDuplicates: true,
    });
  }

  async activity(user: SessionUser, ref: string, days: number): Promise<AthleteActivityDto> {
    const athlete = await this.access.managed(user, ref);
    const since = parseDay(isoDay(daysFromNow(1 - days)));
    const [rows, shortlisted, openRequests] = await Promise.all([
      this.prisma.profileView.groupBy({
        by: ['day', 'byScout'],
        where: { athleteId: athlete.id, day: { gte: since } },
        _count: true,
      }),
      this.prisma.shortlistAthlete.findMany({
        where: { athleteId: athlete.id },
        select: { shortlist: { select: { ownerId: true } } },
      }),
      this.prisma.connectionRequest.count({ where: { athleteId: athlete.id, status: 'PENDING' } }),
    ]);
    const views = Array.from({ length: days }, (_, index) => {
      const date = isoDay(new Date(since.getTime() + index * 86_400_000));
      const on = (byScout: boolean) =>
        rows.find((row) => isoDay(row.day) === date && row.byScout === byScout)?._count ?? 0;
      return { date, public: on(false), scouts: on(true) };
    });
    const scoutViews = views.reduce((sum, view) => sum + view.scouts, 0);
    return {
      days,
      views,
      scoutViews,
      totalViews: scoutViews + views.reduce((sum, view) => sum + view.public, 0),
      shortlistedCount: new Set(shortlisted.map((row) => row.shortlist.ownerId)).size,
      openRequests,
    };
  }

  async count(name: string): Promise<void> {
    const day = today();
    await this.prisma.dailyCounter.upsert({
      where: { day_name: { day, name } },
      create: { day, name, count: 1 },
      update: { count: { increment: 1 } },
    });
  }
}
