import type { ScoutDto } from '@unboxtalent/shared';
import { redirect } from 'next/navigation';
import { requireMe } from '@/lib/api-server';

/** Scouting tools open once both checks have passed. Until then people land on the page that says what is missing. */
export async function requireScoutAccess() {
  const me = await requireMe('SCOUT');
  if (!me.scoutAccess) redirect('/scout/organisation');
  return me;
}

export function accessMessage(scout: ScoutDto): { title: string; text: string } {
  const states = [scout.identityStatus, scout.organisation.verification];
  if (states.includes('PENDING') || states.includes('IN_REVIEW'))
    return {
      title: 'We are checking your documents',
      text: 'You will get an email when a reviewer has decided. There is nothing you need to do now.',
    };
  if (states.includes('MORE_INFO_REQUIRED') || states.includes('REJECTED'))
    return {
      title: 'We need something else from you',
      text: 'Read the reviewer’s note below, then send your documents again.',
    };
  if (scout.identityStatus === 'EXPIRED' || scout.identityStatus === 'VERIFIED')
    return {
      title: 'Your verification needs renewing',
      text: 'Send up-to-date documents to open the scouting tools again.',
    };
  return {
    title: 'Get verified to start scouting',
    text: 'We check your identity and your organisation before you can search full profiles, save players or ask to make contact.',
  };
}
