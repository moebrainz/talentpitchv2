import type { Metadata } from 'next';
import { type GuardianPage, managedBy } from '@/features/manage/athlete-sections';
import { MediaSection } from '@/features/manage/media';

export const metadata: Metadata = { title: 'Videos and photos' };

export default async function GuardianMedia({ params }: GuardianPage) {
  return <MediaSection {...managedBy((await params).publicId)} />;
}
