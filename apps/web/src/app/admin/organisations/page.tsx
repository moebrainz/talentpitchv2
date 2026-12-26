import {
  ORGANISATION_TYPE_LABELS,
  type OrganisationDto,
  type Paged,
  VERIFICATION_STATUS_LABELS,
} from '@unboxtalent/shared';
import type { Metadata } from 'next';
import { Empty, PageTitle, Table, VerificationBadge } from '@/components/ui/basics';
import { SelectField, TextField } from '@/components/ui/form';
import { Pagination } from '@/components/ui/pagination';
import { requireAdmin } from '@/features/admin/access';
import { FilterBar, one } from '@/features/admin/filter-bar';
import { load } from '@/lib/api-server';
import { type SearchParams, toOptions, toQuery } from '@/lib/format';

export const metadata: Metadata = { title: 'Organisations' };

export default async function Organisations({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin('VERIFICATION', 'SUPPORT');
  const params = await searchParams;
  const result = await load<Paged<OrganisationDto & { country: string; scouts: number }>>(
    `/admin/organisations${toQuery(params)}`,
  );
  return (
    <>
      <PageTitle title="Organisations">
        Organisations are added by scouts, and checked in the verification queue.
      </PageTitle>
      <FilterBar key={toQuery(params)} path="/admin/organisations">
        <TextField name="q" label="Name" type="search" defaultValue={one(params.q)} required={false} />
        <SelectField
          name="status"
          label="Status"
          placeholder="Any"
          options={toOptions(VERIFICATION_STATUS_LABELS)}
          defaultValue={one(params.status)}
          required={false}
        />
      </FilterBar>
      {result.items.length ? (
        <Table caption="Organisations" head={['Organisation', 'Country', 'Scouts', 'Status']}>
          {result.items.map((item) => (
            <tr key={item.id}>
              <td className="min-w-52">
                <span className="font-semibold">{item.name}</span>
                <span className="block text-sm text-muted">{ORGANISATION_TYPE_LABELS[item.type]}</span>
                {item.website && (
                  <a
                    href={item.website}
                    target="_blank"
                    rel="noreferrer nofollow"
                    className="block text-sm break-all text-pitch-700 underline"
                  >
                    {item.website}
                  </a>
                )}
              </td>
              <td>{item.country}</td>
              <td className="tabular-nums">{item.scouts}</td>
              <td>
                <VerificationBadge status={item.verification} />
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty title="No organisations match" />
      )}
      <Pagination {...result} path="/admin/organisations" params={params} />
    </>
  );
}
