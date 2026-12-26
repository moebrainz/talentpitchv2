import type { AdminAnalyticsDto } from '@unboxtalent/shared';
import { ColumnChart, type Series } from '@/components/ui/column-chart';

const SERIES: Series[] = [
  { key: 'athletes', label: 'Athletes', color: 'green' },
  { key: 'scouts', label: 'Scouts', color: 'blue' },
  { key: 'guardians', label: 'Guardians', color: 'orange' },
];

export function RegistrationsChart({ rows }: { rows: AdminAnalyticsDto['registrations'] }) {
  const total = rows.reduce((sum, row) => sum + row.athletes + row.scouts + row.guardians, 0);
  return (
    <ColumnChart
      rows={rows}
      series={SERIES}
      heading={
        <p>
          <strong className="text-3xl">{total}</strong>{' '}
          <span className="text-muted">in {rows.length} days</span>
        </p>
      }
    />
  );
}
