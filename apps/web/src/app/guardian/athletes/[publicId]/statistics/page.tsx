import type { Metadata } from 'next';
import { type GuardianPage, managedBy } from '@/features/manage/athlete-sections';
import { StatisticsSection } from '@/features/manage/records';

export const metadata: Metadata = { title: 'Statistics' };

export default async function GuardianStatistics({ params }: GuardianPage) {
  return <StatisticsSection {...managedBy((await params).publicId)} />;
}
