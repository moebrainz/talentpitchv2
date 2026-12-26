import type { GuardianInviteDto } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import { Alert } from '@/components/ui/basics';
import { ButtonLink } from '@/components/ui/button';
import { Narrow } from '@/features/account/narrow';
import { ConsentForm } from '@/features/guardian/guardian-forms';
import { SignOut } from '@/features/site/nav';
import { getMe, loadOrNull } from '@/lib/api-server';
import type { SearchParams } from '@/lib/format';

export const metadata: Metadata = { title: 'Guardian invitation', referrer: 'no-referrer' };

export default async function Invitation({ searchParams }: { searchParams: SearchParams }) {
  const { token } = await searchParams;
  const value = typeof token === 'string' ? token : '';
  const me = await getMe();
  if (!me) {
    const next = encodeURIComponent(`/guardian/invitation?token=${value}`);
    return (
      <Narrow
        title="A player has named you as their guardian"
        intro="They are under age, so their sports profile stays hidden until you agree."
      >
        <p>Sign in to read the request. Use the email address the invitation was sent to.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <ButtonLink href={`/sign-up?role=GUARDIAN&next=${next}`}>Create an account</ButtonLink>
          <ButtonLink href={`/sign-in?next=${next}`} variant="secondary">
            I already have one
          </ButtonLink>
        </div>
      </Narrow>
    );
  }
  const invite = value
    ? await loadOrNull<GuardianInviteDto>(`/guardians/invitations?token=${encodeURIComponent(value)}`)
    : null;
  if (!invite || invite.status !== 'PENDING') {
    return (
      <Narrow title="This invitation is no longer open">
        <p>
          It may have expired, been answered already or been replaced by a newer one. Ask the player to send
          you a new invitation.
        </p>
        <ButtonLink href="/dashboard" className="mt-5">
          Go to your dashboard
        </ButtonLink>
      </Narrow>
    );
  }
  if (!invite.emailMatches) {
    return (
      <Narrow title="Use the invited email address">
        <Alert tone="wait" title={`You are signed in as ${me.email}`}>
          This invitation was sent to a different address. Sign out, then open the link again and sign in with
          the address that received it.
        </Alert>
        <div className="mt-4">
          <SignOut />
        </div>
      </Narrow>
    );
  }
  return (
    <Narrow
      title={`${invite.athleteName} needs your consent`}
      intro="They want to create a sports profile that verified scouts can find."
    >
      <ul className="mb-6 list-disc space-y-1.5 pl-5">
        <li>
          The profile shows a display name, age group, state, position, teams, statistics, photos and videos.
        </li>
        <li>Their exact birth date, city, school name and contact details are never shown.</li>
        <li>You can edit or hide the profile, or withdraw your consent, at any time.</li>
        <li>A profile is not a promise of a trial, scholarship or contract.</li>
      </ul>
      <ConsentForm token={value} athleteName={invite.athleteName} />
    </Narrow>
  );
}
