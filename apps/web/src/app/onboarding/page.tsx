import type { ManagedAthleteDto, ScoutDto } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { Narrow } from '@/features/account/narrow';
import { InviteGuardianForm } from '@/features/guardian/guardian-forms';
import { SportForm } from '@/features/manage/profile-forms';
import { AthleteBasicsForm } from '@/features/onboarding/athlete-basics';
import { ScoutProfileForm, ScoutVerificationForm } from '@/features/scout/scout-profile-form';
import { getReference, loadOrNull, requireMe } from '@/lib/api-server';

export const metadata: Metadata = { title: 'Set up your account' };

function Step({
  steps,
  current,
  title,
  intro,
  later,
  children,
}: {
  steps: string[];
  current: number;
  title: string;
  intro: string;
  later?: string;
  children: ReactNode;
}) {
  return (
    <Narrow title={title} intro={intro}>
      <ol aria-label="Steps" className="mb-7 flex gap-2">
        {steps.map((step, index) => (
          <li
            key={step}
            aria-current={index === current ? 'step' : undefined}
            className={`flex-1 border-t-4 pt-2 text-sm ${index <= current ? 'border-pitch-700 font-semibold' : 'border-line text-muted'}`}
          >
            {step}
            {index < current && <span className="sr-only"> (done)</span>}
          </li>
        ))}
      </ol>
      {children}
      {later && (
        <p className="mt-6 border-t border-line pt-5 text-muted">
          Your answers so far are saved.{' '}
          <Link href={later} className="font-semibold text-pitch-700 underline underline-offset-4">
            Do this later
          </Link>
        </p>
      )}
    </Narrow>
  );
}

/** Each step is saved as it is finished, and this page always opens at the first one that is missing. */
export default async function Onboarding() {
  const me = await requireMe();
  if (me.status !== 'ACTIVE' || me.deletionRequestedAt) redirect('/account');
  const reference = await getReference();

  if (me.roles.includes('ATHLETE')) {
    const athlete = await loadOrNull<ManagedAthleteDto>('/athletes/me/manage');
    const steps = ['About you', 'How you play', ...(athlete?.isMinor ? ['Your guardian'] : [])];
    if (!athlete) {
      return (
        <Step
          steps={steps}
          current={0}
          title="Create your profile"
          intro="Nobody sees your profile until you submit it and we have checked it."
        >
          <AthleteBasicsForm reference={reference} />
        </Step>
      );
    }
    const sport = athlete.sports.find((entry) => entry.isPrimary) ?? athlete.sports[0]!;
    if (!sport.primaryPosition) {
      return (
        <Step
          steps={steps}
          current={1}
          title="How do you play?"
          intro="Scouts search by position first."
          later="/athlete"
        >
          <SportForm
            sport={sport.sport}
            reference={reference.sports.find((entry) => entry.id === sport.sport)!}
            profile={sport}
            athleteRef="me"
            submitLabel="Save and continue"
          />
        </Step>
      );
    }
    if (athlete.isMinor && !athlete.guardian) {
      return (
        <Step
          steps={steps}
          current={2}
          title="Who is your parent or guardian?"
          intro="You are under age, so they need to agree before anyone can see your profile."
          later="/athlete"
        >
          <InviteGuardianForm guardian={null} />
        </Step>
      );
    }
    redirect('/athlete');
  }

  if (me.roles.includes('SCOUT')) {
    const scout = await loadOrNull<ScoutDto>('/scouts/profile');
    const steps = ['Your details', 'Verification'];
    if (!scout) {
      return (
        <Step
          steps={steps}
          current={0}
          title="Tell us about your scouting"
          intro="Players and guardians see these details when you ask to make contact."
        >
          <ScoutProfileForm
            scout={null}
            name={me.name}
            countries={reference.countries}
            submitLabel="Save and continue"
          />
        </Step>
      );
    }
    if (scout.identityStatus === 'NOT_SUBMITTED' && !scout.cases.length) {
      return (
        <Step
          steps={steps}
          current={1}
          title="Show us who you are"
          intro="We check every scout by hand. It protects players, and it helps them trust your requests."
          later="/scout"
        >
          <ScoutVerificationForm />
        </Step>
      );
    }
    redirect('/scout');
  }
  redirect('/dashboard');
}
