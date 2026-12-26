import type { Metadata } from 'next';
import { own } from '@/features/manage/athlete-sections';
import { CareerSection } from '@/features/manage/records';

export const metadata: Metadata = { title: 'Career and teams' };

export default function AthleteCareer() {
  return <CareerSection {...own} />;
}
