import type { NotificationDto, Paged } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Empty, PageTitle } from '@/components/ui/basics';
import { ActionButton } from '@/components/ui/dialog';
import { Pagination } from '@/components/ui/pagination';
import { load, requireMe } from '@/lib/api-server';
import { formatDateTime, type SearchParams, toQuery } from '@/lib/format';

export const metadata: Metadata = { title: 'Notifications' };

export default async function Notifications({ searchParams }: { searchParams: SearchParams }) {
  await requireMe();
  const { page } = await searchParams;
  const result = await load<Paged<NotificationDto>>(`/users/me/notifications${toQuery({ page })}`);
  return (
    <div className="wrap max-w-3xl py-10">
      <PageTitle
        title="Notifications"
        action={
          result.items.some((item) => !item.read) && (
            <ActionButton variant="secondary" size="sm" path="/users/me/notifications/read">
              Mark all as read
            </ActionButton>
          )
        }
      />
      {result.items.length ? (
        <ul className="divide-y divide-line border-y border-line">
          {result.items.map((item) => (
            <li key={item.id} className="relative py-4">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg">
                  {item.href ? (
                    <Link href={item.href} className="after:absolute after:inset-0 hover:underline">
                      {item.title}
                    </Link>
                  ) : (
                    item.title
                  )}
                </h2>
                {!item.read && <Badge tone="info">New</Badge>}
              </div>
              <p className="mt-0.5">{item.body}</p>
              <p className="mt-1 text-sm text-muted">{formatDateTime(item.createdAt)}</p>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="Nothing yet">Decisions, contact requests and account messages will appear here.</Empty>
      )}
      <Pagination {...result} path="/notifications" params={{}} />
    </div>
  );
}
