import Link from 'next/link';
import type { ReactNode } from 'react';
import { athleteLinks, loadManaged, managedBy } from '@/features/manage/athlete-sections';
import { Portal } from '@/features/site/portal';
import { requireMe } from '@/lib/api-server';

export default async function GuardianAthleteLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ publicId: string }>;
}) {
  const me = await requireMe('GUARDIAN');
  const { base, athleteRef } = managedBy((await params).publicId);
  const { displayName } = await loadManaged(athleteRef);
  return (
    <Portal
      me={me}
      label={`${displayName}’s profile`}
      links={[...athleteLinks(base), { href: `${base}/privacy`, label: 'Consent and privacy' }]}
    >
      <p className="mb-5 text-sm">
        <Link href="/guardian" className="font-semibold text-pitch-700 underline underline-offset-4">
          All players
        </Link>{' '}
        <span className="text-muted">You are managing {displayName}’s profile.</span>
      </p>
      {children}
    </Portal>
  );
}
