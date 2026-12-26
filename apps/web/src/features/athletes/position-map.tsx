import type { PositionDto, SportId } from '@unboxtalent/shared';
import Link from 'next/link';
import { cn } from '@/lib/format';

/** Line drawing of a football pitch, attacking upwards, or a basketball half court with the hoop at the top. */
export function PlayingArea({ sport, className }: { sport: SportId; className?: string }) {
  return sport === 'football' ? (
    <svg
      aria-hidden
      viewBox="0 0 100 130"
      preserveAspectRatio="none"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="0.7"
    >
      {[0, 2, 4, 6].map((band) => (
        <rect
          key={band}
          y={4 + band * 15.25}
          x="4"
          width="92"
          height="15.25"
          fill="currentColor"
          stroke="none"
          opacity="0.1"
        />
      ))}
      <rect x="4" y="4" width="92" height="122" />
      <path d="M4 65h92M22 4v19h56V4M36 4v7h28V4M22 126v-19h56v19M36 126v-7h28v7M41 23a11 11 0 0 0 18 0M41 107a11 11 0 0 1 18 0" />
      <circle cx="50" cy="65" r="12" />
      <circle cx="50" cy="65" r="0.8" fill="currentColor" />
    </svg>
  ) : (
    <svg
      aria-hidden
      viewBox="0 0 100 130"
      preserveAspectRatio="none"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="0.7"
    >
      <rect x="4" y="4" width="92" height="122" />
      <rect x="34" y="4" width="32" height="48" fill="currentColor" fillOpacity="0.14" />
      <path d="M10 4v20c0 34 20 56 40 56s40-22 40-56V4M42 12h16M34 52a16 14 0 0 0 32 0M38 126a12 12 0 0 1 24 0" />
      <path d="M34 52a16 14 0 0 1 32 0" strokeDasharray="2.4 2.4" />
      <circle cx="50" cy="15.5" r="3" />
    </svg>
  );
}

const areaStyle = (sport: SportId) =>
  sport === 'football' ? 'bg-pitch-700 text-white/55' : 'bg-court-700 text-white/60';

/** Where a player plays, drawn on the playing area. The words beside it always say the same thing. */
export function PositionMap({
  sport,
  primary,
  secondary = [],
  size = 'md',
}: {
  sport: SportId;
  primary: PositionDto | null;
  secondary?: PositionDto[];
  size?: 'sm' | 'md';
}) {
  const names = [primary, ...secondary].flatMap((position) => position?.name ?? []);
  return (
    <div
      role="img"
      aria-label={names.length ? `Plays: ${names.join(', ')}` : 'No position chosen'}
      className={cn(
        'relative overflow-hidden rounded-control',
        areaStyle(sport),
        size === 'sm' ? 'h-24 w-18' : 'aspect-[10/13] w-full',
      )}
    >
      <PlayingArea sport={sport} className="absolute inset-0 size-full" />
      {[...secondary, ...(primary ? [primary] : [])].map(
        (position) =>
          position.mapX !== null &&
          position.mapY !== null && (
            <span
              key={position.id}
              style={{ left: `${position.mapX}%`, top: `${position.mapY}%` }}
              className={cn(
                'absolute grid -translate-1/2 place-items-center rounded-full font-bold',
                size === 'sm' ? 'size-3.5' : 'size-11 text-sm',
                position === primary
                  ? 'bg-white text-ink ring-4 ring-white/30'
                  : size === 'sm'
                    ? 'hidden'
                    : 'border-2 border-white bg-ink/40 text-white',
              )}
            >
              {size === 'md' && position.code}
            </span>
          ),
      )}
    </div>
  );
}

/** The home page picture: a full team sheet where every marker opens the players in that position. */
export function PositionPicker({
  sport,
  positions,
  className,
}: {
  sport: SportId;
  positions: PositionDto[];
  className?: string;
}) {
  return (
    <div className={cn('relative text-white/60', className)}>
      <PlayingArea sport={sport} className="absolute inset-0 size-full" />
      <ul aria-label={`Find ${sport} players by position`}>
        {positions.map(
          (position) =>
            position.mapX !== null &&
            position.mapY !== null && (
              <li
                key={position.id}
                className="absolute -translate-1/2"
                style={{ left: `${position.mapX}%`, top: `${position.mapY}%` }}
              >
                <Link
                  href={`/discover?sport=${sport}&position=${position.code}`}
                  prefetch={false}
                  className="group relative grid text-white"
                >
                  <span
                    className={cn(
                      'grid size-11 place-items-center rounded-full border-2 border-white/80 text-sm font-bold shadow-raised transition-colors sm:size-13 sm:text-base',
                      sport === 'football'
                        ? 'bg-pitch-900 group-hover:bg-white group-hover:text-pitch-900'
                        : 'bg-court-700 group-hover:bg-white group-hover:text-court-700',
                    )}
                  >
                    {position.code}
                  </span>
                  {/* Names in the middle column sit beside the marker, where there is room for them. */}
                  <span
                    className={cn(
                      'absolute text-xs leading-tight sm:text-[0.8125rem] font-medium',
                      Math.abs(position.mapX - 50) < 15
                        ? 'top-1/2 left-full ml-1.5 w-18 -translate-y-1/2 sm:w-20'
                        : 'top-full left-1/2 mt-1 w-18 -translate-x-1/2 text-center',
                    )}
                  >
                    {position.name}
                  </span>
                </Link>
              </li>
            ),
        )}
      </ul>
    </div>
  );
}
