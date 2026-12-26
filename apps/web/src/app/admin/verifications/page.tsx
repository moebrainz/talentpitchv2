import {
  type AdminVerificationDto,
  type Paged,
  VERIFICATION_STATUS_LABELS,
  VERIFICATION_TYPE_LABELS,
} from '@unboxtalent/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Empty, PageTitle, Table, Time, VerificationBadge } from '@/components/ui/basics';
import { SelectField } from '@/components/ui/form';
import { Pagination } from '@/components/ui/pagination';
import { requireAdmin } from '@/features/admin/access';
import { FilterBar, one } from '@/features/admin/filter-bar';
import { load } from '@/lib/api-server';
import { type SearchParams, toOptions, toQuery } from '@/lib/format';

export const metadata: Metadata = { title: 'Verification' };

const TYPES = { 'SCOUT_IDENTITY,ORGANISATION': 'Scouts and organisations', ...VERIFICATION_TYPE_LABELS };

export default async function Verifications({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin('VERIFICATION');
  const params = await searchParams;
  const status = one(params.status);
  const query = {
    type: params.type,
    page: params.page,
    ...(status === 'ALL' ? {} : status ? { status } : { open: 'true' }),
  };
  const cases = await load<Paged<AdminVerificationDto>>(`/admin/verifications${toQuery(query)}`);
  return (
    <>
      <PageTitle title="Verification">Oldest first. Each request covers one claim only.</PageTitle>
      <FilterBar key={toQuery(params)} path="/admin/verifications">
        <SelectField
          name="type"
          label="Kind"
          placeholder="Any"
          options={toOptions(TYPES)}
          defaultValue={one(params.type)}
          required={false}
        />
        <SelectField
          name="status"
          label="Status"
          placeholder="Waiting for us"
          options={toOptions({ ALL: 'Any', ...VERIFICATION_STATUS_LABELS })}
          defaultValue={status}
          required={false}
        />
      </FilterBar>
      {cases.items.length ? (
        <Table caption="Verification requests" head={['Request', 'Sent by', 'Sent', 'Status', 'Reviewer']}>
          {cases.items.map((item) => (
            <tr key={item.id}>
              <td className="min-w-56">
                <Link
                  href={`/admin/verifications/${item.id}`}
                  className="font-semibold text-pitch-700 underline underline-offset-4"
                >
                  {VERIFICATION_TYPE_LABELS[item.type]}
                </Link>
                <span className="block text-sm">{item.subject}</span>
              </td>
              <td>{item.submittedBy}</td>
              <td className="whitespace-nowrap">
                <Time value={item.submittedAt} />
              </td>
              <td>
                <VerificationBadge status={item.status} />
              </td>
              <td>{item.reviewer ?? <span className="text-muted">Nobody yet</span>}</td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty title="Nothing here">
          {status ? 'No requests match these filters.' : 'Every request has been handled.'}
        </Empty>
      )}
      <Pagination {...cases} path="/admin/verifications" params={params} />
    </>
  );
}
