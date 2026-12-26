import type { ReactNode } from 'react';
import { Portal } from '@/features/site/portal';
import { requireMe } from '@/lib/api-server';

export default async function ScoutLayout({ children }: { children: ReactNode }) {
  const me = await requireMe('SCOUT');
  const links = [
    { href: '/scout', label: 'Overview' },
    { href: '/scout/discover', label: 'Discover' },
    { href: '/scout/shortlists', label: 'Shortlists' },
    { href: '/scout/compare', label: 'Compare' },
    { href: '/scout/requests', label: 'Contact requests' },
    { href: '/scout/notes', label: 'Notes' },
    { href: '/scout/organisation', label: 'Organisation and verification' },
  ];
  return (
    <Portal me={me} label="Scouting" links={me.scoutAccess ? links : [links[0]!, links[4]!, links[6]!]}>
      {children}
    </Portal>
  );
}
