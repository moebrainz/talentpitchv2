import type { Metadata } from 'next';
import { Alert } from '@/components/ui/basics';
import { ButtonLink } from '@/components/ui/button';
import { VerifyEmail } from '@/features/account/auth-forms';
import { Narrow } from '@/features/account/narrow';
import type { SearchParams } from '@/lib/format';

export const metadata: Metadata = { title: 'Confirm your email', referrer: 'no-referrer' };

export default async function VerifyEmailPage({ searchParams }: { searchParams: SearchParams }) {
  const { token } = await searchParams;
  return (
    <Narrow title="Confirm your email">
      {typeof token === 'string' ? (
        <VerifyEmail token={token} />
      ) : (
        <Alert
          tone="wait"
          title="This link is not complete"
          action={<ButtonLink href="/sign-in">Get a new link</ButtonLink>}
        >
          Open the link from your email again, or ask for a new one.
        </Alert>
      )}
    </Narrow>
  );
}
