import type { Metadata } from 'next';
import { own } from '@/features/manage/athlete-sections';
import { ProfileSection } from '@/features/manage/profile';

export const metadata: Metadata = { title: 'Profile' };

export default function AthleteProfile() {
  return <ProfileSection {...own} />;
}
