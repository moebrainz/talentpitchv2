import { type AthleteCardDto, type Paged, SPORTS, type SportId } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import { Alert, Empty, PageTitle } from '@/components/ui/basics';
import { ButtonLink } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { AthleteCard, CardGrid } from '@/features/athletes/athlete-card';
import { DiscoveryFilters } from '@/features/athletes/filters';
import { SportSwitch } from '@/features/site/sport-switch';
import { getMe, getReference, load } from '@/lib/api-server';
import { plural, type SearchParams, toQuery } from '@/lib/format';

export const metadata: Metadata = { title: 'Discover talent' };

export default async function Discover({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const sport: SportId = SPORTS.find((entry) => entry === params.sport) ?? 'football';
  const [reference, me, result] = await Promise.all([
    getReference(),
    getMe(),
    load<Paged<AthleteCardDto>>(`/athletes${toQuery({ ...params, sport })}`),
  ]);
  return (
    <div className="wrap py-10">
      <PageTitle
        title="Discover talent"
        action={<SportSwitch current={sport} href={(entry) => `/discover?sport=${entry}`} />}
      >
        These are the profiles athletes have chosen to make public.
      </PageTitle>
      {me?.scoutAccess && (
        <div className="mb-5">
          <Alert
            title="You have full scout search"
            action={
              <ButtonLink size="sm" href={`/scout/discover?sport=${sport}`}>
                Open scout search
              </ButtonLink>
            }
          >
            It includes profiles open to verified scouts only, and more filters.
          </Alert>
        </div>
      )}
      <DiscoveryFilters
        key={toQuery(params)}
        path="/discover"
        sport={reference.sports.find((entry) => entry.id === sport)!}
        countries={reference.countries}
        params={params}
      />
      <p className="my-5 text-muted" role="status">
        {plural(result.total, 'player')} found
      </p>
      {result.items.length ? (
        <CardGrid>
          {result.items.map((athlete) => (
            <li key={athlete.publicId}>
              <AthleteCard athlete={athlete} from="search" />
            </li>
          ))}
        </CardGrid>
      ) : (
        <Empty
          title="No players match"
          action={
            <ButtonLink variant="secondary" href={`/discover?sport=${sport}`}>
              Clear all filters
            </ButtonLink>
          }
        >
          Try fewer filters. Many athletes, and most under-18s, are visible to verified scouts only.
        </Empty>
      )}
      <Pagination {...result} path="/discover" params={{ ...params, sport }} />
    </div>
  );
}
