import type { Metadata } from 'next';
import { type GuardianPage, managedBy } from '@/features/manage/athlete-sections';
import { CareerSection } from '@/features/manage/records';

export const metadata: Metadata = { title: 'Career and teams' };

export default async function GuardianCareer({ params }: GuardianPage) {
  return <CareerSection {...managedBy((await params).publicId)} />;
}
