import type { EvaluationNoteDto } from '@unboxtalent/shared';
import Link from 'next/link';
import { Badge } from '@/components/ui/basics';
import { formatDate } from '@/lib/format';
import { EditNote } from './scout-forms';

export function NoteList({ notes, showAthlete }: { notes: EvaluationNoteDto[]; showAthlete?: boolean }) {
  if (!notes.length) return null;
  return (
    <ul className="space-y-4">
      {notes.map((note) => (
        <li
          key={note.id}
          className={
            showAthlete ? 'rounded-card border border-line bg-white p-5' : 'border-b border-line pb-4'
          }
        >
          {showAthlete && (
            <h2 className="mb-1 text-lg">
              {note.athlete ? (
                <Link href={`/athletes/${note.athlete.publicId}`} className="hover:underline">
                  {note.athlete.displayName}
                </Link>
              ) : (
                'Profile no longer available'
              )}
            </h2>
          )}
          <p className="max-w-prose wrap-break-word whitespace-pre-line">{note.body}</p>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            {note.mine ? 'You' : note.authorName}, {formatDate(note.updatedAt)}
            <Badge>{note.sharedWithOrganisation ? 'Shared with your organisation' : 'Private to you'}</Badge>
          </p>
          {note.mine && <EditNote note={note} />}
        </li>
      ))}
    </ul>
  );
}
