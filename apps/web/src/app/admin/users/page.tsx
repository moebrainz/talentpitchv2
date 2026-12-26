import { type AdminUserDto, type Paged, ROLE_LABELS, USER_STATUSES } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Empty, PageTitle, Table, Time } from '@/components/ui/basics';
import { SelectField, TextField } from '@/components/ui/form';
import { Pagination } from '@/components/ui/pagination';
import { can, requireAdmin } from '@/features/admin/access';
import { UserActions } from '@/features/admin/admin-forms';
import { FilterBar, one } from '@/features/admin/filter-bar';
import { USER_STATUS_LABELS } from '@/features/admin/labels';
import { load } from '@/lib/api-server';
import { type SearchParams, toOptions, toQuery } from '@/lib/format';

export const metadata: Metadata = { title: 'Users' };

export default async function Users({ searchParams }: { searchParams: SearchParams }) {
  const me = await requireAdmin('SUPPORT', 'MODERATION');
  const params = await searchParams;
  const users = await load<Paged<AdminUserDto>>(`/admin/users${toQuery(params)}`);
  return (
    <>
      <PageTitle title="Users" />
      <FilterBar key={toQuery(params)} path="/admin/users">
        <TextField
          name="q"
          label="Name or email"
          type="search"
          defaultValue={one(params.q)}
          required={false}
        />
        <SelectField
          name="role"
          label="Role"
          placeholder="Any"
          options={toOptions(ROLE_LABELS)}
          defaultValue={one(params.role)}
          required={false}
        />
        <SelectField
          name="status"
          label="Status"
          placeholder="Any"
          options={USER_STATUSES.map((value) => ({ value, label: USER_STATUS_LABELS[value] }))}
          defaultValue={one(params.status)}
          required={false}
        />
      </FilterBar>
      {users.items.length ? (
        <Table caption="Users" head={['Name', 'Roles', 'Status', 'Joined', 'Actions']}>
          {users.items.map((user) => (
            <tr key={user.id}>
              <td className="min-w-52">
                <span className="font-semibold">{user.name}</span>
                <span className="block text-sm break-all text-muted">{user.email}</span>
                {!user.emailVerified && (
                  <span className="block text-sm text-court-700">Email not confirmed</span>
                )}
              </td>
              <td className="min-w-40">
                {user.roles.map((role) => ROLE_LABELS[role]).join(', ')}
                {user.permissions.length > 0 && (
                  <span className="block text-sm text-muted">
                    {user.permissions.map((entry) => entry.toLowerCase()).join(', ')}
                  </span>
                )}
                {user.athletePublicId &&
                  (can(me, 'VERIFICATION', 'MODERATION') ? (
                    <Link
                      href={`/admin/athletes/${user.athletePublicId}`}
                      className="block text-sm text-pitch-700 underline"
                    >
                      {user.athletePublicId}
                    </Link>
                  ) : (
                    <span className="block text-sm">{user.athletePublicId}</span>
                  ))}
                {user.scoutPublicId && <span className="block text-sm">{user.scoutPublicId}</span>}
              </td>
              <td>
                <Badge tone={user.status === 'ACTIVE' ? 'good' : user.status === 'DELETED' ? 'plain' : 'bad'}>
                  {USER_STATUS_LABELS[user.status]}
                </Badge>
              </td>
              <td className="whitespace-nowrap">
                <Time value={user.createdAt} />
              </td>
              <td>
                {user.id === me.id ? (
                  <span className="text-sm text-muted">This is you</span>
                ) : (
                  <UserActions user={user} moderator={can(me, 'MODERATION')} superAdmin={can(me)} />
                )}
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty title="No users match" />
      )}
      <Pagination {...users} path="/admin/users" params={params} />
    </>
  );
}
