import { AGE_BAND_LABELS, type AthleteCardDto, type VerificationLabels } from '@unboxtalent/shared';
import { BadgeCheck, MapPin, Play } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/basics';
import { cn, initials, plural } from '@/lib/format';
import { PositionMap } from './position-map';

export function Portrait({ name, url, className }: { name: string; url: string | null; className?: string }) {
  const style = cn('size-16 shrink-0 rounded-control object-cover', className);
  return url ? (
    <img
      src={url}
      alt={`Photo of ${name}`}
      width={480}
      height={480}
      loading="lazy"
      decoding="async"
      className={style}
    />
  ) : (
    <span
      aria-hidden
      className={cn(style, 'grid place-items-center bg-pitch-100 text-xl font-bold text-pitch-800')}
    >
      {initials(name)}
    </span>
  );
}

/** Lists exactly what has been checked. There is no overall badge, because no one check covers everything. */
export function verificationText({
  identity,
  verifiedCareerRecords,
  verifiedStatistics,
}: VerificationLabels): string[] {
  return [
    ...(identity ? ['Identity verified'] : []),
    ...(verifiedCareerRecords ? [`${plural(verifiedCareerRecords, 'team')} verified`] : []),
    ...(verifiedStatistics ? [`${plural(verifiedStatistics, 'season record')} verified`] : []),
  ];
}

export function AthleteCard({
  athlete,
  from,
  href,
  children,
}: {
  athlete: AthleteCardDto;
  from?: 'search';
  href?: string;
  children?: ReactNode;
}) {
  const checks = verificationText(athlete.verification);
  const link = href ?? `/athletes/${athlete.publicId}${from ? `?from=${from}` : ''}`;
  return (
    <article className="relative flex h-full flex-col rounded-card border border-line bg-white p-4 transition-shadow focus-within:shadow-raised hover:shadow-raised">
      <div className="flex flex-1 gap-3.5">
        <Portrait name={athlete.displayName} url={athlete.photoUrl} />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg wrap-break-word">
            <Link href={link} prefetch={false} className="after:absolute after:inset-0 after:rounded-card">
              {athlete.displayName}
            </Link>
          </h3>
          <p className="font-medium text-pitch-700">{athlete.position?.name ?? 'Position not given'}</p>
          <p className="mt-0.5 text-sm text-muted">{AGE_BAND_LABELS[athlete.ageBand]}</p>
          <p className="mt-1.5 flex items-start gap-1 text-sm text-muted">
            <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
            {[athlete.region, athlete.country].filter(Boolean).join(', ')}
          </p>
          {athlete.team && <p className="mt-0.5 text-sm">{athlete.team}</p>}
        </div>
        <PositionMap sport={athlete.sport} primary={athlete.position} size="sm" />
      </div>
      <div className="mt-3.5 flex flex-wrap gap-1.5">
        {athlete.isSample && <Badge tone="info">Sample profile</Badge>}
        {athlete.hasVideo && <Badge icon={Play}>Video</Badge>}
        {checks.length ? (
          checks.map((text) => (
            <Badge key={text} tone="good" icon={BadgeCheck}>
              {text}
            </Badge>
          ))
        ) : (
          <Badge>Self-reported</Badge>
        )}
      </div>
      {children && (
        <div className="relative z-10 mt-3.5 flex flex-wrap items-center gap-2 border-t border-line pt-3.5">
          {children}
        </div>
      )}
    </article>
  );
}

/** `beside` is for screens with side navigation, where there is less room. */
export const CardGrid = ({ children, beside }: { children: ReactNode; beside?: boolean }) => (
  <ul
    className={cn('grid gap-4 sm:grid-cols-2', beside ? 'lg:grid-cols-1 xl:grid-cols-2' : 'xl:grid-cols-3')}
  >
    {children}
  </ul>
);
