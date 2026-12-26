import type { Metadata } from 'next';
import { own } from '@/features/manage/athlete-sections';
import { MediaSection } from '@/features/manage/media';

export const metadata: Metadata = { title: 'Videos and photos' };

export default function AthleteMedia() {
  return <MediaSection {...own} />;
}
