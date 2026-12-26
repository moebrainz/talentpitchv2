import {
  AGE_BAND_LABELS,
  type AthleteProfileDto,
  COMPETITION_LEVEL_LABELS,
  SIDE_LABELS,
  SPORT_LABELS,
  type SportId,
  STAT_SOURCE_LABELS,
  type StatisticsDto,
  TEAM_TYPE_LABELS,
} from '@unboxtalent/shared';
import { BadgeCheck, MapPin } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge, Facts, RecordBadge, Table, Time } from '@/components/ui/basics';
import { formatDate, formatRange, formatStat } from '@/lib/format';
import { Portrait, verificationText } from './athlete-card';
import { PositionMap } from './position-map';
import { VideoPlayer } from './video-player';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t border-line pt-8">
    <h2 className="mb-4 text-2xl">{title}</h2>
    {children}
  </section>
);

function StatisticsTable({ sport, rows }: { sport: SportId; rows: StatisticsDto[] }) {
  // Only figures somebody entered become columns, and a gap is shown as a gap.
  const metrics = [
    ...new Map(rows.flatMap((row) => row.values.map((value) => [value.key, value] as const))).values(),
  ];
  return (
    <Table
      caption={`${SPORT_LABELS[sport]} statistics by season and competition`}
      head={['Season', 'Competition', 'Team', ...metrics.map((metric) => metric.name)]}
    >
      {rows.map((row) => (
        <tr key={row.id}>
          <th
            scope="row"
            className="border-t border-line px-4 py-3 align-top font-semibold whitespace-nowrap"
          >
            {row.season}
          </th>
          <td className="min-w-52">
            {row.competition}
            <span className="block text-sm text-muted">{COMPETITION_LEVEL_LABELS[row.competitionLevel]}</span>
            {row.context && <span className="mt-1 block text-sm">{row.context}</span>}
            <span className="mt-2 block">
              <RecordBadge status={row.verification} what="Record" />
            </span>
            <span className="mt-1 block text-sm text-muted">
              {STAT_SOURCE_LABELS[row.sourceType]}, {formatDate(row.reviewedAt ?? row.submittedAt)}
            </span>
          </td>
          <td className="min-w-32">{row.teamName}</td>
          {metrics.map((metric) => {
            const value = row.values.find((entry) => entry.key === metric.key);
            return (
              <td key={metric.key} className="tabular-nums">
                {value ? (
                  <strong>{formatStat(value.value, value.valueType)}</strong>
                ) : (
                  <span className="text-sm text-muted">Not given</span>
                )}
              </td>
            );
          })}
        </tr>
      ))}
    </Table>
  );
}

export function ProfileView({
  profile,
  sport,
  aside,
  banner,
}: {
  profile: AthleteProfileDto;
  sport: SportId;
  aside?: ReactNode;
  banner?: ReactNode;
}) {
  const current = profile.sports.find((entry) => entry.sport === sport) ?? profile.sports[0]!;
  const mine = <T extends { sport: SportId }>(rows: T[]) => rows.filter((row) => row.sport === current.sport);
  const [career, statistics, achievements, videos] = [
    mine(profile.career),
    mine(profile.statistics),
    mine(profile.achievements),
    mine(profile.videos),
  ];
  const team = profile.currentTeams.find((entry) => entry.sport === current.sport);
  const checks = verificationText(profile.verification);
  const attributes = [
    current.preferredFoot && { label: 'Preferred foot', value: SIDE_LABELS[current.preferredFoot] },
    current.shootingHand && { label: 'Shooting hand', value: SIDE_LABELS[current.shootingHand] },
    current.heightCm && { label: 'Height', value: `${current.heightCm} cm` },
    current.wingspanCm && { label: 'Wingspan', value: `${current.wingspanCm} cm` },
    { label: 'Age group', value: AGE_BAND_LABELS[profile.ageBand] },
    team && { label: 'Current team (verified)', value: team.teamName },
    { label: 'Profile ID', value: profile.publicId },
    { label: 'Last updated', value: <Time value={profile.updatedAt} /> },
  ].filter((item) => Boolean(item)) as { label: string; value: ReactNode }[];

  return (
    <div className="wrap py-8 sm:py-10">
      {banner}
      <div className="grid gap-8 lg:grid-cols-[1fr_19rem]">
        <div className="min-w-0 space-y-8">
          <header className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-7">
            <Portrait
              name={profile.displayName}
              url={profile.photoUrl}
              className="size-32 text-4xl sm:size-44"
            />
            <div className="min-w-0">
              <p className="font-semibold text-pitch-700">
                {SPORT_LABELS[current.sport]}
                {current.primaryPosition && `, ${current.primaryPosition.name.toLowerCase()}`}
              </p>
              <h1 className="mt-1 text-4xl wrap-break-word sm:text-5xl">{profile.displayName}</h1>
              <p className="mt-3 flex items-center gap-1.5 text-muted">
                <MapPin aria-hidden className="size-4 shrink-0" />
                {[profile.city, profile.region, profile.country].filter(Boolean).join(', ')}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {profile.isSample && <Badge tone="info">Sample profile, not a real person</Badge>}
                {checks.map((text) => (
                  <Badge key={text} tone="good" icon={BadgeCheck}>
                    {text}
                  </Badge>
                ))}
                {!checks.length && <Badge>Everything here is self-reported</Badge>}
              </div>
            </div>
          </header>
          {profile.bio && <p className="max-w-prose text-lg whitespace-pre-line">{profile.bio}</p>}

          <Section title="Highlight videos">
            {videos.length ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {videos.map((video) => (
                  <VideoPlayer key={video.id} video={video} />
                ))}
              </div>
            ) : (
              <p className="text-muted">No videos yet.</p>
            )}
          </Section>
          <Section title="Statistics">
            {statistics.length ? (
              <StatisticsTable sport={current.sport} rows={statistics} />
            ) : (
              <p className="text-muted">No statistics have been shared.</p>
            )}
          </Section>
          <Section title="Career history">
            {career.length ? (
              <ol className="space-y-4">
                {career.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-card border border-line p-4"
                  >
                    <div>
                      <h3 className="text-lg">{entry.teamName}</h3>
                      <p className="text-muted">
                        {[
                          TEAM_TYPE_LABELS[entry.teamType] !== entry.teamName &&
                            TEAM_TYPE_LABELS[entry.teamType],
                          entry.role,
                          formatRange(entry.startDate, entry.endDate),
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    </div>
                    <RecordBadge status={entry.verification} what="Team" />
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-muted">No career history has been shared.</p>
            )}
          </Section>
          {achievements.length > 0 && (
            <Section title="Achievements">
              <ul className="space-y-3">
                {achievements.map((entry) => (
                  <li key={entry.id} className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">
                        {entry.title}, {entry.year}
                      </p>
                      <p className="text-muted">
                        {[entry.issuer, entry.description].filter(Boolean).join('. ')}
                      </p>
                    </div>
                    <RecordBadge status={entry.verification} what="Achievement" />
                  </li>
                ))}
              </ul>
            </Section>
          )}
          {profile.photos.length > 0 && (
            <Section title="Photos">
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {profile.photos.map((photo) => (
                  <li key={photo.id}>
                    <a href={photo.url} target="_blank" rel="noreferrer">
                      <img
                        src={photo.thumbUrl}
                        alt={photo.title ?? `Photo of ${profile.displayName}`}
                        width={480}
                        height={480}
                        loading="lazy"
                        className="aspect-square w-full rounded-control object-cover"
                      />
                    </a>
                    {photo.title && <p className="mt-1 text-sm text-muted">{photo.title}</p>}
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
        <aside className="space-y-6 max-lg:row-start-2">
          {aside}
          <div className="max-w-xs lg:max-w-none">
            <PositionMap
              sport={current.sport}
              primary={current.primaryPosition}
              secondary={current.secondaryPositions}
            />
            {current.secondaryPositions.length > 0 && (
              <p className="mt-2 text-sm text-muted">
                Also plays:{' '}
                {current.secondaryPositions.map((position) => position.name.toLowerCase()).join(', ')}
              </p>
            )}
          </div>
          <Facts items={attributes} />
          <p className="text-sm text-muted">
            A green badge names the one thing our team checked. Everything else is the athlete’s own account.
          </p>
        </aside>
      </div>
    </div>
  );
}
