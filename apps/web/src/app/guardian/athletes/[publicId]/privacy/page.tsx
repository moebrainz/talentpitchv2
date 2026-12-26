import type { Metadata } from 'next';
import { PageTitle } from '@/components/ui/basics';
import { PermissionsCard } from '@/features/guardian/guardian-forms';
import { type GuardianPage, loadManaged } from '@/features/manage/athlete-sections';
import { PrivacyCard } from '@/features/manage/privacy';

export const metadata: Metadata = { title: 'Consent and privacy' };

export default async function GuardianPrivacy({ params }: GuardianPage) {
  const athlete = await loadManaged((await params).publicId);
  return (
    <div className="space-y-6">
      <PageTitle title="Consent and privacy" />
      <PrivacyCard athlete={athlete} athleteRef={athlete.publicId} />
      {athlete.guardian && (
        <PermissionsCard publicId={athlete.publicId} name={athlete.displayName} link={athlete.guardian} />
      )}
    </div>
  );
}
