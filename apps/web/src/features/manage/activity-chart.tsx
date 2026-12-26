import type { AthleteActivityDto } from '@unboxtalent/shared';
import { ColumnChart, type Series } from '@/components/ui/column-chart';

const SERIES: Series[] = [
  { key: 'public', label: 'Visitors', color: 'green' },
  { key: 'scouts', label: 'Verified scouts', color: 'blue' },
];

export function ActivityChart({ activity }: { activity: AthleteActivityDto }) {
  return (
    <ColumnChart
      rows={activity.views}
      series={SERIES}
      heading={
        <p>
          <strong className="text-3xl">{activity.totalViews}</strong>{' '}
          <span className="text-muted">in {activity.days} days</span>
        </p>
      }
    />
  );
}
