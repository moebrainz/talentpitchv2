import type { Metadata } from 'next';
import Link from 'next/link';
import { PageTitle } from '@/components/ui/basics';
import { GuardianCard } from '@/features/guardian/guardian-card';
import { loadManaged } from '@/features/manage/athlete-sections';
import { PrivacyCard } from '@/features/manage/privacy';

export const metadata: Metadata = { title: 'Privacy and guardian' };

export default async function AthleteAccount() {
  const athlete = await loadManaged('me');
  return (
    <div className="space-y-6">
      <PageTitle title={athlete.isMinor ? 'Privacy and guardian' : 'Privacy'}>
        To change your password or delete your account, open your{' '}
        <Link href="/account" className="font-semibold text-pitch-700 underline underline-offset-4">
          account page
        </Link>
        .
      </PageTitle>
      {athlete.isMinor && <GuardianCard guardian={athlete.guardian} />}
      <PrivacyCard athlete={athlete} athleteRef="me" />
    </div>
  );
}
