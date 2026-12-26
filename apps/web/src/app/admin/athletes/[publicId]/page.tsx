import {
  type AdminAthleteDto,
  type AthleteProfileDto,
  ATHLETE_STATUS_LABELS,
  type Paged,
  SPORTS,
} from '@unboxtalent/shared';
import type { Metadata } from 'next';
import { Card } from '@/components/ui/basics';
import { can, requireAdmin } from '@/features/admin/access';
import { AthleteActions, CorrectBirthDate } from '@/features/admin/admin-forms';
import { ProfileView } from '@/features/athletes/profile-view';
import { SportSwitch } from '@/features/site/sport-switch';
import { load } from '@/lib/api-server';
import type { SearchParams } from '@/lib/format';

export const metadata: Metadata = { title: 'Athlete' };

export default async function AdminAthlete({
  params,
  searchParams,
}: {
  params: Promise<{ publicId: string }>;
  searchParams: SearchParams;
}) {
  const me = await requireAdmin('VERIFICATION', 'MODERATION');
  const publicId = encodeURIComponent((await params).publicId);
  const [profile, list] = await Promise.all([
    load<AthleteProfileDto>(`/admin/athletes/${publicId}`),
    load<Paged<AdminAthleteDto>>(`/admin/athletes?q=${publicId}`),
  ]);
  const wanted = (await searchParams).sport;
  const sport = SPORTS.find((entry) => entry === wanted) ?? profile.sports[0]!.sport;
  const row = list.items.find((item) => item.publicId === profile.publicId);
  return (
    <ProfileView
      profile={profile}
      sport={sport}
      banner={
        <Card className="mb-8">
          <p className="mb-4 max-w-prose">
            {row && <strong>{ATHLETE_STATUS_LABELS[row.status]}. </strong>}
            This view includes the parts the player hides from others. Opening it is recorded in the audit
            log.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {row && can(me, 'MODERATION') && <AthleteActions athlete={row} />}
            {can(me, 'VERIFICATION') && <CorrectBirthDate publicId={profile.publicId} />}
            {profile.sports.length > 1 && (
              <SportSwitch
                current={sport}
                href={(entry) => `/admin/athletes/${profile.publicId}?sport=${entry}`}
              />
            )}
          </div>
        </Card>
      }
    />
  );
}
