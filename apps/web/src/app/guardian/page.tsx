import { ATHLETE_STATUS_LABELS, type GuardianAthleteDto } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import { Alert, Badge, Card, Empty, PageTitle } from '@/components/ui/basics';
import { ButtonLink } from '@/components/ui/button';
import { Portrait } from '@/features/athletes/athlete-card';
import { GuardianPortal } from '@/features/guardian/portal';
import { load, requireMe } from '@/lib/api-server';
import { plural } from '@/lib/format';

export const metadata: Metadata = { title: 'Guardian' };

export default async function GuardianHome() {
  const me = await requireMe('GUARDIAN');
  const athletes = await load<GuardianAthleteDto[]>('/guardians/athletes');
  const pending = athletes.reduce((sum, athlete) => sum + athlete.pendingRequests, 0);
  return (
    <GuardianPortal me={me}>
      <PageTitle title="Players you look after">
        You decide who can see each profile and whether scouts may ask to make contact.
      </PageTitle>
      {pending > 0 && (
        <div className="mb-6">
          <Alert
            tone="wait"
            title={`${plural(pending, 'contact request')} waiting for you`}
            action={
              <ButtonLink size="sm" href="/guardian/requests">
                Review requests
              </ButtonLink>
            }
          />
        </div>
      )}
      {athletes.length ? (
        <ul className="grid gap-4 xl:grid-cols-2">
          {athletes.map((athlete) => (
            <li key={athlete.publicId}>
              <Card>
                <div className="flex gap-4">
                  <Portrait name={athlete.displayName} url={athlete.photoUrl} />
                  <div className="min-w-0">
                    <h2 className="text-xl wrap-break-word">{athlete.displayName}</h2>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Badge tone={athlete.status === 'PUBLISHED' ? 'good' : 'plain'}>
                        {ATHLETE_STATUS_LABELS[athlete.status]}
                      </Badge>
                      <Badge>
                        {athlete.link.allowPublicProfile ? 'Public profile allowed' : 'Verified scouts only'}
                      </Badge>
                      <Badge>
                        {athlete.link.allowConnectionRequests
                          ? 'Contact requests allowed'
                          : 'No contact requests'}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap gap-3">
                  <ButtonLink href={`/guardian/athletes/${athlete.publicId}`}>Open profile</ButtonLink>
                  <ButtonLink variant="secondary" href={`/guardian/athletes/${athlete.publicId}/privacy`}>
                    Consent and privacy
                  </ButtonLink>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No players yet">
          A player adds you by entering your email on their own account. Open the link in the email we send
          you, signed in with the same address. Players manage their own profile once they are adults.
        </Empty>
      )}
    </GuardianPortal>
  );
}
