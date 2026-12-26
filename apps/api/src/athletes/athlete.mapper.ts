import {
  type AchievementDto,
  ageBandOf,
  type AthleteCardDto,
  type CareerDto,
  type HideableField,
  type PositionDto,
  type SportId,
  type SportProfileDto,
  type StatisticsDto,
  type VerificationLabels,
} from '@unboxtalent/shared';
import { isoDay } from '../common/util.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { StorageService } from '../platform/storage.service.js';

const current = { endDate: null } satisfies Prisma.AthleteTeamHistoryWhereInput;

export const cardSelect = {
  id: true,
  publicId: true,
  displayName: true,
  hiddenFields: true,
  isSample: true,
  updatedAt: true,
  country: { select: { name: true } },
  region: { select: { name: true } },
  private: { select: { dateOfBirth: true } },
  sports: true,
  positions: { where: { isPrimary: true }, include: { position: true } },
  career: {
    where: { ...current, verification: 'VERIFIED' },
    include: { team: true },
    orderBy: { startDate: 'desc' },
  },
  media: {
    where: { moderation: 'APPROVED', OR: [{ purpose: 'PROFILE_PHOTO' }, { type: 'VIDEO' }] },
    select: { purpose: true, type: true, sportId: true, thumbKey: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  },
  cases: { where: { type: 'ATHLETE_IDENTITY', status: 'VERIFIED' }, select: { id: true }, take: 1 },
  _count: {
    select: {
      career: { where: { verification: 'VERIFIED' } },
      statistics: { where: { verification: 'VERIFIED' } },
    },
  },
} satisfies Prisma.AthleteSelect;
type CardRow = Prisma.AthleteGetPayload<{ select: typeof cardSelect }>;

export const profileInclude = {
  country: true,
  region: true,
  private: true,
  sports: { orderBy: { isPrimary: 'desc' } },
  positions: { include: { position: true } },
  football: true,
  basketball: true,
  career: { include: { team: true }, orderBy: [{ startDate: 'desc' }, { id: 'asc' }] },
  statistics: {
    include: {
      team: true,
      season: true,
      competition: true,
      values: { include: { metric: true }, orderBy: { metric: { sortOrder: 'asc' } } },
    },
    orderBy: [{ season: { startDate: 'desc' } }, { id: 'asc' }],
  },
  achievements: { orderBy: [{ year: 'desc' }, { id: 'asc' }] },
  media: { where: { purpose: { not: 'EVIDENCE' } }, orderBy: { createdAt: 'desc' } },
  cases: { orderBy: { submittedAt: 'desc' } },
  guardians: { orderBy: { createdAt: 'desc' }, take: 1 },
} satisfies Prisma.AthleteInclude;
export type ProfileRow = Prisma.AthleteGetPayload<{ include: typeof profileInclude }>;

/** School names are never shown to other people, because they reveal where a young person can be found. */
const teamName = (team: { name: string; type: string }, full: boolean) =>
  team.type === 'SCHOOL' && !full ? 'School team' : team.name;

export const toPosition = (position: {
  id: string;
  name: string;
  code: string;
  group: string;
  mapX: number | null;
  mapY: number | null;
}): PositionDto => ({
  id: position.id,
  name: position.name,
  code: position.code,
  group: position.group,
  mapX: position.mapX,
  mapY: position.mapY,
});

export async function toCard(
  row: CardRow,
  storage: StorageService,
  wanted?: SportId,
): Promise<AthleteCardDto> {
  const hidden = row.hiddenFields as HideableField[];
  const primary = row.sports.find((entry) => entry.isPrimary) ?? row.sports[0];
  const sport = (
    wanted && row.sports.some((entry) => entry.sportId === wanted) ? wanted : primary?.sportId
  ) as SportId;
  const photo = hidden.includes('photos')
    ? undefined
    : row.media.find((item) => item.purpose === 'PROFILE_PHOTO');
  const team = hidden.includes('currentTeam')
    ? undefined
    : row.career.find((entry) => entry.sportId === sport)?.team;
  const position = row.positions.find((entry) => entry.position.sportId === sport)?.position;
  return {
    publicId: row.publicId,
    displayName: row.displayName,
    sport,
    ageBand: ageBandOf(row.private!.dateOfBirth),
    position: position ? toPosition(position) : null,
    country: row.country.name,
    region: hidden.includes('region') ? null : (row.region?.name ?? null),
    team: team ? teamName(team, false) : null,
    photoUrl: photo?.thumbKey ? await storage.url(photo.thumbKey) : null,
    hasVideo: row.media.some((item) => item.type === 'VIDEO' && item.sportId === sport),
    verification: {
      identity: row.cases.length > 0,
      verifiedCareerRecords: hidden.includes('careerHistory') ? 0 : row._count.career,
      verifiedStatistics: hidden.includes('statistics') ? 0 : row._count.statistics,
    },
    isSample: row.isSample,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toSportProfiles(row: ProfileRow): SportProfileDto[] {
  return row.sports.map(({ sportId, isPrimary }) => {
    const mine = row.positions.filter((entry) => entry.position.sportId === sportId);
    const primary = mine.find((entry) => entry.isPrimary);
    const football = sportId === 'football' ? row.football : null;
    const basketball = sportId === 'basketball' ? row.basketball : null;
    return {
      sport: sportId as SportId,
      isPrimary,
      primaryPosition: primary ? toPosition(primary.position) : null,
      secondaryPositions: mine.filter((entry) => !entry.isPrimary).map((entry) => toPosition(entry.position)),
      heightCm: football?.heightCm ?? basketball?.heightCm ?? null,
      preferredFoot: football?.preferredFoot ?? null,
      shootingHand: basketball?.shootingHand ?? null,
      wingspanCm: basketball?.wingspanCm ?? null,
    };
  });
}

export const toCareer = (row: ProfileRow['career'][number], full: boolean): CareerDto => ({
  id: row.id,
  sport: row.sportId as SportId,
  teamName: teamName(row.team, full),
  teamType: row.team.type,
  role: row.role,
  startDate: isoDay(row.startDate),
  endDate: row.endDate ? isoDay(row.endDate) : null,
  verification: row.verification,
});

export const toStatistics = (row: ProfileRow['statistics'][number], full: boolean): StatisticsDto => ({
  id: row.id,
  sport: row.sportId as SportId,
  season: row.season.name,
  competition: row.competition.name,
  competitionLevel: row.competition.level,
  teamName: teamName(row.team, full),
  sourceType: row.sourceType,
  sourceReference: full ? row.sourceReference : null,
  context: row.context,
  values: row.values.map(({ metric, value }) => ({
    key: metric.key,
    name: metric.name,
    shortLabel: metric.shortLabel,
    valueType: metric.valueType,
    value: Number(value),
  })),
  verification: row.verification,
  submittedAt: row.submittedAt.toISOString(),
  reviewedAt: row.reviewedAt?.toISOString() ?? null,
});

export const toAchievement = (row: ProfileRow['achievements'][number]): AchievementDto => ({
  id: row.id,
  sport: row.sportId as SportId,
  title: row.title,
  issuer: row.issuer,
  year: row.year,
  description: row.description,
  verification: row.verification,
});

export const toLabels = (row: ProfileRow, hidden: HideableField[]): VerificationLabels => ({
  identity: row.cases.some((entry) => entry.type === 'ATHLETE_IDENTITY' && entry.status === 'VERIFIED'),
  verifiedCareerRecords: hidden.includes('careerHistory')
    ? 0
    : row.career.filter((entry) => entry.verification === 'VERIFIED').length,
  verifiedStatistics: hidden.includes('statistics')
    ? 0
    : row.statistics.filter((entry) => entry.verification === 'VERIFIED').length,
});
