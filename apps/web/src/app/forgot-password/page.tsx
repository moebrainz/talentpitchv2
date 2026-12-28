import type { Metadata } from 'next';
import { ForgotForm } from '@/features/account/auth-forms';
import { Narrow } from '@/features/account/narrow';
import { testMode } from '@/lib/site';

export const metadata: Metadata = { title: 'Reset your password' };
export default function ForgotPassword() {
  return (
    <Narrow title="Reset your password">
      <ForgotForm testMode={testMode} />
    </Narrow>
  );
}
