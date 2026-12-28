import {
  CONSENT_STATUS_LABELS,
  GUARDIAN_RELATIONSHIP_LABELS,
  type GuardianLinkDto,
} from '@unboxtalent/shared';
import { Badge, Card, CardTitle, Facts } from '@/components/ui/basics';
import { testMode } from '@/lib/site';
import { InviteGuardianForm } from './guardian-forms';

export function GuardianCard({ guardian }: { guardian: GuardianLinkDto | null }) {
  const status = guardian?.status;
  return (
    <Card>
      <CardTitle
        action={
          status && (
            <Badge tone={status === 'GRANTED' ? 'good' : status === 'PENDING' ? 'wait' : 'bad'}>
              {CONSENT_STATUS_LABELS[status]}
            </Badge>
          )
        }
      >
        Parent or guardian
      </CardTitle>
      <p className="mb-5 max-w-prose text-muted">
        Because you are under age, a parent or guardian has to agree before anyone can see your profile.
        Contact requests go to them, not to you.
      </p>
      {guardian && (status === 'GRANTED' || status === 'PENDING') && (
        <Facts
          items={[
            { label: 'Name', value: guardian.name },
            { label: 'Email', value: guardian.email },
            { label: 'Relationship', value: GUARDIAN_RELATIONSHIP_LABELS[guardian.relationship] },
            ...(status === 'GRANTED'
              ? [
                  { label: 'Public profile', value: guardian.allowPublicProfile ? 'Allowed' : 'Not allowed' },
                  {
                    label: 'Contact requests',
                    value: guardian.allowConnectionRequests
                      ? 'Allowed, through your guardian'
                      : 'Not allowed',
                  },
                ]
              : []),
          ]}
        />
      )}
      {status === 'PENDING' && testMode && (
        <p className="mt-4 max-w-prose text-muted">
          This test site sends no email. An administrator can open the invitation under Test mailbox.
        </p>
      )}
      {status === 'PENDING' ? (
        <details className="mt-5">
          <summary className="py-2 font-semibold text-pitch-700">
            Send the invitation again or change the details
          </summary>
          <div className="mt-3">
            <InviteGuardianForm guardian={guardian} />
          </div>
        </details>
      ) : (
        status !== 'GRANTED' && <InviteGuardianForm guardian={null} />
      )}
    </Card>
  );
}
