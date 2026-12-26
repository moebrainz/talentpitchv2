import { birthDateRange, type DiscoverSearch, type HideableField } from '@unboxtalent/shared';
import { normalizeName } from '../common/util.js';
import type { Prisma } from '../generated/prisma/client.js';

/**
 * Turns search filters into a query. A filter on something an athlete has hidden never matches them, so
 * hidden details cannot be worked out by filtering.
 */
export function discoveryWhere(query: DiscoverSearch): Prisma.AthleteWhereInput {
  const and: Prisma.AthleteWhereInput[] = [{ sports: { some: { sportId: query.sport } } }];
  const unlessHidden = (field: HideableField, where: Prisma.AthleteWhereInput) =>
    and.push(where, { NOT: { hiddenFields: { has: field } } });

  if (query.q) {
    and.push({
      OR: [{ displayName: { contains: query.q, mode: 'insensitive' } }, { publicId: query.q.toUpperCase() }],
    });
  }
  if (query.country) and.push({ countryId: query.country });
  if (query.region) unlessHidden('region', { regionId: query.region });
  if (query.ageBand?.length) {
    and.push({
      OR: query.ageBand.map((band) => {
        const { after, onOrBefore } = birthDateRange(band);
        return { private: { dateOfBirth: { gt: after, lte: onOrBefore } } };
      }),
    });
  }
  if (query.position?.length) {
    and.push({ positions: { some: { position: { sportId: query.sport, code: { in: query.position } } } } });
  }
  if (query.hasVideo) {
    and.push({ media: { some: { type: 'VIDEO', moderation: 'APPROVED', sportId: query.sport } } });
  }
  if (query.sport === 'football' && query.foot) and.push({ football: { preferredFoot: query.foot } });
  if (query.sport === 'basketball' && query.hand) and.push({ basketball: { shootingHand: query.hand } });
  if (query.minHeight !== undefined || query.maxHeight !== undefined) {
    const heightCm = { gte: query.minHeight, lte: query.maxHeight };
    unlessHidden(
      'height',
      query.sport === 'football' ? { football: { heightCm } } : { basketball: { heightCm } },
    );
  }
  if (query.team) {
    unlessHidden('currentTeam', {
      career: {
        some: {
          sportId: query.sport,
          endDate: null,
          // Matching on a school name would reveal it.
          team: { type: { not: 'SCHOOL' }, normalizedName: { contains: normalizeName(query.team) } },
        },
      },
    });
  }
  if (query.level?.length) {
    unlessHidden('statistics', {
      statistics: { some: { sportId: query.sport, competition: { level: { in: query.level } } } },
    });
  }
  if (query.metric && query.metricMin !== undefined) {
    unlessHidden('statistics', {
      statistics: {
        some: {
          sportId: query.sport,
          values: {
            some: { metric: { key: query.metric, sportId: query.sport }, value: { gte: query.metricMin } },
          },
        },
      },
    });
  }
  for (const type of query.verified ?? []) {
    if (type === 'ATHLETE_IDENTITY') and.push({ cases: { some: { type, status: 'VERIFIED' } } });
    if (type === 'TEAM_HISTORY')
      unlessHidden('careerHistory', { career: { some: { sportId: query.sport, verification: 'VERIFIED' } } });
    if (type === 'STATISTICS')
      unlessHidden('statistics', {
        statistics: { some: { sportId: query.sport, verification: 'VERIFIED' } },
      });
  }
  return { AND: and };
}
