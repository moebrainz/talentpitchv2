import { MODERATION_STATE_LABELS, videoEmbedUrl } from '@unboxtalent/shared';
import { Badge, Card, CardTitle, Empty, PageTitle, type Tone } from '@/components/ui/basics';
import { loadManaged, type Managed } from './athlete-sections';
import { DeleteRecord } from './record-forms';
import { PhotoDialog, VideoDialog } from './uploads';

const TONES: Record<string, Tone> = { PENDING: 'wait', APPROVED: 'good', REJECTED: 'bad' };

export async function MediaSection({ athleteRef }: Managed) {
  const athlete = await loadManaged(athleteRef);
  const videos = athlete.media.filter((item) => item.type === 'VIDEO');
  const photos = athlete.media.filter((item) => item.type === 'PHOTO');
  return (
    <div className="space-y-8">
      <PageTitle title="Videos and photos">
        A moderator checks everything before other people can see it.
      </PageTitle>
      <Card>
        <CardTitle
          action={<VideoDialog athleteRef={athleteRef} sports={athlete.sports.map((entry) => entry.sport)} />}
        >
          Highlight videos
        </CardTitle>
        {videos.length ? (
          <ul className="divide-y divide-line">
            {videos.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <a
                    href={videoEmbedUrl(item.video!)}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold underline underline-offset-4"
                  >
                    {item.title}
                  </a>
                  {item.moderationReason && (
                    <p className="text-sm text-danger-700">{item.moderationReason}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={TONES[item.moderation]}>{MODERATION_STATE_LABELS[item.moderation]}</Badge>
                  <DeleteRecord path={`/media/${item.id}`} what="video" />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="No videos yet">
            Short clips of real matches help scouts most. Say which player you are.
          </Empty>
        )}
      </Card>
      <Card>
        <CardTitle action={<PhotoDialog athleteRef={athleteRef} minor={athlete.isMinor} />}>Photos</CardTitle>
        {photos.length ? (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {photos.map((item) => (
              <li key={item.id} className="space-y-2">
                <img
                  src={item.thumbUrl!}
                  alt={item.title ?? 'Uploaded photo'}
                  width={480}
                  height={480}
                  loading="lazy"
                  className="aspect-square w-full rounded-control object-cover"
                />
                <p className="text-sm">
                  {item.purpose === 'PROFILE_PHOTO' ? 'Profile photo' : (item.title ?? 'Gallery')}
                </p>
                <Badge tone={TONES[item.moderation]}>{MODERATION_STATE_LABELS[item.moderation]}</Badge>
                {item.moderationReason && <p className="text-sm text-danger-700">{item.moderationReason}</p>}
                <DeleteRecord path={`/media/${item.id}`} what="photo" />
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="No photos yet">Start with a clear profile photo.</Empty>
        )}
      </Card>
    </div>
  );
}
