import { type AthleteCardDto, type Paged, SPORT_LABELS, type SportId } from '@unboxtalent/shared';
import { Empty } from '@/components/ui/basics';
import { ButtonLink } from '@/components/ui/button';
import { AthleteCard, CardGrid } from '@/features/athletes/athlete-card';
import { PositionPicker } from '@/features/athletes/position-map';
import { api, getReference } from '@/lib/api-server';
import { cn } from '@/lib/format';

const COPY: Record<SportId, { title: string; text: string }> = {
  football: {
    title: 'Football players, position by position',
    text: 'Goalkeepers to strikers, with preferred foot, teams, season records and highlight videos.',
  },
  basketball: {
    title: 'Basketball players, from the point to the paint',
    text: 'Guards, forwards and centres, with height, wingspan, shooting figures and highlight videos.',
  },
};

export async function SportPage({ sport }: { sport: SportId }) {
  const [reference, latest] = await Promise.all([
    getReference(),
    api<Paged<AthleteCardDto>>(`/athletes?sport=${sport}&pageSize=6`),
  ]);
  const { positions } = reference.sports.find((entry) => entry.id === sport)!;
  return (
    <>
      <section className={cn('on-dark text-white', sport === 'football' ? 'bg-pitch-700' : 'bg-court-700')}>
        <div className="wrap grid items-center gap-8 py-10 lg:grid-cols-[1fr_25rem]">
          <div>
            <h1 className="max-w-xl text-4xl sm:text-5xl">{COPY[sport].title}</h1>
            <p className="mt-4 max-w-lg text-lg text-white/90">{COPY[sport].text}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink href={`/discover?sport=${sport}`} variant="onDark">
                Search {sport} players
              </ButtonLink>
              <ButtonLink href={`/sign-up?sport=${sport}`} variant="outlineOnDark">
                Create your profile
              </ButtonLink>
            </div>
          </div>
          <PositionPicker
            sport={sport}
            positions={positions}
            className="mx-auto aspect-[10/12] w-full max-w-[25rem]"
          />
        </div>
      </section>
      <section className="wrap py-14">
        <h2 className="mb-6 text-3xl">Recently updated</h2>
        {latest.items.length ? (
          <CardGrid>
            {latest.items.map((athlete) => (
              <li key={athlete.publicId}>
                <AthleteCard athlete={athlete} />
              </li>
            ))}
          </CardGrid>
        ) : (
          <Empty
            title={`No public ${SPORT_LABELS[sport].toLowerCase()} profiles yet`}
            action={<ButtonLink href={`/sign-up?sport=${sport}`}>Be the first</ButtonLink>}
          >
            Many athletes keep their profile open to verified scouts only.
          </Empty>
        )}
      </section>
    </>
  );
}
