import { type AthleteProfileDto, type SavedComparisonDto, SPORTS, SPORT_LABELS } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Alert, Card, CardTitle, Empty, PageTitle } from '@/components/ui/basics';
import { ActionButton } from '@/components/ui/dialog';
import { requireScoutAccess } from '@/features/scout/access';
import { PickedLink } from '@/features/scout/compare-store';
import { CompareTable } from '@/features/scout/compare-table';
import { SaveComparison } from '@/features/scout/scout-forms';
import { SportSwitch } from '@/features/site/sport-switch';
import { load } from '@/lib/api-server';
import { formatDate, plural, type SearchParams, toQuery } from '@/lib/format';

export const metadata: Metadata = { title: 'Compare players' };

export default async function Compare({ searchParams }: { searchParams: SearchParams }) {
  await requireScoutAccess();
  const params = await searchParams;
  const sport = SPORTS.find((entry) => entry === params.sport) ?? 'football';
  const ids = typeof params.ids === 'string' ? [...new Set(params.ids.split(',').filter(Boolean))] : [];
  const [profiles, saved] = await Promise.all([
    ids.length ? load<AthleteProfileDto[]>(`/scouts/compare${toQuery({ sport, ids })}`) : [],
    load<SavedComparisonDto[]>('/comparisons'),
  ]);
  return (
    <div className="space-y-6">
      <PageTitle
        title="Compare players"
        action={
          profiles.length > 1 ? (
            <SaveComparison sport={sport} ids={profiles.map((profile) => profile.publicId)} />
          ) : (
            <SportSwitch current={sport} href={(entry) => `/scout/compare?sport=${entry}`} />
          )
        }
      >
        Up to four {SPORT_LABELS[sport].toLowerCase()} players side by side.
      </PageTitle>
      {ids.length > profiles.length && (
        <Alert title={`${plural(ids.length - profiles.length, 'player')} not shown`}>
          Their profile is hidden, or they do not play {SPORT_LABELS[sport].toLowerCase()}.
        </Alert>
      )}
      {profiles.length ? (
        <>
          <Alert tone="wait" title="Read these figures with care">
            Competitions differ in level, and most figures are self-reported. Each season is shown separately,
            and we do not add them up or rank players.
          </Alert>
          <CompareTable profiles={profiles} sport={sport} />
        </>
      ) : (
        <Empty title="Choose at least two players" action={<PickedLink sport={sport} />}>
          Press Compare on a player’s card or profile, then come back here.
        </Empty>
      )}
      {saved.length > 0 && (
        <Card>
          <CardTitle>Saved comparisons</CardTitle>
          <ul className="divide-y divide-line">
            {saved.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <Link
                  href={`/scout/compare${toQuery({ sport: item.sport, ids: item.athleteIds })}`}
                  className="font-semibold text-pitch-700 underline underline-offset-4"
                >
                  {item.name}
                </Link>
                <span className="text-sm text-muted">
                  {SPORT_LABELS[item.sport]}, {plural(item.athleteIds.length, 'player')},{' '}
                  {formatDate(item.createdAt)}
                </span>
                <ActionButton
                  method="DELETE"
                  variant="ghost"
                  size="sm"
                  path={`/comparisons/${item.id}`}
                  success="Comparison deleted"
                  aria-label={`Delete ${item.name}`}
                >
                  Delete
                </ActionButton>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
