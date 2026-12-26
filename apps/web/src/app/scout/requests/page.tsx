import type { Metadata } from 'next';
import { Requests } from '@/features/connections/requests';
import type { SearchParams } from '@/lib/format';

export const metadata: Metadata = { title: 'Contact requests' };

export default async function ScoutRequests({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Requests
      direction="SENT"
      path="/scout/requests"
      page={(await searchParams).page}
      empty="Open a player’s profile and choose Request contact."
    >
      For players who are under age, a parent or guardian answers.
    </Requests>
  );
}
