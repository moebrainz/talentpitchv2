import {
  CONNECTION_PURPOSE_LABELS,
  CONNECTION_STATUS_LABELS,
  type ConnectionDto,
  type ConnectionStatus,
  type Paged,
} from '@unboxtalent/shared';
import { BadgeCheck } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge, Card, Empty, PageTitle, type Tone } from '@/components/ui/basics';
import { Pagination } from '@/components/ui/pagination';
import { load } from '@/lib/api-server';
import { formatDate, toQuery } from '@/lib/format';
import { RequestActions } from './request-actions';

const TONES: Record<ConnectionStatus, Tone> = {
  PENDING: 'wait',
  ACCEPTED: 'good',
  DECLINED: 'plain',
  WITHDRAWN: 'plain',
  EXPIRED: 'plain',
  REPORTED: 'bad',
};
const emailLink = 'font-semibold text-pitch-700 underline underline-offset-4 wrap-break-word';

function Contact({ request }: { request: ConnectionDto }) {
  if (request.status !== 'ACCEPTED') return null;
  const { sharedContact, scoutContactEmail, direction, scout } = request;
  if (direction === 'SENT') {
    return sharedContact ? (
      <p>
        Contact {sharedContact.label}:{' '}
        <a href={`mailto:${sharedContact.email}`} className={emailLink}>
          {sharedContact.email}
        </a>
      </p>
    ) : (
      <p>They accepted without sharing an email address. They have yours and can write to you.</p>
    );
  }
  return scoutContactEmail ? (
    <p>
      Contact {scout.fullName}:{' '}
      <a href={`mailto:${scoutContactEmail}`} className={emailLink}>
        {scoutContactEmail}
      </a>
      {sharedContact && `. They can see ${sharedContact.email}.`}
    </p>
  ) : (
    <p>Your guardian is handling this contact.</p>
  );
}

function Request({ request }: { request: ConnectionDto }) {
  const { scout, athlete, direction } = request;
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg">
            {direction === 'SENT' ? (
              <Link href={`/athletes/${athlete.publicId}`} className="hover:underline">
                {athlete.displayName}
              </Link>
            ) : (
              `${scout.fullName}, ${scout.organisation}`
            )}
          </h2>
          <p className="text-muted">
            {direction === 'SENT' ? '' : `${scout.jobTitle}. `}
            {direction === 'GUARDIAN' && `About ${athlete.displayName}. `}
            Sent {formatDate(request.createdAt)}
            {request.status === 'PENDING' && `, open until ${formatDate(request.expiresAt)}`}
          </p>
          {direction !== 'SENT' && (
            <div className="mt-2 flex flex-wrap gap-2">
              {scout.identityVerified && (
                <Badge tone="good" icon={BadgeCheck}>
                  Identity verified
                </Badge>
              )}
              {scout.organisationVerified && (
                <Badge tone="good" icon={BadgeCheck}>
                  Organisation verified
                </Badge>
              )}
              <Badge>{scout.publicId}</Badge>
            </div>
          )}
        </div>
        <Badge tone={TONES[request.status]}>
          {request.status === 'PENDING' && request.guardianDecision === 'PENDING'
            ? 'Waiting for the guardian'
            : CONNECTION_STATUS_LABELS[request.status]}
        </Badge>
      </div>
      <p className="mt-4 font-medium">{CONNECTION_PURPOSE_LABELS[request.purpose]}</p>
      <p className="mt-1 max-w-prose whitespace-pre-line">{request.message}</p>
      {(request.responseMessage || request.status === 'ACCEPTED') && (
        <div className="mt-4 space-y-1 rounded-control bg-wash p-3.5">
          {request.responseMessage && (
            <p className="whitespace-pre-line">Answer: {request.responseMessage}</p>
          )}
          <Contact request={request} />
        </div>
      )}
      {request.actions.length > 0 && <RequestActions request={request} />}
    </Card>
  );
}

export async function Requests({
  direction,
  path,
  page,
  empty,
  children,
}: {
  direction: ConnectionDto['direction'];
  path: string;
  page: unknown;
  empty: string;
  children: ReactNode;
}) {
  const result = await load<Paged<ConnectionDto>>(
    `/connections${toQuery({ direction, page: typeof page === 'string' ? page : undefined })}`,
  );
  return (
    <>
      <PageTitle title="Contact requests">{children}</PageTitle>
      {result.items.length ? (
        <ul className="space-y-4">
          {result.items.map((request) => (
            <li key={request.id}>
              <Request request={request} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No requests yet">{empty}</Empty>
      )}
      <Pagination {...result} path={path} params={{}} />
    </>
  );
}
