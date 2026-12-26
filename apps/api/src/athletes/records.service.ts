import { Injectable } from '@nestjs/common';
import type { achievementSchema, statisticsSchema, teamHistorySchema } from '@unboxtalent/shared';
import type { z } from 'zod';
import { AppError, invalid, notFound } from '../common/errors.js';
import { normalizeName, parseDay } from '../common/util.js';
import { AccessService, type ManagedAthlete, type SessionUser } from '../platform/access.service.js';
import { type Db, PrismaService } from '../prisma.js';
import { AthletesService } from './athletes.service.js';

type RecordKey = 'teamHistoryId' | 'statisticsId' | 'achievementId';

/** Career history, season statistics and achievements. Editing a reviewed record returns it to self-reported. */
@Injectable()
export class RecordsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly athletes: AthletesService,
  ) {}

  async saveCareer(
    user: SessionUser,
    ref: string,
    id: string | null,
    body: z.infer<typeof teamHistorySchema>,
  ): Promise<void> {
    const athlete = await this.athleteFor(user, ref, body.sport);
    if (id)
      await this.assertOwn(this.prisma.athleteTeamHistory.count({ where: { id, athleteId: athlete.id } }));
    await this.prisma.$transaction(async (tx) => {
      const data = {
        sportId: body.sport,
        teamId: await this.team(tx, body.sport, body.team),
        role: body.role,
        startDate: parseDay(body.startDate),
        endDate: body.endDate ? parseDay(body.endDate) : null,
        verification: 'NOT_SUBMITTED' as const,
      };
      if (id) {
        await tx.athleteTeamHistory.update({ where: { id }, data });
        await this.supersede(tx, 'teamHistoryId', id);
      } else {
        await tx.athleteTeamHistory.create({ data: { ...data, athleteId: athlete.id } });
      }
      await this.athletes.changed(user, athlete, id ? 'career.update' : 'career.create', ['career'], tx);
    });
  }

  async saveStatistics(
    user: SessionUser,
    ref: string,
    id: string | null,
    body: z.infer<typeof statisticsSchema>,
  ): Promise<void> {
    const athlete = await this.athleteFor(user, ref, body.sport);
    if (id)
      await this.assertOwn(
        this.prisma.athleteSeasonStatistics.count({ where: { id, athleteId: athlete.id } }),
      );
    const [competition, season, metrics] = await Promise.all([
      this.prisma.competition.count({ where: { id: body.competitionId, sportId: body.sport } }),
      this.prisma.season.count({ where: { id: body.seasonId } }),
      this.prisma.metricDefinition.findMany({ where: { sportId: body.sport, active: true } }),
    ]);
    if (!competition) throw invalid('competitionId', 'Choose a competition for this sport.');
    if (!season) throw invalid('seasonId', 'Choose a season from the list.');
    const values = Object.entries(body.values).map(([key, value]) => {
      const metric = metrics.find((candidate) => candidate.key === key);
      if (!metric) throw invalid(`values.${key}`, 'This figure is not used for this sport.');
      if (value > metric.maxValue)
        throw invalid(`values.${key}`, `${metric.name} cannot be more than ${metric.maxValue}.`);
      if (metric.valueType === 'INTEGER' && !Number.isInteger(value))
        throw invalid(`values.${key}`, `${metric.name} must be a whole number.`);
      return { metricId: metric.id, value };
    });
    await this.prisma.$transaction(async (tx) => {
      const data = {
        sportId: body.sport,
        seasonId: body.seasonId,
        competitionId: body.competitionId,
        teamId: await this.team(tx, body.sport, body.team),
        sourceType: body.sourceType,
        sourceReference: body.sourceReference,
        context: body.context,
        verification: 'NOT_SUBMITTED' as const,
        reviewerId: null,
        reviewedAt: null,
        submittedAt: new Date(),
      };
      const clash = await tx.athleteSeasonStatistics.findFirst({
        where: {
          athleteId: athlete.id,
          seasonId: data.seasonId,
          competitionId: data.competitionId,
          teamId: data.teamId,
          NOT: { id: id ?? undefined },
        },
      });
      if (clash)
        throw new AppError(
          409,
          'DUPLICATE_RECORD',
          'You already have a record for this team, competition and season. Edit that one instead.',
        );
      if (id) {
        await tx.statisticValue.deleteMany({ where: { statisticsId: id } });
        await tx.athleteSeasonStatistics.update({
          where: { id },
          data: { ...data, values: { create: values } },
        });
        await this.supersede(tx, 'statisticsId', id);
      } else {
        await tx.athleteSeasonStatistics.create({
          data: { ...data, athleteId: athlete.id, values: { create: values } },
        });
      }
      await this.athletes.changed(
        user,
        athlete,
        id ? 'statistics.update' : 'statistics.create',
        ['statistics'],
        tx,
      );
    });
  }

  async saveAchievement(
    user: SessionUser,
    ref: string,
    id: string | null,
    body: z.infer<typeof achievementSchema>,
  ): Promise<void> {
    const athlete = await this.athleteFor(user, ref, body.sport);
    if (id) await this.assertOwn(this.prisma.achievement.count({ where: { id, athleteId: athlete.id } }));
    const { sport, ...fields } = body;
    const data = { ...fields, sportId: sport, verification: 'NOT_SUBMITTED' as const };
    await this.prisma.$transaction(async (tx) => {
      if (id) {
        await tx.achievement.update({ where: { id }, data });
        await this.supersede(tx, 'achievementId', id);
      } else {
        await tx.achievement.create({ data: { ...data, athleteId: athlete.id } });
      }
      await this.athletes.changed(
        user,
        athlete,
        id ? 'achievement.update' : 'achievement.create',
        ['achievements'],
        tx,
      );
    });
  }

  async remove(
    user: SessionUser,
    ref: string,
    kind: 'career' | 'statistics' | 'achievement',
    id: string,
  ): Promise<void> {
    const athlete = await this.access.managed(user, ref);
    const where = { id, athleteId: athlete.id };
    const { count } =
      kind === 'career'
        ? await this.prisma.athleteTeamHistory.deleteMany({ where })
        : kind === 'statistics'
          ? await this.prisma.athleteSeasonStatistics.deleteMany({ where })
          : await this.prisma.achievement.deleteMany({ where });
    if (!count) throw notFound('That record');
    await this.athletes.changed(user, athlete, `${kind}.delete`, [kind]);
  }

  private async athleteFor(user: SessionUser, ref: string, sport: string): Promise<ManagedAthlete> {
    const athlete = await this.access.managed(user, ref);
    if (!athlete.sports.some((entry) => entry.sportId === sport))
      throw invalid('sport', 'Add this sport to your profile first.');
    return athlete;
  }

  private async assertOwn(count: Promise<number>): Promise<void> {
    if (!(await count)) throw notFound('That record');
  }

  private async team(
    tx: Db,
    sportId: string,
    team: z.infer<typeof teamHistorySchema>['team'],
  ): Promise<string> {
    const key = {
      sportId,
      countryId: team.countryId,
      type: team.type,
      normalizedName: normalizeName(team.name),
    };
    if (!key.normalizedName) throw invalid('team.name', 'Enter the team’s name.');
    const row = await tx.team.upsert({
      where: { sportId_countryId_type_normalizedName: key },
      create: { ...key, name: team.name },
      update: {},
      select: { id: true },
    });
    return row.id;
  }

  /** Earlier review decisions no longer describe an edited record, so they are closed. */
  private async supersede(tx: Db, key: RecordKey, id: string): Promise<void> {
    await tx.verificationCase.updateMany({
      where: { [key]: id, status: { in: ['PENDING', 'IN_REVIEW', 'MORE_INFO_REQUIRED', 'VERIFIED'] } },
      data: {
        status: 'EXPIRED',
        decidedAt: new Date(),
        decisionNote: 'The record was edited after it was submitted.',
      },
    });
  }
}
