import { type SportId, SPORT_LABELS, SPORTS } from '@unboxtalent/shared';
import Link from 'next/link';
import { cn } from '@/lib/format';

export function SportSwitch({ current, href }: { current: SportId; href: (sport: SportId) => string }) {
  return (
    <nav aria-label="Sport" className="inline-flex rounded-control border border-field bg-white p-1">
      {SPORTS.map((sport) => (
        <Link
          key={sport}
          href={href(sport)}
          aria-current={sport === current ? 'page' : undefined}
          className={cn(
            'grid min-h-10 place-items-center rounded-[0.35rem] px-4 font-semibold',
            sport !== current
              ? 'text-muted hover:text-ink'
              : sport === 'football'
                ? 'bg-pitch-700 text-white'
                : 'bg-court-700 text-white',
          )}
        >
          {SPORT_LABELS[sport]}
        </Link>
      ))}
    </nav>
  );
}
