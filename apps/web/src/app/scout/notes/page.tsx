import type { EvaluationNoteDto, Paged } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import { Empty, PageTitle } from '@/components/ui/basics';
import { Pagination } from '@/components/ui/pagination';
import { requireScoutAccess } from '@/features/scout/access';
import { NoteList } from '@/features/scout/notes';
import { load } from '@/lib/api-server';
import { type SearchParams, toQuery } from '@/lib/format';

export const metadata: Metadata = { title: 'Evaluation notes' };

export default async function Notes({ searchParams }: { searchParams: SearchParams }) {
  await requireScoutAccess();
  const { page } = await searchParams;
  const notes = await load<Paged<EvaluationNoteDto>>(`/evaluation-notes${toQuery({ page })}`);
  return (
    <>
      <PageTitle title="Evaluation notes">
        Your notes, and any your verified colleagues have shared. Players never see them here.
      </PageTitle>
      {notes.items.length ? (
        <NoteList notes={notes.items} showAthlete />
      ) : (
        <Empty title="No notes yet">Open a player’s profile to write your first note.</Empty>
      )}
      <Pagination {...notes} path="/scout/notes" params={{}} />
    </>
  );
}
