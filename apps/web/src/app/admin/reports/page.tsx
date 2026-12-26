import {
  type AdminReportDto,
  type Paged,
  REPORT_CATEGORY_LABELS,
  REPORT_STATUS_LABELS,
} from '@unboxtalent/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Card, Empty, PageTitle } from '@/components/ui/basics';
import { SelectField } from '@/components/ui/form';
import { Pagination } from '@/components/ui/pagination';
import { requireAdmin } from '@/features/admin/access';
import { UpdateReport } from '@/features/admin/admin-forms';
import { FilterBar, one } from '@/features/admin/filter-bar';
import { load } from '@/lib/api-server';
import { formatDateTime, type SearchParams, toOptions, toQuery } from '@/lib/format';

export const metadata: Metadata = { title: 'Reports' };

export default async function Reports({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin('MODERATION');
  const params = await searchParams;
  const reports = await load<Paged<AdminReportDto>>(`/admin/reports${toQuery(params)}`);
  return (
    <>
      <PageTitle title="Reports">Reports about a child’s safety always come first.</PageTitle>
      <FilterBar key={toQuery(params)} path="/admin/reports">
        <SelectField
          name="category"
          label="Category"
          placeholder="Any"
          options={toOptions(REPORT_CATEGORY_LABELS)}
          defaultValue={one(params.category)}
          required={false}
        />
        <SelectField
          name="status"
          label="Status"
          placeholder="Open and in review"
          options={toOptions(REPORT_STATUS_LABELS)}
          defaultValue={one(params.status)}
          required={false}
        />
      </FilterBar>
      {reports.items.length ? (
        <ul className="space-y-4">
          {reports.items.map((report) => (
            <li key={report.id}>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg">{REPORT_CATEGORY_LABELS[report.category]}</h2>
                    <p className="text-muted">
                      About{' '}
                      {report.subjectHref ? (
                        <Link
                          href={report.subjectHref}
                          className="font-semibold text-pitch-700 underline underline-offset-4"
                        >
                          {report.subjectLabel}
                        </Link>
                      ) : (
                        report.subjectLabel
                      )}
                      . From {report.reporter}, {formatDateTime(report.createdAt)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {report.category === 'SAFEGUARDING' && <Badge tone="bad">Priority</Badge>}
                    <Badge tone={report.status === 'OPEN' ? 'wait' : 'plain'}>
                      {REPORT_STATUS_LABELS[report.status]}
                    </Badge>
                  </div>
                </div>
                <p className="mt-4 max-w-prose wrap-break-word whitespace-pre-line">{report.description}</p>
                {report.resolutionNote && (
                  <p className="mt-3 rounded-control bg-wash p-3 whitespace-pre-line">
                    {report.resolutionNote}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <UpdateReport report={report} />
                  <span className="text-sm text-muted">
                    {report.assignee ? `Handled by ${report.assignee}` : 'Not assigned'}
                  </span>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No reports here" />
      )}
      <Pagination {...reports} path="/admin/reports" params={params} />
    </>
  );
}
