import { SPORT_LABELS, SPORTS } from '@unboxtalent/shared';
import { Card, CardTitle, PageTitle } from '@/components/ui/basics';
import { getReference } from '@/lib/api-server';
import { loadManaged, type Managed } from './athlete-sections';
import { BasicsForm, SportForm } from './profile-forms';

export async function ProfileSection({ athleteRef }: Managed) {
  const [athlete, reference] = await Promise.all([loadManaged(athleteRef), getReference()]);
  const others = reference.policy.allowMultipleSports
    ? SPORTS.filter((sport) => !athlete.sports.some((entry) => entry.sport === sport))
    : [];
  const sportReference = (sport: string) => reference.sports.find((entry) => entry.id === sport)!;
  return (
    <div className="space-y-6">
      <PageTitle title="Profile">What scouts see first.</PageTitle>
      <Card>
        <CardTitle>About you</CardTitle>
        <BasicsForm athlete={athlete} athleteRef={athleteRef} countries={reference.countries} />
      </Card>
      {athlete.sports.map((profile) => (
        <Card key={profile.sport}>
          <CardTitle>{SPORT_LABELS[profile.sport]}</CardTitle>
          <SportForm
            sport={profile.sport}
            reference={sportReference(profile.sport)}
            profile={profile}
            athleteRef={athleteRef}
          />
        </Card>
      ))}
      {others.map((sport) => (
        <Card key={sport}>
          <details>
            <summary className="py-1 text-lg font-semibold">Do you also play {sport}?</summary>
            <p className="mt-1 mb-5 text-muted">
              Add a second sport to the same profile. Teams and statistics are kept apart.
            </p>
            <SportForm
              sport={sport}
              reference={sportReference(sport)}
              athleteRef={athleteRef}
              submitLabel={`Add ${sport}`}
            />
          </details>
        </Card>
      ))}
    </div>
  );
}
