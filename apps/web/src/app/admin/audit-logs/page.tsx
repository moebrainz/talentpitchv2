import type { AuditLogDto, Paged } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import { Empty, PageTitle, Table } from '@/components/ui/basics';
import { TextField } from '@/components/ui/form';
import { Pagination } from '@/components/ui/pagination';
import { requireAdmin } from '@/features/admin/access';
import { FilterBar, one } from '@/features/admin/filter-bar';
import { load } from '@/lib/api-server';
import { formatDateTime, type SearchParams, toQuery } from '@/lib/format';

export const metadata: Metadata = { title: 'Audit log' };

export default async function AuditLogs({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin('SUPER');
  const params = await searchParams;
  const logs = await load<Paged<AuditLogDto>>(`/admin/audit-logs${toQuery(params)}`);
  return (
    <>
      <PageTitle title="Audit log">Entries cannot be edited or deleted, here or in the database.</PageTitle>
      <FilterBar key={toQuery(params)} path="/admin/audit-logs">
        <TextField
          name="action"
          label="Action starts with"
          placeholder="verification."
          defaultValue={one(params.action)}
          required={false}
        />
        <TextField
          name="entityId"
          label="Record or person ID"
          defaultValue={one(params.entityId)}
          required={false}
        />
      </FilterBar>
      {logs.items.length ? (
        <Table caption="Audit log" head={['When', 'Who', 'Action', 'Record', 'Details']}>
          {logs.items.map((log) => (
            <tr key={log.id}>
              <td className="whitespace-nowrap">{formatDateTime(log.at)}</td>
              <td className="min-w-32">{log.actor}</td>
              <td className="font-semibold">{log.action}</td>
              <td className="min-w-48 text-sm">
                {log.entityType}
                <span className="block break-all text-muted">{log.entityId}</span>
              </td>
              <td className="min-w-52 text-sm wrap-anywhere text-muted">
                {Object.keys(log.metadata ?? {}).length > 0 && JSON.stringify(log.metadata)}
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty title="No entries match" />
      )}
      <Pagination {...logs} path="/admin/audit-logs" params={params} />
    </>
  );
}
