import type { Metadata } from 'next';
import { Alert } from '@/components/ui/basics';
import { ButtonLink } from '@/components/ui/button';
import { ResetForm } from '@/features/account/auth-forms';
import { Narrow } from '@/features/account/narrow';
import type { SearchParams } from '@/lib/format';

export const metadata: Metadata = { title: 'Choose a new password', referrer: 'no-referrer' };

export default async function ResetPassword({ searchParams }: { searchParams: SearchParams }) {
  const { token } = await searchParams;
  return (
    <Narrow title="Choose a new password">
      {typeof token === 'string' ? (
        <ResetForm token={token} />
      ) : (
        <Alert
          tone="wait"
          title="This link is not complete"
          action={<ButtonLink href="/forgot-password">Get a new link</ButtonLink>}
        >
          Open the link from your email again, or ask for a new one.
        </Alert>
      )}
    </Narrow>
  );
}
