import type { MeDto } from '@unboxtalent/shared';
import { Bell } from 'lucide-react';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button';
import { MobileMenu, NavLink, SignOut } from './nav';

export const SITE_LINKS = [
  { href: '/football', label: 'Football' },
  { href: '/basketball', label: 'Basketball' },
  { href: '/discover', label: 'Discover talent' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/about', label: 'About' },
];

export function Wordmark() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight"
      style={{ fontStretch: '112%' }}
    >
      <svg aria-hidden viewBox="0 0 32 32" className="size-8">
        <rect width="32" height="32" rx="7" fill="var(--color-pitch-700)" />
        <path d="M8 8v9a8 8 0 0 0 16 0V8" fill="none" stroke="#fff" strokeWidth="4" />
        <circle cx="16" cy="15" r="3" fill="var(--color-court-300)" />
      </svg>
      unboxtalent
    </Link>
  );
}

export function Header({ me }: { me: MeDto | null }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-control focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to main content
      </a>
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <Wordmark />
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {SITE_LINKS.map((link) => (
            <NavLink
              key={link.href}
              href={link.href}
              className="rounded-control px-3 py-2 font-medium hover:bg-wash aria-[current=page]:text-pitch-700 aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {me ? (
            <>
              <Link
                href="/notifications"
                className="relative grid size-11 place-items-center rounded-control hover:bg-wash"
                aria-label={`Notifications, ${me.unreadNotifications} unread`}
              >
                <Bell aria-hidden className="size-5" />
                {me.unreadNotifications > 0 && (
                  <span
                    aria-hidden
                    className="absolute top-1 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-court-700 px-1 text-xs font-bold text-white"
                  >
                    {Math.min(me.unreadNotifications, 99)}
                  </span>
                )}
              </Link>
              <ButtonLink href="/dashboard" size="sm" className="max-sm:hidden">
                Dashboard
              </ButtonLink>
              <div className="max-lg:hidden">
                <SignOut />
              </div>
            </>
          ) : (
            <>
              <ButtonLink href="/sign-in" variant="ghost" size="sm" className="max-sm:hidden">
                Sign in
              </ButtonLink>
              <ButtonLink href="/sign-up" size="sm" className="max-xs:hidden">
                Create profile
              </ButtonLink>
            </>
          )}
          <MobileMenu
            signedIn={Boolean(me)}
            links={[
              ...SITE_LINKS,
              ...(me
                ? [
                    { href: '/dashboard', label: 'Dashboard' },
                    { href: '/account', label: 'Account' },
                  ]
                : [
                    { href: '/sign-in', label: 'Sign in' },
                    { href: '/sign-up', label: 'Create profile' },
                  ]),
            ]}
          />
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  const columns = [
    { title: 'Players', links: SITE_LINKS.slice(0, 4) },
    {
      title: 'Support',
      links: [
        { href: '/help', label: 'Help and contact' },
        { href: '/report', label: 'Report a concern' },
        { href: '/about', label: 'About' },
      ],
    },
    {
      title: 'Policies',
      links: [
        { href: '/safeguarding', label: 'Safeguarding' },
        { href: '/privacy', label: 'Privacy' },
        { href: '/terms', label: 'Terms' },
      ],
    },
  ];
  return (
    <footer className="on-dark mt-auto bg-pitch-950 text-white">
      <div className="wrap grid gap-10 py-12 sm:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <p className="text-lg font-bold">unboxtalent</p>
          <p className="mt-2 text-white/75">
            Football and basketball profiles for African athletes. A profile is not a promise of a trial,
            scholarship or contract.
          </p>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="font-semibold">{column.title}</p>
            <ul className="mt-2">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block py-1.5 text-white/80 hover:text-white hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
