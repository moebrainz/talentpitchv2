import type { Metadata } from 'next';
import { SportPage } from '@/features/site/sport-page';

export const metadata: Metadata = {
  title: 'Football players',
  description: 'Browse football players by position and see recently updated profiles.',
};
export default function Football() {
  return <SportPage sport="football" />;
}
