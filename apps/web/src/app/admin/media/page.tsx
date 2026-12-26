import { type AdminMediaDto, MODERATION_STATE_LABELS, type Paged, videoEmbedUrl } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import { Badge, Card, Empty, PageTitle, Time } from '@/components/ui/basics';
import { SelectField } from '@/components/ui/form';
import { Pagination } from '@/components/ui/pagination';
import { requireAdmin } from '@/features/admin/access';
import { ModerateMedia } from '@/features/admin/admin-forms';
import { FilterBar, one } from '@/features/admin/filter-bar';
import { load } from '@/lib/api-server';
import { type SearchParams, toOptions, toQuery } from '@/lib/format';

export const metadata: Metadata = { title: 'Photos and videos' };

export default async function Media({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin('MODERATION');
  const params = await searchParams;
  const media = await load<Paged<AdminMediaDto>>(`/admin/media${toQuery(params)}`);
  return (
    <>
      <PageTitle title="Photos and videos">
        Look for other children, phone numbers, school names and anything that is not sport.
      </PageTitle>
      <FilterBar key={toQuery(params)} path="/admin/media">
        <SelectField
          name="state"
          label="Status"
          placeholder={null}
          options={toOptions(MODERATION_STATE_LABELS)}
          defaultValue={one(params.state) || 'PENDING'}
        />
      </FilterBar>
      {media.items.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {media.items.map((item) => {
            const title = item.title ?? (item.purpose === 'PROFILE_PHOTO' ? 'Profile photo' : 'Photo');
            return (
              <li key={item.id}>
                <Card className="space-y-3 p-4 sm:p-4">
                  {item.video ? (
                    <iframe
                      src={videoEmbedUrl(item.video)}
                      title={title}
                      loading="lazy"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                      className="aspect-video w-full rounded-control border-0 bg-ink"
                    />
                  ) : (
                    <a href={item.url!} target="_blank" rel="noreferrer">
                      <img
                        src={item.url!}
                        alt={`${title}, uploaded for ${item.athlete?.displayName ?? 'an athlete'}`}
                        loading="lazy"
                        className="aspect-video w-full rounded-control bg-wash object-contain"
                      />
                    </a>
                  )}
                  <div>
                    <p className="font-semibold wrap-break-word">{title}</p>
                    <p className="text-sm text-muted">
                      {item.athlete?.displayName}, <Time value={item.createdAt} />
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {item.athlete?.isMinor && <Badge tone="wait">Under age</Badge>}
                    {item.moderation !== 'PENDING' && (
                      <Badge>{MODERATION_STATE_LABELS[item.moderation]}</Badge>
                    )}
                  </div>
                  {item.moderationReason && <p className="text-sm">{item.moderationReason}</p>}
                  <ModerateMedia id={item.id} title={title} />
                </Card>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty title="Nothing to review" />
      )}
      <Pagination {...media} path="/admin/media" params={params} />
    </>
  );
}
