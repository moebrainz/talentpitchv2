import type { PrismaService } from '../prisma.js';
import { COUNTRIES, NIGERIAN_STATES, seasonsUntil, SPORT_DATA } from './reference-data.js';

/** Adds missing reference rows. Never overwrites what an administrator has changed, so it is safe to run on every release. */
export async function seedReference(prisma: PrismaService): Promise<void> {
  const skipDuplicates = true;
  await prisma.country.createMany({
    data: Object.entries(COUNTRIES).map(([code, name]) => ({ code, name })),
    skipDuplicates,
  });
  const nigeria = await prisma.country.findUniqueOrThrow({ where: { code: 'NG' } });
  await prisma.region.createMany({
    data: NIGERIAN_STATES.map((name) => ({ name, countryId: nigeria.id })),
    skipDuplicates,
  });

  for (const [index, [sportId, sport]] of Object.entries(SPORT_DATA).entries()) {
    await prisma.sport.createMany({
      data: [{ id: sportId, name: sport.name, sortOrder: index }],
      skipDuplicates,
    });
    await prisma.position.createMany({
      data: sport.positions.map(([code, name, group, mapX, mapY], sortOrder) => ({
        sportId,
        code,
        name,
        group,
        mapX,
        mapY,
        sortOrder,
      })),
      skipDuplicates,
    });
    await prisma.metricDefinition.createMany({
      data: sport.metrics.map(([key, name, shortLabel, valueType, maxValue], sortOrder) => ({
        sportId,
        key,
        name,
        shortLabel,
        valueType,
        maxValue,
        sortOrder,
      })),
      skipDuplicates,
    });
    await prisma.competition.createMany({
      data: sport.competitions.map(([name, level, country]) => ({
        sportId,
        name,
        level,
        countryId: country ? nigeria.id : null,
      })),
      skipDuplicates,
    });
  }
  await prisma.season.createMany({ data: seasonsUntil(new Date().getUTCFullYear()), skipDuplicates });
}
