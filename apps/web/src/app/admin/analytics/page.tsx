import { type AdminAnalyticsDto, CONNECTION_STATUS_LABELS, CONNECTION_STATUSES } from '@unboxtalent/shared';
import { Download } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Card, CardTitle, Empty, PageTitle, Stat, Table } from '@/components/ui/basics';
import { buttonStyles } from '@/components/ui/button';
import { can, requireAdmin } from '@/features/admin/access';
import { RegistrationsChart } from '@/features/admin/registrations-chart';
import { toDays } from '@/features/manage/athlete-sections';
import { load } from '@/lib/api-server';
import type { SearchParams } from '@/lib/format';

export const metadata: Metadata = { title: 'Analytics' };

const share = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : 'None yet');
const hours = (value: number | null) =>
  value === null ? 'None yet' : value < 48 ? `${value} hours` : `${Math.round(value / 24)} days`;

function Completeness({ title, rows }: { title: string; rows: AdminAnalyticsDto['completenessBySport'] }) {
  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.label}>
              <div className="flex justify-between gap-3">
                <span>{row.label}</span>
                <span className="tabular-nums">
                  <strong>{row.average}%</strong>{' '}
                  <span className="text-sm text-muted">of {row.count} players</span>
                </span>
              </div>
              <div aria-hidden className="mt-1 h-2 rounded-full bg-line">
                <div className="h-full rounded-full bg-pitch-500" style={{ width: `${row.average}%` }} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="Not enough players yet">
          Groups under five are never shown, so nobody can be picked out.
        </Empty>
      )}
    </Card>
  );
}

export default async function Analytics({ searchParams }: { searchParams: SearchParams }) {
  const me = await requireAdmin();
  const days = toDays((await searchParams).days);
  const data = await load<AdminAnalyticsDto>(`/admin/analytics?days=${days}`);
  const requests = CONNECTION_STATUSES.reduce((sum, status) => sum + data.connections[status], 0);
  return (
    <div className="space-y-6">
      <PageTitle
        title="Analytics"
        action={
          can(me, 'SUPPORT') && (
            <a
              href={`/api/v1/admin/analytics.csv?days=${days}`}
              download
              className={buttonStyles({ variant: 'secondary' })}
            >
              <Download aria-hidden /> Download CSV
            </a>
          )
        }
      >
        Totals only. Sample profiles are left out of player figures.
      </PageTitle>
      <nav aria-label="Period" className="flex gap-2">
        {[7, 30, 90].map((period) => (
          <Link
            key={period}
            href={`/admin/analytics?days=${period}`}
            aria-current={period === days ? 'page' : undefined}
            className="grid min-h-11 place-items-center rounded-control border border-line bg-white px-4 font-medium aria-[current=page]:border-pitch-700 aria-[current=page]:bg-pitch-100 aria-[current=page]:text-pitch-900"
          >
            {period} days
          </Link>
        ))}
      </nav>
      <Card>
        <CardTitle>New accounts</CardTitle>
        <RegistrationsChart rows={data.registrations} />
      </Card>
      <section>
        <h2 className="mb-3 text-xl">In the last {days} days</h2>
        <dl className="grid gap-4 xs:grid-cols-2 xl:grid-cols-3">
          <Stat label="Searches" value={data.searches} />
          <Stat
            label="Searches that led to a profile"
            value={share(data.profileViewsFromSearch, data.searches)}
            hint={`${data.profileViewsFromSearch} profile views from search`}
          />
          <Stat label="Profile views by scouts" value={data.scoutProfileViews} />
          <Stat label="Players added to shortlists" value={data.shortlistAdds} />
          <Stat
            label="Typical time to verify"
            value={hours(data.medianVerificationHours)}
            hint="Half are faster, half are slower"
          />
          <Stat
            label="Typical time to close a report"
            value={hours(data.medianReportHours)}
            hint="Half are faster, half are slower"
          />
        </dl>
      </section>
      <section>
        <h2 className="mb-3 text-xl">All time</h2>
        <dl className="grid gap-4 xs:grid-cols-2 xl:grid-cols-4">
          <Stat
            label="Completed profiles"
            value={share(data.completedProfiles, data.athletes)}
            hint={`${data.completedProfiles} of ${data.athletes} players`}
          />
          <Stat
            label="With a video"
            value={share(data.withVideo, data.athletes)}
            hint={`${data.withVideo} players`}
          />
          <Stat
            label="With career records"
            value={share(data.withCareer, data.athletes)}
            hint={`${data.withCareer} players`}
          />
          <Stat
            label="Scouts verified"
            value={share(data.verifiedScouts, data.scouts)}
            hint={`${data.verifiedScouts} of ${data.scouts} scouts`}
          />
        </dl>
      </section>
      <section>
        <h2 className="mb-3 text-xl">Contact requests sent in the last {days} days</h2>
        <Table caption="Contact requests by status" head={['Status', 'Requests', 'Share']}>
          {CONNECTION_STATUSES.map((status) => (
            <tr key={status}>
              <td>{CONNECTION_STATUS_LABELS[status]}</td>
              <td className="tabular-nums">{data.connections[status]}</td>
              <td className="tabular-nums">{requests ? share(data.connections[status], requests) : ''}</td>
            </tr>
          ))}
        </Table>
      </section>
      <section>
        <h2 className="mb-3 text-xl">Average profile completeness</h2>
        <div className="grid items-start gap-4 xl:grid-cols-3">
          <Completeness title="By sport" rows={data.completenessBySport} />
          <Completeness title="By age group" rows={data.completenessByAgeBand} />
          <Completeness title="By state or region" rows={data.completenessByRegion} />
        </div>
      </section>
    </div>
  );
}
