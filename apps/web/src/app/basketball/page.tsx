import type { Metadata } from 'next';
import { SportPage } from '@/features/site/sport-page';

export const metadata: Metadata = {
  title: 'Basketball players',
  description: 'Browse basketball players by position and see recently updated profiles.',
};
export default function Basketball() {
  return <SportPage sport="basketball" />;
}
