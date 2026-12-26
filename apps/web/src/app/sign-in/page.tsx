import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SignInForm } from '@/features/account/auth-forms';
import { Narrow } from '@/features/account/narrow';
import { getMe } from '@/lib/api-server';
import type { SearchParams } from '@/lib/format';

export const metadata: Metadata = { title: 'Sign in' };

/** Only paths on this site, so a crafted link cannot send people elsewhere after signing in. */
const safePath = (value: unknown) =>
  typeof value === 'string' && /^\/(?![/\\])/.test(value) ? value : '/dashboard';

export default async function SignIn({ searchParams }: { searchParams: SearchParams }) {
  const next = safePath((await searchParams).next);
  if (await getMe()) redirect(next);
  return (
    <Narrow title="Sign in">
      <SignInForm next={next} />
    </Narrow>
  );
}
