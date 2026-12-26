import {
  COMPETITION_LEVEL_LABELS,
  type CompetitionLevel,
  REFERENCE_KINDS,
  type ReferenceKind,
  SPORT_LABELS,
  type SportId,
} from '@unboxtalent/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, PageTitle, Table } from '@/components/ui/basics';
import { requireAdmin } from '@/features/admin/access';
import { ReferenceDialog, type ReferenceRow } from '@/features/admin/reference-dialog';
import { load } from '@/lib/api-server';
import type { SearchParams } from '@/lib/format';

export const metadata: Metadata = { title: 'Reference data' };

const KINDS: Record<ReferenceKind, { title: string; noun: string }> = {
  countries: { title: 'Countries', noun: 'a country' },
  regions: { title: 'States and regions', noun: 'a region' },
  positions: { title: 'Positions', noun: 'a position' },
  metrics: { title: 'Statistics', noun: 'a statistic' },
  competitions: { title: 'Competitions', noun: 'a competition' },
  seasons: { title: 'Seasons', noun: 'a season' },
  teams: { title: 'Teams', noun: 'a team' },
};

export default async function Reference({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin('SUPPORT');
  const wanted = (await searchParams).kind;
  const kind = REFERENCE_KINDS.find((entry) => entry === wanted) ?? 'competitions';
  const [rows, countryRows] = await Promise.all([
    load<ReferenceRow[]>(`/admin/reference/${kind}`),
    load<ReferenceRow[]>('/admin/reference/countries'),
  ]);
  const countries = countryRows.map(({ id, name }) => ({ value: id, label: name }));
  const details = (row: ReferenceRow) =>
    [
      row.sportId && SPORT_LABELS[row.sportId as SportId],
      row.code ?? row.key,
      row.level && COMPETITION_LEVEL_LABELS[row.level as CompetitionLevel],
      row.organiser,
      row.startDate && `${row.startDate as string} to ${row.endDate as string}`,
      row.countryId && countries.find((entry) => entry.value === row.countryId)?.label,
    ]
      .filter(Boolean)
      .join(', ');
  return (
    <>
      <PageTitle
        title="Reference data"
        action={<ReferenceDialog key={kind} kind={kind} noun={KINDS[kind].noun} countries={countries} />}
      >
        The lists people choose from. Nothing is deleted here, only switched off.
      </PageTitle>
      <nav aria-label="Lists" className="mb-5 flex flex-wrap gap-2">
        {REFERENCE_KINDS.map((entry) => (
          <Link
            key={entry}
            href={`/admin/reference?kind=${entry}`}
            aria-current={entry === kind ? 'page' : undefined}
            className="grid min-h-11 place-items-center rounded-control border border-line bg-white px-4 font-medium hover:border-ink aria-[current=page]:border-pitch-700 aria-[current=page]:bg-pitch-100 aria-[current=page]:text-pitch-900"
          >
            {KINDS[entry].title}
          </Link>
        ))}
      </nav>
      <Table caption={KINDS[kind].title} head={['Name', 'Details', 'Status', 'Actions']}>
        {rows.map((row) => (
          <tr key={row.id}>
            <td className="min-w-40 font-semibold">{row.name}</td>
            <td className="min-w-48 text-muted">{details(row)}</td>
            <td>
              <Badge tone={row.active ? 'good' : 'plain'}>{row.active ? 'In use' : 'Off'}</Badge>
            </td>
            <td>
              <ReferenceDialog kind={kind} noun={KINDS[kind].noun} row={row} countries={countries} />
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
