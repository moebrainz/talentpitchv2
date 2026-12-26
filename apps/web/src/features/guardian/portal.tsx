import type { MeDto } from '@unboxtalent/shared';
import type { ReactNode } from 'react';
import { Portal } from '@/features/site/portal';

export function GuardianPortal({ me, children }: { me: MeDto; children: ReactNode }) {
  return (
    <Portal
      me={me}
      label="Guardian"
      links={[
        { href: '/guardian', label: 'Players' },
        { href: '/guardian/requests', label: 'Contact requests' },
      ]}
    >
      {children}
    </Portal>
  );
}
