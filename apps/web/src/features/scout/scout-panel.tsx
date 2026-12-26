import type { AthleteProfileDto, EvaluationNoteDto, Paged, SportId } from '@unboxtalent/shared';
import Link from 'next/link';
import { Card } from '@/components/ui/basics';
import { ButtonLink } from '@/components/ui/button';
import { getMe, load } from '@/lib/api-server';
import { CompareToggle } from './compare-store';
import { NoteList } from './notes';
import { NoteForm, RequestContact, SaveToShortlist } from './scout-forms';

const link = 'font-semibold text-pitch-700 underline underline-offset-4';

/** What the visitor can do about this player. The API checks every one of these again. */
export async function ScoutPanel({ profile, sport }: { profile: AthleteProfileDto; sport: SportId }) {
  const { viewer, publicId, displayName } = profile;
  const me = await getMe();
  if (viewer.kind === 'OWNER' || viewer.kind === 'GUARDIAN') {
    return (
      <Card>
        <p>{viewer.kind === 'OWNER' ? 'This is your profile.' : 'You look after this profile.'}</p>
        <ButtonLink
          className="mt-3"
          size="sm"
          href={viewer.kind === 'OWNER' ? '/athlete/profile' : `/guardian/athletes/${publicId}/profile`}
        >
          Edit profile
        </ButtonLink>
      </Card>
    );
  }
  if (viewer.kind !== 'SCOUT') {
    const scout = me?.roles.includes('SCOUT');
    if (me && !scout) return null;
    return (
      <Card>
        <h2 className="text-lg">{scout ? 'Get verified to make contact' : 'Are you a scout?'}</h2>
        <p className="mt-1.5 text-muted">
          Only scouts we have checked can save players and ask to make contact.
        </p>
        <ButtonLink
          className="mt-4 w-full"
          href={scout ? '/scout/organisation' : `/sign-in?next=/athletes/${publicId}`}
        >
          {scout ? 'See your verification' : 'Sign in as a scout'}
        </ButtonLink>
        {!me && (
          <p className="mt-3 text-sm">
            New here?{' '}
            <Link href="/sign-up?role=SCOUT" className={link}>
              Create a scout account
            </Link>
          </p>
        )}
      </Card>
    );
  }
  const notes = await load<Paged<EvaluationNoteDto>>(`/evaluation-notes?athlete=${publicId}`);
  return (
    <Card className="space-y-4 p-4 sm:p-5">
      {(viewer.contact === 'AVAILABLE' || viewer.contact === 'AVAILABLE_VIA_GUARDIAN') && (
        <RequestContact
          publicId={publicId}
          name={displayName}
          guardian={viewer.contact === 'AVAILABLE_VIA_GUARDIAN'}
        />
      )}
      {viewer.contact === 'NOT_AVAILABLE' && <p>This player’s guardian is not accepting contact requests.</p>}
      {(viewer.contact === 'OPEN_REQUEST' || viewer.contact === 'CONNECTED') && (
        <p>
          {viewer.contact === 'CONNECTED'
            ? 'Your request was accepted. '
            : 'You have a request waiting for an answer. '}
          <Link href="/scout/requests" className={link}>
            Open requests
          </Link>
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <SaveToShortlist publicId={publicId} name={displayName} />
        <CompareToggle publicId={publicId} name={displayName} sport={sport} />
      </div>
      <details className="border-t border-line pt-3" open={notes.total > 0}>
        <summary className="py-1 font-semibold">Notes ({notes.total})</summary>
        <div className="mt-3 space-y-5">
          <NoteList notes={notes.items} />
          <NoteForm publicId={publicId} />
        </div>
      </details>
    </Card>
  );
}
