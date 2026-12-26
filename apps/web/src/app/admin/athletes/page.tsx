import {
  type AdminAthleteDto,
  ATHLETE_STATUS_LABELS,
  CONSENT_STATUS_LABELS,
  type Paged,
  SPORT_LABELS,
  VISIBILITY_LABELS,
} from '@unboxtalent/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Empty, PageTitle, Table, Time } from '@/components/ui/basics';
import { SelectField, TextField } from '@/components/ui/form';
import { Pagination } from '@/components/ui/pagination';
import { can, requireAdmin } from '@/features/admin/access';
import { AthleteActions } from '@/features/admin/admin-forms';
import { FilterBar, one } from '@/features/admin/filter-bar';
import { load } from '@/lib/api-server';
import { type SearchParams, toOptions, toQuery } from '@/lib/format';

export const metadata: Metadata = { title: 'Athletes' };

export default async function Athletes({ searchParams }: { searchParams: SearchParams }) {
  const me = await requireAdmin();
  const params = await searchParams;
  const athletes = await load<Paged<AdminAthleteDto>>(`/admin/athletes${toQuery(params)}`);
  const moderator = can(me, 'MODERATION');
  const mayOpen = can(me, 'VERIFICATION', 'MODERATION');
  return (
    <>
      <PageTitle title="Athletes" />
      <FilterBar key={toQuery(params)} path="/admin/athletes">
        <TextField
          name="q"
          label="Name or profile ID"
          type="search"
          defaultValue={one(params.q)}
          required={false}
        />
        <SelectField
          name="sport"
          label="Sport"
          placeholder="Any"
          options={toOptions(SPORT_LABELS)}
          defaultValue={one(params.sport)}
          required={false}
        />
        <SelectField
          name="status"
          label="Status"
          placeholder="Any"
          options={toOptions(ATHLETE_STATUS_LABELS)}
          defaultValue={one(params.status)}
          required={false}
        />
      </FilterBar>
      {athletes.items.length ? (
        <Table
          caption="Athletes"
          head={['Player', 'Status', 'Visible to', 'Complete', 'Updated', ...(moderator ? ['Actions'] : [])]}
        >
          {athletes.items.map((athlete) => (
            <tr key={athlete.publicId}>
              <td className="min-w-48">
                {mayOpen ? (
                  <Link
                    href={`/admin/athletes/${athlete.publicId}`}
                    className="font-semibold text-pitch-700 underline underline-offset-4"
                  >
                    {athlete.displayName}
                  </Link>
                ) : (
                  <span className="font-semibold">{athlete.displayName}</span>
                )}
                <span className="block text-sm text-muted">
                  {athlete.publicId},{' '}
                  {athlete.sports.map((sport) => SPORT_LABELS[sport].toLowerCase()).join(' and ')}
                </span>
              </td>
              <td>
                <Badge
                  tone={
                    athlete.status === 'PUBLISHED'
                      ? 'good'
                      : athlete.status === 'IN_REVIEW'
                        ? 'wait'
                        : 'plain'
                  }
                >
                  {ATHLETE_STATUS_LABELS[athlete.status]}
                </Badge>
                {athlete.isMinor && (
                  <span className="mt-1 block text-sm">
                    Under age. {athlete.consent ? CONSENT_STATUS_LABELS[athlete.consent] : 'No guardian yet'}
                  </span>
                )}
                {athlete.featured && <span className="mt-1 block text-sm">Featured</span>}
              </td>
              <td>{VISIBILITY_LABELS[athlete.visibility]}</td>
              <td className="tabular-nums">{athlete.completeness}%</td>
              <td className="whitespace-nowrap">
                <Time value={athlete.updatedAt} />
              </td>
              {moderator && (
                <td className="min-w-52">
                  <AthleteActions athlete={athlete} />
                </td>
              )}
            </tr>
          ))}
        </Table>
      ) : (
        <Empty title="No athletes match" />
      )}
      <Pagination {...athletes} path="/admin/athletes" params={params} />
    </>
  );
}
