import type { ShortlistDto } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Alert, Empty, PageTitle } from '@/components/ui/basics';
import { ButtonLink } from '@/components/ui/button';
import { ActionButton } from '@/components/ui/dialog';
import { AthleteCard, CardGrid } from '@/features/athletes/athlete-card';
import { requireScoutAccess } from '@/features/scout/access';
import { CompareBar, CompareToggle } from '@/features/scout/compare-store';
import { DeleteShortlist } from '@/features/scout/scout-forms';
import { load } from '@/lib/api-server';
import { plural } from '@/lib/format';

export const metadata: Metadata = { title: 'Shortlist' };

export default async function Shortlist({ params }: { params: Promise<{ id: string }> }) {
  await requireScoutAccess();
  const list = await load<ShortlistDto>(`/shortlists/${encodeURIComponent((await params).id)}`);
  const sports = [...new Set(list.items.map((item) => item.athlete.sport))];
  return (
    <>
      <p className="mb-4 text-sm">
        <Link href="/scout/shortlists" className="font-semibold text-pitch-700 underline underline-offset-4">
          All shortlists
        </Link>
      </p>
      <PageTitle title={list.name} action={<DeleteShortlist id={list.id} />}>
        {plural(list.items.length, 'player')}
      </PageTitle>
      {list.unavailable > 0 && (
        <div className="mb-5">
          <Alert title={`${plural(list.unavailable, 'saved player')} not shown`}>
            Their profile has been hidden since you saved it. It comes back here if they publish again.
          </Alert>
        </div>
      )}
      {list.items.length ? (
        <CardGrid beside>
          {list.items.map(({ athlete, note }) => (
            <li key={athlete.publicId}>
              <AthleteCard athlete={athlete}>
                {note && <p className="w-full wrap-break-word">{note}</p>}
                <CompareToggle sport={athlete.sport} publicId={athlete.publicId} name={athlete.displayName} />
                <ActionButton
                  method="DELETE"
                  variant="ghost"
                  size="sm"
                  path={`/shortlists/${list.id}/athletes/${athlete.publicId}`}
                  success="Removed from the shortlist"
                  aria-label={`Remove ${athlete.displayName}`}
                >
                  Remove
                </ActionButton>
              </AthleteCard>
            </li>
          ))}
        </CardGrid>
      ) : (
        <Empty
          title="Nobody here yet"
          action={<ButtonLink href="/scout/discover">Find players</ButtonLink>}
        />
      )}
      {sports.map((sport) => (
        <CompareBar key={sport} sport={sport} />
      ))}
    </>
  );
}
