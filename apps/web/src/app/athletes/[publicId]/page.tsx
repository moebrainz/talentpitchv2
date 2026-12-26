import { AGE_BAND_LABELS, type AthleteProfileDto, SPORTS } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import { ProfileView } from '@/features/athletes/profile-view';
import { RecordView } from '@/features/athletes/record-view';
import { ScoutPanel } from '@/features/scout/scout-panel';
import { SportSwitch } from '@/features/site/sport-switch';
import { load } from '@/lib/api-server';
import type { SearchParams } from '@/lib/format';

type Props = { params: Promise<{ publicId: string }>; searchParams: SearchParams };
const getProfile = cache((id: string) => load<AthleteProfileDto>(`/athletes/${encodeURIComponent(id)}`));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await getProfile((await params).publicId);
  const position = profile.sports[0]?.primaryPosition?.name;
  return {
    title: profile.displayName,
    description: [position, AGE_BAND_LABELS[profile.ageBand], profile.region, profile.country]
      .filter(Boolean)
      .join(', '),
    // Search engines may list public profiles only, and never sample ones.
    robots: profile.viewer.kind === 'PUBLIC' && !profile.isSample ? undefined : { index: false },
  };
}

export default async function AthletePage({ params, searchParams }: Props) {
  const [{ publicId }, query] = await Promise.all([params, searchParams]);
  const profile = await getProfile(publicId);
  const sport =
    SPORTS.find(
      (entry) => entry === query.sport && profile.sports.some((played) => played.sport === entry),
    ) ?? profile.sports[0]!.sport;
  return (
    <>
      <RecordView publicId={profile.publicId} fromSearch={query.from === 'search'} />
      <ProfileView
        profile={profile}
        sport={sport}
        banner={
          profile.sports.length > 1 && (
            <div className="mb-6">
              <SportSwitch current={sport} href={(entry) => `/athletes/${publicId}?sport=${entry}`} />
            </div>
          )
        }
        aside={
          <>
            <ScoutPanel profile={profile} sport={sport} />
            <Link
              href={`/report?type=ATHLETE&id=${profile.publicId}`}
              className="inline-block py-2 text-sm font-medium text-muted underline underline-offset-4 hover:text-ink"
            >
              Report this profile
            </Link>
          </>
        }
      />
    </>
  );
}
