import type { Metadata } from 'next';
import { own } from '@/features/manage/athlete-sections';
import { StatisticsSection } from '@/features/manage/records';

export const metadata: Metadata = { title: 'Statistics' };

export default function AthleteStatistics() {
  return <StatisticsSection {...own} />;
}
