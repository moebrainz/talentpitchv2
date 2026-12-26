import type { Metadata } from 'next';
import { Requests } from '@/features/connections/requests';
import type { SearchParams } from '@/lib/format';

export const metadata: Metadata = { title: 'Contact requests' };

export default async function AthleteRequests({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Requests
      direction="RECEIVED"
      path="/athlete/requests"
      page={(await searchParams).page}
      empty="When a verified scout asks to make contact, you will see it here."
    >
      You decide whether to answer. If you are under age, your guardian decides, and you see a request once
      they approve it.
    </Requests>
  );
}
