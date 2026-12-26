import type { Metadata } from 'next';
import { own } from '@/features/manage/athlete-sections';
import { Preview } from '@/features/manage/preview';
import type { SearchParams } from '@/lib/format';

export const metadata: Metadata = { title: 'Profile preview' };

export default async function AthletePreview({ searchParams }: { searchParams: SearchParams }) {
  return <Preview {...own} wanted={(await searchParams).sport} />;
}
