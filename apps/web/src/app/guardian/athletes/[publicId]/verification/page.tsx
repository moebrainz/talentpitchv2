import type { Metadata } from 'next';
import { type GuardianPage, managedBy } from '@/features/manage/athlete-sections';
import { VerificationSection } from '@/features/manage/verification';

export const metadata: Metadata = { title: 'Verification' };

export default async function GuardianVerification({ params }: GuardianPage) {
  return <VerificationSection {...managedBy((await params).publicId)} />;
}
