import type { CompletionItem } from '@unboxtalent/shared';
import type { ProfileRow } from './athlete.mapper.js';

/** Profile completeness is always worked out from saved data. Required items also gate publishing. */
export function completionOf(
  row: ProfileRow,
  countryHasRegions: boolean,
  minor: boolean,
): { percent: number; items: CompletionItem[] } {
  const primary = row.sports.find((sport) => sport.isPrimary);
  const items: CompletionItem[] = [
    {
      key: 'bio',
      label: 'Write a short biography',
      done: Boolean(row.bio),
      required: true,
      section: 'profile',
    },
    {
      key: 'location',
      label: 'Add your state or region',
      done: !countryHasRegions || row.regionId !== null,
      required: true,
      section: 'profile',
    },
    {
      key: 'position',
      label: 'Choose your playing position',
      done: row.positions.some((entry) => entry.isPrimary && entry.position.sportId === primary?.sportId),
      required: true,
      section: 'profile',
    },
    ...(minor
      ? [
          {
            key: 'guardian',
            label: 'Get a parent or guardian’s consent',
            done: row.guardians[0]?.status === 'GRANTED',
            required: true,
            section: 'privacy' as const,
          },
        ]
      : []),
    {
      key: 'photo',
      label: 'Add a profile photo',
      done: row.media.some((item) => item.purpose === 'PROFILE_PHOTO'),
      required: false,
      section: 'media',
    },
    {
      key: 'video',
      label: 'Add a highlight video',
      done: row.media.some((item) => item.type === 'VIDEO'),
      required: false,
      section: 'media',
    },
    {
      key: 'career',
      label: 'Add a team you have played for',
      done: row.career.length > 0,
      required: false,
      section: 'career',
    },
    {
      key: 'statistics',
      label: 'Add statistics for a season',
      done: row.statistics.length > 0,
      required: false,
      section: 'statistics',
    },
    {
      key: 'verification',
      label: 'Submit something for verification',
      done: row.cases.some((entry) => entry.type !== 'PROFILE_PUBLICATION' && entry.status !== 'REJECTED'),
      required: false,
      section: 'verification',
    },
  ];
  return { percent: Math.round((items.filter((item) => item.done).length / items.length) * 100), items };
}
