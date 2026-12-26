'use client';

import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ComponentProps, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { send } from '@/lib/api-client';
import { cn } from '@/lib/format';

export function NavLink({ exact, ...props }: ComponentProps<typeof Link> & { exact?: boolean }) {
  const path = usePathname();
  const href = String(props.href);
  const active = path === href || (!exact && path.startsWith(`${href}/`));
  return <Link aria-current={active ? 'page' : undefined} {...props} />;
}

export function SignOut({ className }: { className?: string }) {
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="sm"
      className={className}
      onClick={() =>
        send('POST', '/auth/logout').then(
          () => {
            router.push('/');
            router.refresh();
          },
          (error: Error) => toast.error(error.message),
        )
      }
    >
      Sign out
    </Button>
  );
}

export function MobileMenu({
  links,
  signedIn,
}: {
  links: { href: string; label: string }[];
  signedIn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [open]);
  return (
    <div className="lg:hidden">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(!open)}
        className="grid size-11 place-items-center rounded-control hover:bg-wash"
      >
        {open ? <X aria-hidden /> : <Menu aria-hidden />}
        <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
      </button>
      <nav
        id="mobile-menu"
        aria-label="Menu"
        hidden={!open}
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-line bg-white shadow-raised"
      >
        <ul className="wrap py-3">
          {links.map((link) => (
            <li key={link.href}>
              <NavLink
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex min-h-12 items-center border-b border-line text-lg font-medium aria-[current=page]:text-pitch-700"
              >
                {link.label}
              </NavLink>
            </li>
          ))}
          {signedIn && (
            <li className="pt-2">
              <SignOut className="-ml-3.5" />
            </li>
          )}
        </ul>
      </nav>
    </div>
  );
}

/** Section links for a signed-in area: a side list on large screens, one swipeable row on phones. */
export function SectionNav({
  label,
  links,
}: {
  label: string;
  links: { href: string; label: string; count?: number }[];
}) {
  const row = useRef<HTMLUListElement>(null);
  const path = usePathname();
  useEffect(() => {
    const current = row.current?.querySelector<HTMLElement>('[aria-current]');
    if (current && row.current) row.current.scrollLeft = current.offsetLeft - 16;
  }, [path]);
  return (
    <nav
      aria-label={label}
      className="max-lg:border-b max-lg:border-line max-lg:bg-white lg:sticky lg:top-24 lg:w-56 lg:shrink-0 lg:self-start"
    >
      <ul
        ref={row}
        className="relative flex gap-1 max-lg:overflow-x-auto max-lg:px-4 max-lg:py-1.5 lg:flex-col"
      >
        {links.map((link, index) => (
          <li key={link.href} className="shrink-0">
            <NavLink
              href={link.href}
              exact={index === 0}
              className={cn(
                'flex min-h-11 items-center justify-between gap-2 rounded-control px-3.5 font-medium text-muted hover:bg-line/50 hover:text-ink aria-[current=page]:bg-pitch-100 aria-[current=page]:text-pitch-900',
              )}
            >
              {link.label}
              {link.count ? (
                <span className="rounded-full bg-court-700 px-2 text-sm font-bold text-white">
                  {link.count}
                </span>
              ) : null}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
