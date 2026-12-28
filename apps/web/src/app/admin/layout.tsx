import type { AdminPermission } from '@unboxtalent/shared';
import type { ReactNode } from 'react';
import { can, requireAdmin } from '@/features/admin/access';
import { Portal } from '@/features/site/portal';
import { testMode } from '@/lib/site';

const SECTIONS: { href: string; label: string; needs?: AdminPermission[] }[] = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/verifications', label: 'Verification', needs: ['VERIFICATION'] },
  { href: '/admin/media', label: 'Photos and videos', needs: ['MODERATION'] },
  { href: '/admin/reports', label: 'Reports', needs: ['MODERATION'] },
  { href: '/admin/users', label: 'Users', needs: ['SUPPORT', 'MODERATION'] },
  { href: '/admin/athletes', label: 'Athletes' },
  { href: '/admin/organisations', label: 'Organisations', needs: ['VERIFICATION', 'SUPPORT'] },
  { href: '/admin/analytics', label: 'Analytics' },
  { href: '/admin/reference', label: 'Reference data', needs: ['SUPPORT'] },
  { href: '/admin/audit-logs', label: 'Audit log', needs: ['SUPER'] },
  { href: '/admin/settings', label: 'Settings', needs: ['SUPER'] },
  ...(testMode ? [{ href: '/admin/test-mailbox', label: 'Test mailbox', needs: ['SUPER' as const] }] : []),
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const me = await requireAdmin();
  return (
    <Portal
      me={me}
      label="Administration"
      links={SECTIONS.filter(({ needs }) => !needs || can(me, ...needs))}
    >
      {children}
    </Portal>
  );
}
