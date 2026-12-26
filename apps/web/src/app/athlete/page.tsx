import type { Metadata } from 'next';
import { own, toDays } from '@/features/manage/athlete-sections';
import { Overview } from '@/features/manage/overview';
import type { SearchParams } from '@/lib/format';

export const metadata: Metadata = { title: 'Your dashboard' };

export default async function AthleteHome({ searchParams }: { searchParams: SearchParams }) {
  return <Overview {...own} days={toDays((await searchParams).days)} />;
}
