import type { ShortlistSummaryDto } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Empty, PageTitle } from '@/components/ui/basics';
import { requireScoutAccess } from '@/features/scout/access';
import { NewShortlist } from '@/features/scout/scout-forms';
import { load } from '@/lib/api-server';
import { formatDate, plural } from '@/lib/format';

export const metadata: Metadata = { title: 'Shortlists' };

export default async function Shortlists() {
  await requireScoutAccess();
  const lists = await load<ShortlistSummaryDto[]>('/shortlists');
  return (
    <>
      <PageTitle title="Shortlists" action={<NewShortlist />}>
        Private to you.
      </PageTitle>
      {lists.length ? (
        <ul className="grid gap-4 sm:grid-cols-2">
          {lists.map((list) => (
            <li key={list.id}>
              <Link
                href={`/scout/shortlists/${list.id}`}
                className="block rounded-card border border-line bg-white p-5 hover:border-pitch-700"
              >
                <span className="text-lg font-semibold wrap-break-word">{list.name}</span>
                <span className="block text-muted">
                  {plural(list.count, 'player')}, updated {formatDate(list.updatedAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No shortlists yet">Create one here, or save a player from search.</Empty>
      )}
    </>
  );
}
