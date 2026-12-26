import type { ScoutDto } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import { Alert, Card, CardTitle, Facts, PageTitle, VerificationBadge } from '@/components/ui/basics';
import { CaseList } from '@/features/manage/verification';
import { accessMessage } from '@/features/scout/access';
import { ScoutProfileForm, ScoutVerificationForm } from '@/features/scout/scout-profile-form';
import { getReference, load } from '@/lib/api-server';
import { formatDate } from '@/lib/format';

export const metadata: Metadata = { title: 'Organisation and verification' };

export default async function Organisation() {
  const [scout, reference] = await Promise.all([load<ScoutDto>('/scouts/profile'), getReference()]);
  const waiting = [scout.identityStatus, scout.organisation.verification].some(
    (status) => status === 'PENDING' || status === 'IN_REVIEW',
  );
  const message = accessMessage(scout);
  return (
    <div className="space-y-6">
      <PageTitle title="Organisation and verification">Scout ID {scout.publicId}</PageTitle>
      {scout.access ? (
        <Alert tone="good" title="You are verified">
          {scout.verifiedUntil &&
            `Until ${formatDate(scout.verifiedUntil)}. We will remind you before it runs out.`}
        </Alert>
      ) : (
        <Alert tone="wait" title={message.title}>
          {message.text}
        </Alert>
      )}
      <Card>
        <CardTitle>Checks</CardTitle>
        <Facts
          items={[
            { label: 'Your identity', value: <VerificationBadge status={scout.identityStatus} /> },
            {
              label: scout.organisation.name,
              value: <VerificationBadge status={scout.organisation.verification} />,
            },
          ]}
        />
        {!scout.access && !waiting && (
          <div className="mt-6 border-t border-line pt-6">
            <ScoutVerificationForm />
          </div>
        )}
      </Card>
      {scout.cases.length > 0 && (
        <Card>
          <CardTitle>What you have submitted</CardTitle>
          <CaseList cases={scout.cases} />
        </Card>
      )}
      <Card>
        <CardTitle>Your details</CardTitle>
        <p className="mb-5 text-muted">
          Changing your full name or organisation ends your current verification, and we check you again.
        </p>
        <ScoutProfileForm scout={scout} countries={reference.countries} />
      </Card>
    </div>
  );
}
