import type { ManagedAthleteDto } from '@unboxtalent/shared';
import { load } from '@/lib/api-server';
import type { SearchParams } from '@/lib/format';

/** "me" for a player. For a guardian, the public id of a player they hold consent for. */
export interface Managed {
  athleteRef: string;
  /** Where this set of screens lives: /athlete or /guardian/athletes/<id>. */
  base: string;
}
export const loadManaged = (ref: string) =>
  load<ManagedAthleteDto>(`/athletes/${encodeURIComponent(ref)}/manage`);
export const own: Managed = { athleteRef: 'me', base: '/athlete' };

export const athleteLinks = (base: string) => [
  { href: base, label: 'Overview' },
  { href: `${base}/profile`, label: 'Profile' },
  { href: `${base}/career`, label: 'Career and teams' },
  { href: `${base}/statistics`, label: 'Statistics' },
  { href: `${base}/media`, label: 'Videos and photos' },
  { href: `${base}/verification`, label: 'Verification' },
];

/** Page props and links for a guardian working on a player's profile. */
export type GuardianPage = { params: Promise<{ publicId: string }>; searchParams: SearchParams };
export const managedBy = (publicId: string): Managed => ({
  athleteRef: publicId,
  base: `/guardian/athletes/${publicId}`,
});
export const toDays = (value: unknown) => (value === '7' ? 7 : value === '90' ? 90 : 30);
