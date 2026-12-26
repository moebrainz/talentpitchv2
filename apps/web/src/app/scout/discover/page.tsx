import { type AthleteCardDto, type Paged, SPORTS } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import { Empty, PageTitle } from '@/components/ui/basics';
import { ButtonLink } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { AthleteCard, CardGrid } from '@/features/athletes/athlete-card';
import { DiscoveryFilters } from '@/features/athletes/filters';
import { requireScoutAccess } from '@/features/scout/access';
import { CompareBar, CompareToggle } from '@/features/scout/compare-store';
import { SaveToShortlist } from '@/features/scout/scout-forms';
import { SportSwitch } from '@/features/site/sport-switch';
import { getReference, load } from '@/lib/api-server';
import { plural, type SearchParams, toQuery } from '@/lib/format';

export const metadata: Metadata = { title: 'Scout search' };

export default async function ScoutDiscover({ searchParams }: { searchParams: SearchParams }) {
  await requireScoutAccess();
  const params = await searchParams;
  const sport = SPORTS.find((entry) => entry === params.sport) ?? 'football';
  const [reference, result] = await Promise.all([
    getReference(),
    load<Paged<AthleteCardDto>>(`/scouts/discover${toQuery({ ...params, sport })}`),
  ]);
  return (
    <>
      <PageTitle
        title="Discover"
        action={<SportSwitch current={sport} href={(entry) => `/scout/discover?sport=${entry}`} />}
      >
        Includes profiles that are open to verified scouts only.
      </PageTitle>
      <DiscoveryFilters
        key={toQuery(params)}
        scout
        path="/scout/discover"
        sport={reference.sports.find((entry) => entry.id === sport)!}
        countries={reference.countries}
        params={params}
      />
      <p className="my-5 text-muted" role="status">
        {plural(result.total, 'player')} found
      </p>
      {result.items.length ? (
        <CardGrid beside>
          {result.items.map((athlete) => (
            <li key={athlete.publicId}>
              <AthleteCard athlete={athlete} from="search">
                <SaveToShortlist publicId={athlete.publicId} name={athlete.displayName} />
                <CompareToggle sport={sport} publicId={athlete.publicId} name={athlete.displayName} />
              </AthleteCard>
            </li>
          ))}
        </CardGrid>
      ) : (
        <Empty
          title="No players match"
          action={
            <ButtonLink variant="secondary" href={`/scout/discover?sport=${sport}`}>
              Clear all filters
            </ButtonLink>
          }
        >
          Try fewer filters. Players who left a detail empty do not match a filter on it.
        </Empty>
      )}
      <Pagination {...result} path="/scout/discover" params={params} />
      <CompareBar sport={sport} />
    </>
  );
}
