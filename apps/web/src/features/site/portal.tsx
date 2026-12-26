import type { MeDto } from '@unboxtalent/shared';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/basics';
import { SectionNav } from './nav';

export function Portal({
  me,
  label,
  links,
  children,
}: {
  me: MeDto;
  label: string;
  links: { href: string; label: string; count?: number }[];
  children: ReactNode;
}) {
  // People with more than one role, such as a scout who is also a parent, can move between their areas.
  const areas = [
    me.roles.includes('ATHLETE') && { href: '/athlete', label: 'My profile' },
    me.roles.includes('SCOUT') && { href: '/scout', label: 'Scouting' },
    me.roles.includes('GUARDIAN') && { href: '/guardian', label: 'Guardian' },
    me.roles.includes('ADMIN') && { href: '/admin', label: 'Administration' },
  ].filter((area) => area !== false);
  return (
    <div className="flex-1 bg-wash">
      {areas.length > 1 && (
        <nav aria-label="Your areas" className="border-b border-line bg-white">
          <ul className="wrap flex flex-wrap gap-x-5">
            {areas.map((area) => (
              <li key={area.href}>
                <Link
                  href={area.href}
                  className={`inline-flex min-h-11 items-center text-sm font-semibold ${links[0]!.href.startsWith(area.href) ? 'text-pitch-700 underline decoration-2 underline-offset-8' : 'text-muted hover:text-ink'}`}
                >
                  {area.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div className="mx-auto max-w-[80rem] lg:flex lg:gap-10 lg:px-8 lg:py-10">
        <SectionNav label={label} links={links} />
        <div className="min-w-0 flex-1 px-4 py-7 lg:p-0">
          {(me.status === 'RESTRICTED' || me.deletionRequestedAt) && (
            <div className="mb-6">
              <Alert
                tone="wait"
                title={
                  me.deletionRequestedAt ? 'Your account is due to be deleted' : 'Your account is restricted'
                }
                action={
                  <Link href="/account" className="font-semibold underline">
                    Open your account page
                  </Link>
                }
              >
                You can look around, but you cannot make changes.
              </Alert>
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
