import type { Metadata } from 'next';
import { type GuardianPage, managedBy, toDays } from '@/features/manage/athlete-sections';
import { Overview } from '@/features/manage/overview';

export const metadata: Metadata = { title: 'Player overview' };

export default async function GuardianAthlete({ params, searchParams }: GuardianPage) {
  return <Overview {...managedBy((await params).publicId)} days={toDays((await searchParams).days)} />;
}
