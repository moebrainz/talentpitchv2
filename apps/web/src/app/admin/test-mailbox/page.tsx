import type { TestMessageDto } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import { Empty, PageTitle } from '@/components/ui/basics';
import { requireAdmin } from '@/features/admin/access';
import { load } from '@/lib/api-server';
import { formatDateTime } from '@/lib/format';

export const metadata: Metadata = { title: 'Test mailbox' };

export default async function TestMailbox() {
  await requireAdmin('SUPER');
  const messages = await load<TestMessageDto[]>('/admin/test-mailbox');
  return (
    <>
      <PageTitle title="Test mailbox">
        This test site sends no email. The newest 50 messages it would have sent are here, with working links.
        Copy a link into a private window to use it as the person it was meant for.
      </PageTitle>
      {messages.length ? (
        <ul className="space-y-4">
          {messages.map((message) => (
            <li key={message.id} className="rounded-card border border-line bg-white p-4">
              <h2 className="font-semibold">{message.subject}</h2>
              <p className="text-sm text-muted">
                To {message.to}, {formatDateTime(message.createdAt)}
              </p>
              <p className="mt-3 text-sm whitespace-pre-line wrap-anywhere">
                {message.body.split(/(https?:\/\/\S+)/).map((part, index) =>
                  index % 2 ? (
                    <a key={index} href={part} className="text-pitch-700 underline underline-offset-4">
                      {part}
                    </a>
                  ) : (
                    part
                  ),
                )}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No messages yet" />
      )}
    </>
  );
}
