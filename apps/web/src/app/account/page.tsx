import type { Metadata } from 'next';
import Link from 'next/link';
import { Alert, Card, CardTitle, PageTitle } from '@/components/ui/basics';
import { ActionButton } from '@/components/ui/dialog';
import { DeleteAccount, NameForm, PasswordForm } from '@/features/account/account-forms';
import { ReportForm } from '@/features/account/report-form';
import { requireMe } from '@/lib/api-server';

export const metadata: Metadata = { title: 'Account' };

export default async function Account() {
  const me = await requireMe();
  const limited = me.status !== 'ACTIVE';
  return (
    <div className="wrap max-w-3xl space-y-6 py-10">
      <PageTitle title="Account">{me.email}</PageTitle>
      {limited && (
        <>
          <Alert
            tone="bad"
            title={me.status === 'SUSPENDED' ? 'Your account is suspended' : 'Your account is restricted'}
          >
            {me.statusReason} Your profile is hidden while this lasts.
          </Alert>
          <Card>
            <CardTitle>Appeal this decision</CardTitle>
            <ReportForm
              fixed={{ subjectType: 'ACCOUNT', category: 'APPEAL' }}
              signedIn
              submitLabel="Send appeal"
            />
          </Card>
        </>
      )}
      {me.deletionRequestedAt && (
        <Alert
          tone="wait"
          title="Your account is due to be deleted"
          action={
            <ActionButton
              path="/users/me/cancel-deletion"
              success="Your account will be kept"
              variant="secondary"
            >
              Keep my account
            </ActionButton>
          }
        >
          Everything is hidden. If you keep your account, you will need to publish your profile again.
        </Alert>
      )}
      <Card>
        <CardTitle>Your name</CardTitle>
        <NameForm name={me.name} />
      </Card>
      <Card>
        <CardTitle>Password</CardTitle>
        <PasswordForm />
      </Card>
      <Card>
        <CardTitle>Your information</CardTitle>
        <p className="text-muted">
          You can edit most things yourself. If something about you is wrong and you cannot change it, such as
          your date of birth,{' '}
          <Link
            href="/report?type=ACCOUNT&category=CORRECTION_REQUEST"
            className="font-semibold text-pitch-700 underline underline-offset-4"
          >
            ask us to correct it
          </Link>
          .
        </p>
      </Card>
      {!me.deletionRequestedAt && (
        <Card>
          <CardTitle>Delete your account</CardTitle>
          <p className="mb-4 text-muted">
            Your profile, photos, documents and requests are hidden straight away and erased after a short
            waiting period.
          </p>
          <DeleteAccount />
        </Card>
      )}
    </div>
  );
}
