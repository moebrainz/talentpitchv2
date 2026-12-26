import {
  type AthleteActivityDto,
  ATHLETE_STATUS_LABELS,
  type AthleteStatus,
  CONSENT_STATUS_LABELS,
  type NotificationDto,
  type Paged,
  VERIFICATION_TYPE_LABELS,
  VISIBILITY_LABELS,
} from '@unboxtalent/shared';
import { CheckCircle2, Circle, Eye } from 'lucide-react';
import Link from 'next/link';
import {
  Alert,
  Badge,
  Card,
  CardTitle,
  Empty,
  PageTitle,
  Stat,
  type Tone,
  VerificationBadge,
} from '@/components/ui/basics';
import { ButtonLink } from '@/components/ui/button';
import { ActionButton } from '@/components/ui/dialog';
import { load } from '@/lib/api-server';
import { formatDateTime, formatRange } from '@/lib/format';
import { ActivityChart } from './activity-chart';
import { loadManaged, type Managed } from './athlete-sections';

const TONES: Record<AthleteStatus, Tone> = {
  DRAFT: 'plain',
  IN_REVIEW: 'wait',
  CHANGES_REQUIRED: 'bad',
  PUBLISHED: 'good',
  DEACTIVATED: 'plain',
  RESTRICTED: 'bad',
};
const linkStyle = 'font-semibold text-pitch-700 underline underline-offset-4';

export async function Overview({ athleteRef, base, days }: Managed & { days: 7 | 30 | 90 }) {
  const guardian = athleteRef !== 'me';
  const [athlete, activity, notifications] = await Promise.all([
    loadManaged(athleteRef),
    load<AthleteActivityDto>(`/athletes/${athleteRef}/activity?days=${days}`),
    guardian ? null : load<Paged<NotificationDto>>('/users/me/notifications'),
  ]);
  const { completion, status, publishBlockers } = athlete;
  const canPublish = ['DRAFT', 'CHANGES_REQUIRED', 'DEACTIVATED'].includes(status);
  const sectionHref = {
    profile: `${base}/profile`,
    career: `${base}/career`,
    statistics: `${base}/statistics`,
    media: `${base}/media`,
    verification: `${base}/verification`,
    privacy: guardian ? `${base}/privacy` : '/athlete/account',
  };
  return (
    <div className="space-y-6">
      <PageTitle
        title={guardian ? athlete.displayName : `Welcome, ${athlete.displayName}`}
        action={
          <ButtonLink href={`${base}/preview`} variant="secondary">
            <Eye aria-hidden /> Preview profile
          </ButtonLink>
        }
      >
        Profile ID {athlete.publicId}
      </PageTitle>

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={TONES[status]}>{ATHLETE_STATUS_LABELS[status]}</Badge>
          <Badge icon={Eye}>Visible to: {VISIBILITY_LABELS[athlete.effectiveVisibility].toLowerCase()}</Badge>
          {athlete.isMinor && (
            <Badge tone={athlete.guardian?.status === 'GRANTED' ? 'good' : 'wait'}>
              {athlete.guardian ? CONSENT_STATUS_LABELS[athlete.guardian.status] : 'Guardian needed'}
            </Badge>
          )}
        </div>
        <p className="mt-3 max-w-prose">
          {status === 'DRAFT' &&
            'Only you can see this profile. Finish the required steps, then submit it for review.'}
          {status === 'IN_REVIEW' &&
            'A reviewer is checking this profile. You can keep editing while you wait.'}
          {status === 'CHANGES_REQUIRED' && 'A reviewer asked for changes before this can be published.'}
          {status === 'PUBLISHED' &&
            'This profile is live. Your edits appear straight away, and new photos and videos appear after review.'}
          {status === 'DEACTIVATED' &&
            'This profile is hidden from everyone. You can bring it back whenever you like.'}
          {status === 'RESTRICTED' && 'A moderator has hidden this profile.'}
        </p>
        {athlete.statusReason && (
          <div className="mt-3">
            <Alert tone="wait" title="Note from our team">
              {athlete.statusReason}
            </Alert>
          </div>
        )}
        <div className="mt-5 flex flex-wrap gap-3">
          {canPublish &&
            (publishBlockers.length ? (
              <p className="text-muted">
                Still needed: {publishBlockers.map((item) => item.toLowerCase()).join(', ')}.
              </p>
            ) : (
              <ActionButton
                path={`/athletes/${athleteRef}/publish`}
                success={status === 'DEACTIVATED' ? 'Done' : 'Submitted for review'}
              >
                {status === 'DEACTIVATED' ? 'Publish again' : 'Submit for review'}
              </ActionButton>
            ))}
          {(status === 'PUBLISHED' || status === 'IN_REVIEW') && (
            <ActionButton
              variant="secondary"
              path={`/athletes/${athleteRef}/deactivate`}
              success="The profile is hidden"
              confirm={{
                title: 'Hide this profile?',
                text: 'It disappears from search and nobody else can open it. Nothing is deleted.',
                action: 'Hide profile',
              }}
            >
              Hide profile
            </ActionButton>
          )}
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardTitle>Profile {completion.percent}% complete</CardTitle>
          <div
            role="progressbar"
            aria-label="Profile completeness"
            aria-valuenow={completion.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-3 overflow-hidden rounded-full bg-line"
          >
            <div className="h-full rounded-full bg-pitch-500" style={{ width: `${completion.percent}%` }} />
          </div>
          <ul className="mt-4 divide-y divide-line">
            {completion.items.map((item) => (
              <li key={item.key} className="flex min-h-11 items-center gap-2.5 py-1.5">
                {item.done ? (
                  <CheckCircle2 aria-hidden className="size-5 shrink-0 text-pitch-500" />
                ) : (
                  <Circle aria-hidden className="size-5 shrink-0 text-field" />
                )}
                {item.done ? (
                  <span className="text-muted">
                    {item.label}
                    <span className="sr-only"> (done)</span>
                  </span>
                ) : (
                  <Link href={sectionHref[item.section]} className={linkStyle}>
                    {item.label}
                  </Link>
                )}
                {!item.done && item.required && (
                  <span className="ml-auto text-sm text-court-700">Required</span>
                )}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardTitle
            action={
              <nav aria-label="Period" className="flex gap-1">
                {[7, 30, 90].map((period) => (
                  <Link
                    key={period}
                    href={`${base}?days=${period}`}
                    scroll={false}
                    aria-current={period === days ? 'page' : undefined}
                    className="grid min-h-9 place-items-center rounded-control px-2.5 text-sm font-medium text-muted hover:bg-wash aria-[current=page]:bg-pitch-100 aria-[current=page]:text-pitch-900"
                  >
                    {period} days
                  </Link>
                ))}
              </nav>
            }
          >
            Profile views
          </CardTitle>
          <ActivityChart activity={activity} />
          <p className="mt-3 text-sm text-muted">
            One visitor counts once a day. A view is not proof of a scout’s interest, and we do not show who
            looked.
          </p>
        </Card>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2">
        <Stat
          label="Requests waiting for an answer"
          value={activity.openRequests}
          href={guardian ? '/guardian/requests' : '/athlete/requests'}
        />
        <Stat
          label="Scouts who have shortlisted this profile"
          value={activity.shortlistedCount}
          hint="Scouts keep shortlists private, so names are not shown."
        />
      </dl>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardTitle
            action={
              <Link href={`${base}/career`} className={linkStyle}>
                Manage
              </Link>
            }
          >
            Career
          </CardTitle>
          {athlete.career.length ? (
            <ul className="space-y-3">
              {athlete.career.slice(0, 3).map((entry) => (
                <li key={entry.id}>
                  <p className="font-semibold">{entry.teamName}</p>
                  <p className="text-sm text-muted">{formatRange(entry.startDate, entry.endDate)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">Add the teams you have played for.</p>
          )}
        </Card>
        <Card>
          <CardTitle
            action={
              <Link href={`${base}/verification`} className={linkStyle}>
                Manage
              </Link>
            }
          >
            Verification
          </CardTitle>
          {athlete.verifications.length ? (
            <ul className="space-y-3">
              {athlete.verifications.slice(0, 3).map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="font-semibold">{VERIFICATION_TYPE_LABELS[entry.type]}</span>
                    <span className="block text-sm text-muted">{entry.subject}</span>
                  </span>
                  <VerificationBadge status={entry.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">
              Nothing has been submitted yet. Verified records help scouts trust your figures.
            </p>
          )}
        </Card>
      </div>

      {notifications && (
        <Card>
          <CardTitle
            action={
              <Link href="/notifications" className={linkStyle}>
                See all
              </Link>
            }
          >
            Recent notifications
          </CardTitle>
          {notifications.items.length ? (
            <ul className="divide-y divide-line">
              {notifications.items.slice(0, 4).map((item) => (
                <li key={item.id} className="py-2.5">
                  <Link href={item.href ?? '/notifications'} className="font-semibold hover:underline">
                    {item.title}
                  </Link>
                  <p className="text-sm text-muted">{formatDateTime(item.createdAt)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="Nothing yet" />
          )}
        </Card>
      )}
    </div>
  );
}
