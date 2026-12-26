import type { ScoutDto, ScoutOverviewDto } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import { Alert, PageTitle, Stat } from '@/components/ui/basics';
import { ButtonLink } from '@/components/ui/button';
import { accessMessage } from '@/features/scout/access';
import { load, requireMe } from '@/lib/api-server';
import { formatDate } from '@/lib/format';

export const metadata: Metadata = { title: 'Scouting' };

export default async function ScoutHome() {
  const [me, scout] = await Promise.all([requireMe('SCOUT'), load<ScoutDto>('/scouts/profile')]);
  if (!me.scoutAccess) {
    const message = accessMessage(scout);
    return (
      <>
        <PageTitle title={`Welcome, ${scout.fullName}`}>{scout.organisation.name}</PageTitle>
        <Alert
          tone="wait"
          title={message.title}
          action={<ButtonLink href="/scout/organisation">Open verification</ButtonLink>}
        >
          {message.text}
        </Alert>
        <p className="mt-6 text-muted">
          While you wait, you can browse the profiles athletes have made public.
        </p>
        <ButtonLink variant="secondary" className="mt-3" href="/discover">
          Browse public profiles
        </ButtonLink>
      </>
    );
  }
  const overview = await load<ScoutOverviewDto>('/scouts/overview');
  return (
    <>
      <PageTitle
        title={`Welcome, ${scout.fullName}`}
        action={<ButtonLink href="/scout/discover">Find players</ButtonLink>}
      >
        {scout.jobTitle}, {scout.organisation.name}.{' '}
        {scout.verifiedUntil && `Verified until ${formatDate(scout.verifiedUntil)}.`}
      </PageTitle>
      <dl className="grid gap-4 xs:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Players on your shortlists"
          value={overview.shortlistedAthletes}
          hint={`In ${overview.shortlists} shortlists`}
          href="/scout/shortlists"
        />
        <Stat label="Requests waiting" value={overview.requests.PENDING ?? 0} href="/scout/requests" />
        <Stat label="Requests accepted" value={overview.requests.ACCEPTED ?? 0} href="/scout/requests" />
        <Stat label="Evaluation notes" value={overview.notes} href="/scout/notes" />
      </dl>
    </>
  );
}
