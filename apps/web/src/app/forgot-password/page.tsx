import type { Metadata } from 'next';
import { ForgotForm } from '@/features/account/auth-forms';
import { Narrow } from '@/features/account/narrow';

export const metadata: Metadata = { title: 'Reset your password' };
export default function ForgotPassword() {
  return (
    <Narrow title="Reset your password">
      <ForgotForm />
    </Narrow>
  );
}
