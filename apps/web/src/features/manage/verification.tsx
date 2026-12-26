import {
  DECISION_REASON_LABELS,
  type VerificationCaseDto,
  VERIFICATION_TYPE_LABELS,
} from '@unboxtalent/shared';
import { Card, CardTitle, Empty, PageTitle, VerificationBadge } from '@/components/ui/basics';
import { formatDate } from '@/lib/format';
import { loadManaged, type Managed } from './athlete-sections';
import { SubmitVerification, type Verifiable } from './verification-form';

export function CaseList({ cases }: { cases: VerificationCaseDto[] }) {
  return (
    <ul className="divide-y divide-line">
      {cases.map((entry) => (
        <li key={entry.id} className="py-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-semibold">{VERIFICATION_TYPE_LABELS[entry.type]}</p>
              <p className="text-sm text-muted">
                {entry.subject}. Sent {formatDate(entry.submittedAt)}
                {entry.decidedAt && `, decided ${formatDate(entry.decidedAt)}`}
              </p>
            </div>
            <VerificationBadge status={entry.status} />
          </div>
          {(entry.reasonCode || entry.decisionNote) && entry.status !== 'VERIFIED' && (
            <p className="mt-2 rounded-control bg-wash p-3">
              {entry.reasonCode && <strong>{DECISION_REASON_LABELS[entry.reasonCode]}. </strong>}
              {entry.decisionNote}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

export async function VerificationSection({ athleteRef }: Managed) {
  const athlete = await loadManaged(athleteRef);
  const closed = (status: string) => !['PENDING', 'IN_REVIEW', 'VERIFIED'].includes(status);
  const options: Verifiable[] = [
    ...(closed(athlete.identityStatus)
      ? [{ type: 'ATHLETE_IDENTITY' as const, id: '', label: 'My identity' }]
      : []),
    ...athlete.career
      .filter((entry) => closed(entry.verification))
      .map((entry) => ({ type: 'TEAM_HISTORY' as const, id: entry.id, label: `Team: ${entry.teamName}` })),
    ...athlete.statistics
      .filter((entry) => closed(entry.verification))
      .map((entry) => ({
        type: 'STATISTICS' as const,
        id: entry.id,
        label: `Statistics: ${entry.competition}, ${entry.season}`,
      })),
    ...athlete.achievements
      .filter((entry) => closed(entry.verification))
      .map((entry) => ({ type: 'ACHIEVEMENT' as const, id: entry.id, label: `Achievement: ${entry.title}` })),
  ];
  return (
    <div className="space-y-6">
      <PageTitle title="Verification">
        Each check covers one thing. A verified season record says nothing about the rest of the profile, so
        submit what matters most.
      </PageTitle>
      <Card>
        <CardTitle>Submit something to be checked</CardTitle>
        {options.length ? (
          <SubmitVerification
            key={options.length}
            athleteRef={athleteRef}
            options={options}
            minor={athlete.isMinor}
          />
        ) : (
          <Empty title="Nothing left to submit">
            Add teams, statistics or achievements and you can have them checked here.
          </Empty>
        )}
      </Card>
      <Card>
        <CardTitle>What you have submitted</CardTitle>
        {athlete.verifications.length ? (
          <CaseList cases={athlete.verifications} />
        ) : (
          <Empty title="Nothing submitted yet" />
        )}
      </Card>
    </div>
  );
}
