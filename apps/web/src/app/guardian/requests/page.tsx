import type { Metadata } from 'next';
import { GuardianPortal } from '@/features/guardian/portal';
import { Requests } from '@/features/connections/requests';
import { requireMe } from '@/lib/api-server';
import type { SearchParams } from '@/lib/format';

export const metadata: Metadata = { title: 'Contact requests' };

export default async function GuardianRequests({ searchParams }: { searchParams: SearchParams }) {
  const me = await requireMe('GUARDIAN');
  return (
    <GuardianPortal me={me}>
      <Requests
        direction="GUARDIAN"
        path="/guardian/requests"
        page={(await searchParams).page}
        empty="When a verified scout asks about a player you look after, you will see it here."
      >
        Nothing is shared with a scout unless you approve. Never send money, passports or travel documents
        because of a request.
      </Requests>
    </GuardianPortal>
  );
}
