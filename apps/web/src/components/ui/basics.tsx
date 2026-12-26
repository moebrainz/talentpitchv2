import { type VerificationStatus, VERIFICATION_STATUS_LABELS } from '@unboxtalent/shared';
import { AlertTriangle, BadgeCheck, CheckCircle2, Clock, Info, type LucideIcon, XCircle } from 'lucide-react';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { cn, formatDate } from '@/lib/format';

export type Tone = 'good' | 'wait' | 'bad' | 'info' | 'plain';
const TONES: Record<Tone, { style: string; icon: LucideIcon | null }> = {
  good: { style: 'bg-pitch-100 text-pitch-900', icon: CheckCircle2 },
  wait: { style: 'bg-court-100 text-court-700', icon: Clock },
  bad: { style: 'bg-danger-50 text-danger-700', icon: XCircle },
  info: { style: 'bg-info-50 text-info-700', icon: Info },
  plain: { style: 'bg-wash text-muted', icon: null },
};

/** Always an icon and words, never colour alone. */
export function Badge({
  tone = 'plain',
  icon,
  children,
  className,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  const Icon = icon ?? TONES[tone].icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-medium',
        TONES[tone].style,
        className,
      )}
    >
      {Icon && <Icon aria-hidden className="size-3.5 shrink-0" />}
      {children}
    </span>
  );
}

const STATUS_TONES: Record<VerificationStatus, Tone> = {
  NOT_SUBMITTED: 'plain',
  PENDING: 'wait',
  IN_REVIEW: 'wait',
  MORE_INFO_REQUIRED: 'wait',
  VERIFIED: 'good',
  REJECTED: 'bad',
  EXPIRED: 'plain',
};
/** `what` names the thing that was checked, so the badge never suggests more than that. */
export function VerificationBadge({ status, what }: { status: VerificationStatus; what?: string }) {
  if (status === 'VERIFIED') {
    return (
      <Badge tone="good" icon={BadgeCheck}>
        {what ? `${what} verified` : 'Verified'}
      </Badge>
    );
  }
  return <Badge tone={STATUS_TONES[status]}>{VERIFICATION_STATUS_LABELS[status]}</Badge>;
}
/** For readers of a profile: a record is either verified or the athlete's own word. */
export function RecordBadge({ status, what }: { status: VerificationStatus; what: string }) {
  return status === 'VERIFIED' ? (
    <VerificationBadge status={status} what={what} />
  ) : (
    <Badge>Self-reported</Badge>
  );
}

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section className={cn('rounded-card border border-line bg-white p-5 sm:p-6', className)} {...props} />
  );
}
export function CardTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h2 className="text-xl">{children}</h2>
      {action}
    </div>
  );
}
export function PageTitle({
  title,
  children,
  action,
}: {
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {children && <p className="mt-2 text-muted">{children}</p>}
      </div>
      {action}
    </header>
  );
}

const ALERT_ICONS = { good: CheckCircle2, wait: AlertTriangle, bad: XCircle, info: Info, plain: Info };
export function Alert({
  tone = 'info',
  title,
  children,
  action,
}: {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  const Icon = ALERT_ICONS[tone];
  return (
    <div
      role={tone === 'bad' ? 'alert' : undefined}
      className={cn('flex gap-3 rounded-card p-4', TONES[tone].style)}
    >
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1 text-ink">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-[0.95rem]">{children}</div>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}

export function Empty({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-card border border-dashed border-field/60 px-5 py-10 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-md text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  href?: string;
}) {
  return (
    <div
      className={cn(
        'relative rounded-card border border-line bg-white p-4',
        href && 'hover:border-pitch-700',
      )}
    >
      <dt className="text-sm text-muted">
        {href ? (
          <Link href={href} className="after:absolute after:inset-0 after:rounded-card">
            {label}
          </Link>
        ) : (
          label
        )}
      </dt>
      <dd className="mt-1 text-3xl font-bold tracking-tight" style={{ fontStretch: '112%' }}>
        {value}
      </dd>
      {hint && <dd className="mt-1 text-sm text-muted">{hint}</dd>}
    </div>
  );
}

export function Facts({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 xs:grid-cols-2">
      {items.map(({ label, value }) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="font-medium wrap-break-word whitespace-pre-line">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Scrolls inside its own box on small screens, so the page itself never moves sideways. */
export function Table({ caption, head, children }: { caption: string; head: string[]; children: ReactNode }) {
  return (
    <div
      className="overflow-x-auto rounded-card border border-line bg-white"
      tabIndex={0}
      role="region"
      aria-label={caption}
    >
      <table className="w-full text-left text-[0.95rem] [&_td]:border-t [&_td]:border-line [&_td]:px-4 [&_td]:py-3 [&_td]:align-top">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-wash text-sm text-muted">
          <tr>
            {head.map((label) => (
              <th key={label} scope="col" className="px-4 py-2.5 font-medium whitespace-nowrap">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export const Time = ({ value }: { value: string }) => <time dateTime={value}>{formatDate(value)}</time>;

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-card bg-line/70', className)} />;
}
