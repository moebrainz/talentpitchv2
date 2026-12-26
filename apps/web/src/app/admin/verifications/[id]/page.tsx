import {
  type AdminVerificationDetailDto,
  DECISION_REASON_LABELS,
  VERIFICATION_STATUS_LABELS,
  VERIFICATION_TYPE_LABELS,
} from '@unboxtalent/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Alert, Card, CardTitle, Facts, PageTitle, VerificationBadge } from '@/components/ui/basics';
import { requireAdmin } from '@/features/admin/access';
import { DecisionForm } from '@/features/admin/admin-forms';
import { load } from '@/lib/api-server';
import { formatDateTime } from '@/lib/format';

export const metadata: Metadata = { title: 'Verification request' };
const link = 'font-semibold text-pitch-700 underline underline-offset-4 wrap-anywhere';

export default async function Verification({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin('VERIFICATION');
  const item = await load<AdminVerificationDetailDto>(
    `/admin/verifications/${encodeURIComponent((await params).id)}`,
  );
  return (
    <>
      <p className="mb-4 text-sm">
        <Link href="/admin/verifications" className={link}>
          All requests
        </Link>
      </p>
      <PageTitle
        title={VERIFICATION_TYPE_LABELS[item.type]}
        action={<VerificationBadge status={item.status} />}
      >
        {item.subject}. Sent by {item.submittedBy}, {formatDateTime(item.submittedAt)}
      </PageTitle>
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card>
            <CardTitle
              action={
                item.athletePublicId && (
                  <Link href={`/admin/athletes/${item.athletePublicId}`} className={link}>
                    Open profile
                  </Link>
                )
              }
            >
              What they claim
            </CardTitle>
            <Facts items={item.facts} />
            {item.note && (
              <div className="mt-5 border-t border-line pt-4">
                <p className="text-sm text-muted">Their note</p>
                <p className="whitespace-pre-line">{item.note}</p>
              </div>
            )}
          </Card>
          <Card>
            <CardTitle>Evidence</CardTitle>
            {item.evidence.length || item.evidenceUrl ? (
              <ul className="space-y-3">
                {item.evidence.map((file) => (
                  <li key={file.id}>
                    <a href={file.url} target="_blank" rel="noreferrer" className={link}>
                      {file.name}
                    </a>{' '}
                    <span className="text-sm text-muted">
                      {file.mime === 'application/pdf' ? 'PDF' : 'Image'}
                    </span>
                  </li>
                ))}
                {item.evidenceUrl && (
                  <li>
                    <a href={item.evidenceUrl} target="_blank" rel="noreferrer nofollow" className={link}>
                      {item.evidenceUrl}
                    </a>{' '}
                    <span className="text-sm text-muted">
                      Outside website. Check the address before you open it.
                    </span>
                  </li>
                )}
              </ul>
            ) : (
              <p className="text-muted">
                No documents. Profile publication is a check of the profile itself.
              </p>
            )}
            <p className="mt-4 text-sm text-muted">
              File links stop working within two hours. Files are not scanned for viruses, so open them in the
              browser and do not save copies.
            </p>
          </Card>
          <Card>
            <CardTitle>History</CardTitle>
            <ol className="space-y-4">
              {item.events.map((event, index) => (
                <li key={index}>
                  <p>
                    <strong>{VERIFICATION_STATUS_LABELS[event.to]}</strong>{' '}
                    <span className="text-muted">
                      by {event.actor}, {formatDateTime(event.at)}
                    </span>
                  </p>
                  {(event.reasonCode || event.note) && (
                    <p className="text-sm">
                      {[event.reasonCode && DECISION_REASON_LABELS[event.reasonCode], event.note]
                        .filter(Boolean)
                        .join('. ')}
                    </p>
                  )}
                </li>
              ))}
            </ol>
            {item.internalNote && (
              <div className="mt-5 rounded-control bg-wash p-3.5">
                <p className="text-sm text-muted">Internal note</p>
                <p className="whitespace-pre-line">{item.internalNote}</p>
              </div>
            )}
          </Card>
        </div>
        <Card>
          <CardTitle>Your decision</CardTitle>
          {item.decisions.length ? (
            <DecisionForm key={item.status} id={item.id} decisions={item.decisions} />
          ) : (
            <Alert title="Nothing to decide">
              This request is closed, or you sent it yourself. Another reviewer has to handle your own
              requests.
            </Alert>
          )}
        </Card>
      </div>
    </>
  );
}
