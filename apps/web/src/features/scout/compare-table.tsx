import {
  AGE_BAND_LABELS,
  type AthleteProfileDto,
  COMPETITION_LEVEL_LABELS,
  SIDE_LABELS,
  type SportId,
} from '@unboxtalent/shared';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { RecordBadge } from '@/components/ui/basics';
import { Portrait, verificationText } from '@/features/athletes/athlete-card';
import { formatStat } from '@/lib/format';

const Missing = () => <span className="text-muted">Not given</span>;

export function CompareTable({ profiles, sport }: { profiles: AthleteProfileDto[]; sport: SportId }) {
  const played = (profile: AthleteProfileDto) => profile.sports.find((entry) => entry.sport === sport)!;
  const football = sport === 'football';
  const rows: [string, (profile: AthleteProfileDto) => ReactNode][] = [
    ['Main position', (profile) => played(profile).primaryPosition?.name],
    [
      'Other positions',
      (profile) =>
        played(profile)
          .secondaryPositions.map((position) => position.name)
          .join(', '),
    ],
    ['Age group', (profile) => AGE_BAND_LABELS[profile.ageBand]],
    ['Location', (profile) => [profile.region, profile.country].filter(Boolean).join(', ')],
    ['Height', (profile) => played(profile).heightCm && `${played(profile).heightCm} cm`],
    football
      ? [
          'Preferred foot',
          (profile) => played(profile).preferredFoot && SIDE_LABELS[played(profile).preferredFoot!],
        ]
      : [
          'Shooting hand',
          (profile) => played(profile).shootingHand && SIDE_LABELS[played(profile).shootingHand!],
        ],
    ...(football
      ? []
      : [
          [
            'Wingspan',
            (profile) => played(profile).wingspanCm && `${played(profile).wingspanCm} cm`,
          ] satisfies (typeof rows)[number],
        ]),
    [
      'Current team (verified)',
      (profile) => profile.currentTeams.find((team) => team.sport === sport)?.teamName,
    ],
    ['Checked by our team', (profile) => verificationText(profile.verification).join(', ') || 'Nothing yet'],
    [
      'Highlight videos',
      (profile) => profile.videos.filter((video) => video.sport === sport).length || 'None',
    ],
    [
      'Season records',
      (profile) => {
        const seasons = profile.statistics.filter((entry) => entry.sport === sport);
        return (
          seasons.length > 0 && (
            <ul className="space-y-5">
              {seasons.map((entry) => (
                <li key={entry.id}>
                  <p className="font-semibold">
                    {entry.season}, {entry.competition}
                  </p>
                  <p className="mb-1.5 text-sm text-muted">
                    {COMPETITION_LEVEL_LABELS[entry.competitionLevel]}, {entry.teamName}
                  </p>
                  <RecordBadge status={entry.verification} what="Record" />
                  <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5">
                    {entry.values.map((value) => (
                      <div key={value.key} className="contents">
                        <dt className="text-muted">{value.name}</dt>
                        <dd className="text-right font-semibold tabular-nums">
                          {formatStat(value.value, value.valueType)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          )
        );
      },
    ],
  ];
  return (
    <div
      className="overflow-x-auto rounded-card border border-line bg-white"
      tabIndex={0}
      role="region"
      aria-label="Player comparison"
    >
      <table className="w-full text-left text-[0.95rem]">
        <caption className="sr-only">Players side by side</caption>
        <thead>
          <tr>
            <td className="w-32 min-w-28" />
            {profiles.map((profile) => (
              <th key={profile.publicId} scope="col" className="min-w-52 p-4 align-top">
                <Portrait name={profile.displayName} url={profile.photoUrl} />
                <Link
                  href={`/athletes/${profile.publicId}?sport=${sport}`}
                  className="mt-2 block text-lg hover:underline"
                >
                  {profile.displayName}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label} className="border-t border-line align-top">
              <th scope="row" className="sticky left-0 bg-wash p-4 text-sm font-medium text-muted">
                {label}
              </th>
              {profiles.map((profile) => (
                <td key={profile.publicId} className="p-4">
                  {value(profile) || <Missing />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
