import { Injectable } from '@nestjs/common';
import {
  type AdminAnalyticsDto,
  AGE_BAND_LABELS,
  AGE_BANDS,
  ageBandOf,
  CONNECTION_STATUSES,
  type ConnectionStatus,
  SPORT_LABELS,
  SPORTS,
} from '@unboxtalent/shared';
import { daysFromNow, isoDay, parseDay } from '../common/util.js';
import type { SessionUser } from '../platform/access.service.js';
import { AuditService } from '../platform/audit.service.js';
import { PrismaService } from '../prisma.js';

/** Groups smaller than this are left out, so a figure can never describe one identifiable person. */
const SMALLEST_GROUP = 5;

const average = (values: number[]) =>
  values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Seeded sample profiles are left out of every athlete figure. */
  async summary(days: number): Promise<AdminAnalyticsDto> {
    const since = parseDay(isoDay(daysFromNow(1 - days)));
    const real = { isSample: false };
    const [
      signups,
      athletes,
      withVideo,
      withCareer,
      scouts,
      verifiedScouts,
      counters,
      views,
      connections,
      hours,
    ] = await Promise.all([
      this.prisma.$queryRaw<{ day: Date; role: string; count: number }[]>`
        SELECT date_trunc('day', "createdAt" AT TIME ZONE 'UTC')::date AS day, role::text, count(*)::int AS count
        FROM user_roles WHERE "createdAt" >= ${since} GROUP BY 1, 2`,
      this.prisma.athlete.findMany({
        where: real,
        select: {
          completeness: true,
          private: { select: { dateOfBirth: true } },
          sports: { select: { sportId: true } },
          region: { select: { name: true } },
        },
      }),
      this.prisma.athlete.count({
        where: { ...real, media: { some: { type: 'VIDEO', moderation: 'APPROVED' } } },
      }),
      this.prisma.athlete.count({
        where: { ...real, OR: [{ career: { some: {} } }, { statistics: { some: {} } }] },
      }),
      this.prisma.scoutProfile.count(),
      this.prisma.scoutProfile.count({
        where: { verification: 'VERIFIED', verifiedUntil: { gt: new Date() } },
      }),
      this.prisma.dailyCounter.groupBy({
        by: ['name'],
        where: { day: { gte: since } },
        _sum: { count: true },
      }),
      this.prisma.profileView.groupBy({
        by: ['byScout', 'fromSearch'],
        where: { day: { gte: since } },
        _count: true,
      }),
      this.prisma.connectionRequest.groupBy({
        by: ['status'],
        where: { createdAt: { gte: since } },
        _count: true,
      }),
      this.prisma.$queryRaw<{ verification: number | null; report: number | null }[]>`
        SELECT
          (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM "decidedAt" - "submittedAt") / 3600)
             FROM verification_cases WHERE "decidedAt" >= ${since} AND "reviewerId" IS NOT NULL)::float AS verification,
          (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM "resolvedAt" - "createdAt") / 3600)
             FROM reports WHERE "resolvedAt" >= ${since})::float AS report`,
    ]);
    const counter = (name: string) => counters.find((row) => row.name === name)?._sum.count ?? 0;
    const viewCount = (test: (row: (typeof views)[number]) => boolean) =>
      views.filter(test).reduce((sum, row) => sum + row._count, 0);
    const group = (label: string, members: typeof athletes) => ({
      label,
      count: members.length,
      average: average(members.map((row) => row.completeness)),
    });
    const shown = (row: { count: number }) => row.count >= SMALLEST_GROUP;
    const regions = [...new Set(athletes.flatMap((row) => row.region?.name ?? []))].sort();
    const round = (value: number | null | undefined) => (value == null ? null : Math.round(value * 10) / 10);
    return {
      days,
      registrations: Array.from({ length: days }, (_, index) => {
        const date = isoDay(new Date(since.getTime() + index * 86_400_000));
        const on = (role: string) =>
          signups.find((row) => isoDay(row.day) === date && row.role === role)?.count ?? 0;
        return { date, athletes: on('ATHLETE'), scouts: on('SCOUT'), guardians: on('GUARDIAN') };
      }),
      completedProfiles: athletes.filter((row) => row.completeness === 100).length,
      athletes: athletes.length,
      withVideo,
      withCareer,
      scouts,
      verifiedScouts,
      searches: counter('search'),
      profileViewsFromSearch: viewCount((row) => row.fromSearch),
      scoutProfileViews: viewCount((row) => row.byScout),
      shortlistAdds: counter('shortlist_add'),
      connections: Object.fromEntries(
        CONNECTION_STATUSES.map((status) => [
          status,
          connections.find((row) => row.status === status)?._count ?? 0,
        ]),
      ) as Record<ConnectionStatus, number>,
      medianVerificationHours: round(hours[0]?.verification),
      medianReportHours: round(hours[0]?.report),
      completenessBySport: SPORTS.map((sport) =>
        group(
          SPORT_LABELS[sport],
          athletes.filter((row) => row.sports.some((entry) => entry.sportId === sport)),
        ),
      ).filter(shown),
      completenessByAgeBand: AGE_BANDS.map((band) =>
        group(
          AGE_BAND_LABELS[band],
          athletes.filter((row) => row.private && ageBandOf(row.private.dateOfBirth) === band),
        ),
      ).filter(shown),
      completenessByRegion: regions
        .map((name) =>
          group(
            name,
            athletes.filter((row) => row.region?.name === name),
          ),
        )
        .filter(shown),
    };
  }

  /** Totals only. Nothing in the file is about one person. */
  async csv(user: SessionUser, days: number): Promise<string> {
    const data = await this.summary(days);
    const rows: (string | number)[][] = [
      ['Measure', 'Value'],
      ['Period in days', data.days],
      ['Athlete profiles', data.athletes],
      ['Complete athlete profiles', data.completedProfiles],
      ['Profiles with an approved video', data.withVideo],
      ['Profiles with career or season records', data.withCareer],
      ['Scout accounts', data.scouts],
      ['Verified scouts', data.verifiedScouts],
      ['Searches', data.searches],
      ['Profile views from search', data.profileViewsFromSearch],
      ['Profile views by verified scouts', data.scoutProfileViews],
      ['Shortlist additions', data.shortlistAdds],
      ...Object.entries(data.connections).map(([status, count]) => [
        `Contact requests: ${status.toLowerCase()}`,
        count,
      ]),
      ['Median hours to a verification decision', data.medianVerificationHours ?? ''],
      ['Median hours to resolve a report', data.medianReportHours ?? ''],
      ...[...data.completenessBySport, ...data.completenessByAgeBand, ...data.completenessByRegion].map(
        (row) => [`Average completeness %: ${row.label}`, row.average],
      ),
    ];
    await this.audit.log({
      actorId: user.id,
      action: 'analytics.export',
      entityType: 'Analytics',
      entityId: `${days}d`,
    });
    // A leading = + - or @ would run as a formula in a spreadsheet.
    const cell = (value: string | number) =>
      `"${String(value)
        .replace(/^[=+\-@]/, "'$&")
        .replace(/"/g, '""')}"`;
    return rows.map((row) => row.map(cell).join(',')).join('\r\n');
  }
}
