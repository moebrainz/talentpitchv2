import { SPORT_LABELS, STAT_SOURCE_LABELS, TEAM_TYPE_LABELS } from '@unboxtalent/shared';
import { Badge, Card, CardTitle, Empty, PageTitle, VerificationBadge } from '@/components/ui/basics';
import { getReference } from '@/lib/api-server';
import { formatRange, formatStat } from '@/lib/format';
import { loadManaged, type Managed } from './athlete-sections';
import { AchievementDialog, CareerDialog, DeleteRecord, StatisticsDialog } from './record-forms';

const State = ({ status }: { status: Parameters<typeof VerificationBadge>[0]['status'] }) =>
  status === 'NOT_SUBMITTED' ? <Badge>Self-reported</Badge> : <VerificationBadge status={status} />;

export async function CareerSection({ athleteRef }: Managed) {
  const [athlete, reference] = await Promise.all([loadManaged(athleteRef), getReference()]);
  const shared = { athleteRef, sports: athlete.sports.map((entry) => entry.sport) };
  const several = athlete.sports.length > 1;
  return (
    <div className="space-y-6">
      <PageTitle
        title="Career and teams"
        action={<CareerDialog {...shared} countries={reference.countries} />}
      >
        Where you have played, newest first.
      </PageTitle>
      {athlete.career.length ? (
        <ul className="space-y-3">
          {athlete.career.map((entry) => (
            <li key={entry.id}>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg">{entry.teamName}</h2>
                    <p className="text-muted">
                      {[
                        several && SPORT_LABELS[entry.sport],
                        TEAM_TYPE_LABELS[entry.teamType],
                        entry.role,
                        formatRange(entry.startDate, entry.endDate),
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  </div>
                  <State status={entry.verification} />
                </div>
                <div className="mt-3 flex gap-2">
                  <CareerDialog {...shared} countries={reference.countries} entry={entry} />
                  <DeleteRecord path={`/athletes/${athleteRef}/team-history/${entry.id}`} what="team" />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No teams yet">Add your current team first. Community and school teams count too.</Empty>
      )}
      <section>
        <CardTitle action={<AchievementDialog {...shared} />}>Achievements</CardTitle>
        {athlete.achievements.length ? (
          <ul className="space-y-3">
            {athlete.achievements.map((entry) => (
              <li key={entry.id}>
                <Card>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg">
                        {entry.title}, {entry.year}
                      </h3>
                      <p className="text-muted">
                        {[entry.issuer, entry.description].filter(Boolean).join('. ')}
                      </p>
                    </div>
                    <State status={entry.verification} />
                  </div>
                  <div className="mt-3 flex gap-2">
                    <AchievementDialog {...shared} entry={entry} />
                    <DeleteRecord
                      path={`/athletes/${athleteRef}/achievements/${entry.id}`}
                      what="achievement"
                    />
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="No achievements yet">Awards, call-ups and team honours go here.</Empty>
        )}
      </section>
    </div>
  );
}

export async function StatisticsSection({ athleteRef }: Managed) {
  const [athlete, reference] = await Promise.all([loadManaged(athleteRef), getReference()]);
  const shared = { athleteRef, sports: athlete.sports.map((entry) => entry.sport), reference };
  return (
    <div className="space-y-6">
      <PageTitle title="Statistics" action={<StatisticsDialog {...shared} />}>
        Keep each competition separate, so scouts can tell a league season from a school cup.
      </PageTitle>
      {athlete.statistics.length ? (
        <ul className="space-y-3">
          {athlete.statistics.map((entry) => (
            <li key={entry.id}>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg">
                      {entry.competition}, {entry.season}
                    </h2>
                    <p className="text-muted">
                      {SPORT_LABELS[entry.sport]}, {entry.teamName}. Source:{' '}
                      {STAT_SOURCE_LABELS[entry.sourceType].toLowerCase()}
                    </p>
                  </div>
                  <State status={entry.verification} />
                </div>
                <dl className="mt-4 flex flex-wrap gap-x-7 gap-y-3">
                  {entry.values.map((value) => (
                    <div key={value.key}>
                      <dt className="text-sm text-muted">{value.name}</dt>
                      <dd className="text-xl font-bold tabular-nums">
                        {formatStat(value.value, value.valueType)}
                      </dd>
                    </div>
                  ))}
                </dl>
                {entry.context && <p className="mt-3">{entry.context}</p>}
                <div className="mt-3 flex gap-2">
                  <StatisticsDialog {...shared} entry={entry} />
                  <DeleteRecord
                    path={`/athletes/${athleteRef}/statistics/${entry.id}`}
                    what="season record"
                  />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No statistics yet">
          Start with appearances from your last season. You do not need every figure.
        </Empty>
      )}
    </div>
  );
}
