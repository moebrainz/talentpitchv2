'use client';

import { type ReactNode, useState } from 'react';
import { formatDate } from '@/lib/format';

export interface Series {
  key: string;
  label: string;
  /** Checked together for colour-blind readers. Every series is also named in the legend and the table. */
  color: 'green' | 'blue' | 'orange';
}
const COLORS = { green: 'bg-pitch-500', blue: 'bg-[#3a6fc4]', orange: 'bg-court-500' };

/** Daily totals as stacked columns. The same numbers are in a table for anyone who prefers or needs one. */
export function ColumnChart({
  rows,
  series,
  heading,
}: {
  rows: ({ date: string } & Record<string, number | string>)[];
  series: Series[];
  heading: ReactNode;
}) {
  const [active, setActive] = useState<number | null>(null);
  const value = (row: (typeof rows)[number], key: string) => Number(row[key]);
  const total = (row: (typeof rows)[number]) => series.reduce((sum, entry) => sum + value(row, entry.key), 0);
  const top = Math.max(4, ...rows.map(total));
  const shown = active === null ? undefined : rows[active];
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        {heading}
        <ul className="flex flex-wrap gap-x-4 text-sm">
          {series.map((entry) => (
            <li key={entry.key} className="flex items-center gap-1.5">
              <span aria-hidden className={`size-3 rounded-sm ${COLORS[entry.color]}`} />
              {entry.label}: {rows.reduce((sum, row) => sum + value(row, entry.key), 0)}
            </li>
          ))}
        </ul>
      </div>
      <p aria-hidden className="mt-3 h-5 truncate text-sm text-muted">
        {shown
          ? `${formatDate(shown.date)}: ${series.map((entry) => `${value(shown, entry.key)} ${entry.label.toLowerCase()}`).join(', ')}`
          : `Top of the scale: ${top} a day`}
      </p>
      <div
        aria-hidden
        className="mt-1 flex h-32 items-end gap-0.5 border-b border-field"
        onPointerLeave={() => setActive(null)}
      >
        {rows.map((row, index) => (
          <div
            key={row.date}
            className="flex h-full flex-1 flex-col justify-end gap-0.5 hover:bg-wash"
            onPointerEnter={() => setActive(index)}
            onPointerDown={() => setActive(index)}
          >
            {series
              .toReversed()
              .map(
                (entry) =>
                  value(row, entry.key) > 0 && (
                    <div
                      key={entry.key}
                      className={`mx-auto w-full max-w-5 rounded-t-sm ${COLORS[entry.color]}`}
                      style={{ height: `${(value(row, entry.key) / top) * 94}%` }}
                    />
                  ),
              )}
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-1 flex justify-between text-sm text-muted">
        <span>{rows[0] && formatDate(rows[0].date)}</span>
        <span>{rows.length > 0 && formatDate(rows.at(-1)!.date)}</span>
      </div>
      <details className="mt-2 text-sm">
        <summary className="py-1 font-medium text-pitch-700">Show as a table</summary>
        <div className="mt-2 max-h-56 overflow-y-auto" tabIndex={0} role="region" aria-label="Daily figures">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th scope="col">Day</th>
                {series.map((entry) => (
                  <th key={entry.key} scope="col">
                    {entry.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.toReversed().map((row) => (
                <tr key={row.date} className="border-t border-line">
                  <td className="py-1">{formatDate(row.date)}</td>
                  {series.map((entry) => (
                    <td key={entry.key}>{value(row, entry.key)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
