import type { Metadata } from 'next';
import { type GuardianPage, managedBy } from '@/features/manage/athlete-sections';
import { Preview } from '@/features/manage/preview';

export const metadata: Metadata = { title: 'Profile preview' };

export default async function GuardianPreview({ params, searchParams }: GuardianPage) {
  return <Preview {...managedBy((await params).publicId)} wanted={(await searchParams).sport} />;
}
