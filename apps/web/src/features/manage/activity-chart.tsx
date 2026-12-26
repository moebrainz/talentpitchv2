'use client';

import type { AthleteActivityDto } from '@unboxtalent/shared';
import { useState } from 'react';
import { formatDate } from '@/lib/format';

const SERIES = [
  { key: 'public', label: 'Visitors', style: 'bg-pitch-500' },
  { key: 'scouts', label: 'Verified scouts', style: 'bg-[#3a6fc4]' },
] as const;

/** Daily views as stacked columns. The same numbers are in a table for anyone who prefers or needs one. */
export function ActivityChart({ activity }: { activity: AthleteActivityDto }) {
  const [active, setActive] = useState<number | null>(null);
  const { views } = activity;
  const top = Math.max(4, ...views.map((view) => view.public + view.scouts));
  const shown = active === null ? null : views[active];
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p>
          <strong className="text-3xl" style={{ fontStretch: '112%' }}>
            {activity.totalViews}
          </strong>{' '}
          <span className="text-muted">in {activity.days} days</span>
        </p>
        <ul className="flex gap-4 text-sm">
          {SERIES.map((series) => (
            <li key={series.key} className="flex items-center gap-1.5">
              <span aria-hidden className={`size-3 rounded-sm ${series.style}`} />
              {series.label}: {series.key === 'scouts' ? activity.scoutViews : activity.totalViews - activity.scoutViews}
            </li>
          ))}
        </ul>
      </div>
      <p aria-hidden className="mt-3 h-5 text-sm text-muted">
        {shown ? `${formatDate(shown.date)}: ${shown.public} visitors, ${shown.scouts} scouts` : `Highest scale mark: ${top} a day`}
      </p>
      <div aria-hidden className="mt-1 flex h-32 items-end gap-0.5 border-b border-field" onPointerLeave={() => setActive(null)}>
        {views.map((view, index) => (
          <div key={view.date} className="flex h-full flex-1 flex-col justify-end gap-0.5 hover:bg-wash" onPointerEnter={() => setActive(index)} onPointerDown={() => setActive(index)}>
            {[...SERIES].reverse().map(
              (series) => view[series.key] > 0 && <div key={series.key} className={`mx-auto w-full max-w-5 rounded-t-sm ${series.style}`} style={{ height: `${(view[series.key] / top) * 94}%` }} />,
            )}
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-1 flex justify-between text-sm text-muted">
        <span>{formatDate(views[0]!.date)}</span>
        <span>{formatDate(views.at(-1)!.date)}</span>
      </div>
      <details className="mt-2 text-sm">
        <summary className="py-1 font-medium text-pitch-700">Show as a table</summary>
        <div className="mt-2 max-h-56 overflow-y-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">Visitors</th>
                <th scope="col">Verified scouts</th>
              </tr>
            </thead>
            <tbody>
              {views.toReversed().map((view) => (
                <tr key={view.date} className="border-t border-line">
                  <td className="py-1">{formatDate(view.date)}</td>
                  <td>{view.public}</td>
                  <td>{view.scouts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
