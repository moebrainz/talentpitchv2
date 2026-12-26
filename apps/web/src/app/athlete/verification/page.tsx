import type { Metadata } from 'next';
import { own } from '@/features/manage/athlete-sections';
import { VerificationSection } from '@/features/manage/verification';

export const metadata: Metadata = { title: 'Verification' };

export default function AthleteVerification() {
  return <VerificationSection {...own} />;
}
