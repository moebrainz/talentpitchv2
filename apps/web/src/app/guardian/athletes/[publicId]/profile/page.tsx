import type { Metadata } from 'next';
import { type GuardianPage, managedBy } from '@/features/manage/athlete-sections';
import { ProfileSection } from '@/features/manage/profile';

export const metadata: Metadata = { title: 'Profile' };

export default async function GuardianProfile({ params }: GuardianPage) {
  return <ProfileSection {...managedBy((await params).publicId)} />;
}
