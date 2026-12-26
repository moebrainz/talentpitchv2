import type { AdminOverviewDto } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import { Alert, PageTitle, Stat } from '@/components/ui/basics';
import { ButtonLink } from '@/components/ui/button';
import { can, requireAdmin } from '@/features/admin/access';
import { load } from '@/lib/api-server';
import { formatDate, plural } from '@/lib/format';

export const metadata: Metadata = { title: 'Administration' };

export default async function AdminHome() {
  const me = await requireAdmin();
  const overview = await load<AdminOverviewDto>('/admin/overview');
  const moderator = can(me, 'MODERATION');
  return (
    <>
      <PageTitle title="Overview" />
      {overview.safeguardingReports > 0 && (
        <div className="mb-6">
          <Alert
            tone="bad"
            title={`${plural(overview.safeguardingReports, 'open report')} about a child’s safety`}
            action={
              moderator && (
                <ButtonLink size="sm" variant="danger" href="/admin/reports?category=SAFEGUARDING">
                  Open now
                </ButtonLink>
              )
            }
          >
            Handle these before anything else.
          </Alert>
        </div>
      )}
      <dl className="grid gap-4 xs:grid-cols-2 xl:grid-cols-3">
        <Stat
          label="Waiting for verification"
          value={overview.openVerifications}
          href={can(me, 'VERIFICATION') ? '/admin/verifications' : undefined}
          hint={
            overview.oldestOpenVerification
              ? `Oldest sent ${formatDate(overview.oldestOpenVerification)}`
              : 'Nothing waiting'
          }
        />
        <Stat
          label="Open reports"
          value={overview.openReports}
          href={moderator ? '/admin/reports' : undefined}
        />
        <Stat
          label="Photos and videos to review"
          value={overview.pendingMedia}
          href={moderator ? '/admin/media' : undefined}
        />
        <Stat
          label="Published profiles"
          value={overview.publishedProfiles}
          href="/admin/athletes?status=PUBLISHED"
        />
        <Stat
          label="Users"
          value={overview.users}
          href={can(me, 'SUPPORT', 'MODERATION') ? '/admin/users' : undefined}
        />
        <Stat label="Contact requests open or accepted" value={overview.activeConnections} />
      </dl>
    </>
  );
}
