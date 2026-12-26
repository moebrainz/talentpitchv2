import { type AthleteProfileDto, SPORTS } from '@unboxtalent/shared';
import { Alert } from '@/components/ui/basics';
import { ButtonLink } from '@/components/ui/button';
import { ProfileView } from '@/features/athletes/profile-view';
import { SportSwitch } from '@/features/site/sport-switch';
import { load } from '@/lib/api-server';
import type { Managed } from './athlete-sections';

export async function Preview({ athleteRef, base, wanted }: Managed & { wanted: unknown }) {
  const profile = await load<AthleteProfileDto>(`/athletes/${athleteRef}/preview`);
  const sport = SPORTS.find((entry) => entry === wanted) ?? profile.sports[0]!.sport;
  return (
    <ProfileView
      profile={profile}
      sport={sport}
      banner={
        <div className="mb-8 space-y-4">
          <Alert
            title="This is a preview"
            action={
              <ButtonLink href={base} size="sm" variant="secondary">
                Back to the dashboard
              </ButtonLink>
            }
          >
            It shows what other people would see. Hidden sections, and photos and videos still in review, are
            left out.
          </Alert>
          {profile.sports.length > 1 && (
            <SportSwitch current={sport} href={(entry) => `${base}/preview?sport=${entry}`} />
          )}
        </div>
      }
    />
  );
}
