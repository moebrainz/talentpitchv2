import type { ReactNode } from 'react';
import { athleteLinks } from '@/features/manage/athlete-sections';
import { Portal } from '@/features/site/portal';
import { requireMe } from '@/lib/api-server';

export default async function AthleteLayout({ children }: { children: ReactNode }) {
  const me = await requireMe('ATHLETE');
  return (
    <Portal
      me={me}
      label="Your profile"
      links={[
        ...athleteLinks('/athlete'),
        { href: '/athlete/requests', label: 'Contact requests' },
        { href: '/athlete/account', label: 'Privacy and guardian' },
      ]}
    >
      {children}
    </Portal>
  );
}
