import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SignUpForm } from '@/features/account/auth-forms';
import { Narrow } from '@/features/account/narrow';
import { getMe } from '@/lib/api-server';
import type { SearchParams } from '@/lib/format';
import { testMode } from '@/lib/site';

export const metadata: Metadata = { title: 'Create your account' };

export default async function SignUp({ searchParams }: { searchParams: SearchParams }) {
  if (await getMe()) redirect('/dashboard');
  const { role, next } = await searchParams;
  return (
    <Narrow title="Create your account" intro="It is free. You choose what other people see.">
      <SignUpForm
        role={typeof role === 'string' ? role : undefined}
        testMode={testMode}
        next={typeof next === 'string' ? next : undefined}
      />
    </Narrow>
  );
}
