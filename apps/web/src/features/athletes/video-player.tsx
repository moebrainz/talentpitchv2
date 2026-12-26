'use client';

import { type VideoDto, videoEmbedUrl } from '@unboxtalent/shared';
import { Play } from 'lucide-react';
import { useState } from 'react';
import { formatDate } from '@/lib/format';

/** Nothing loads from the video site until somebody presses play, which saves data and avoids tracking. */
export function VideoPlayer({
  video,
}: {
  video: Pick<VideoDto, 'provider' | 'providerId' | 'title'> & Partial<VideoDto>;
}) {
  const [playing, setPlaying] = useState(false);
  return (
    <figure>
      <div className="relative aspect-video overflow-hidden rounded-card bg-pitch-900 text-white">
        {playing ? (
          <iframe
            src={videoEmbedUrl({ provider: video.provider, id: video.providerId })}
            title={video.title}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-presentation"
            className="size-full"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="on-dark group grid size-full place-items-center"
            aria-label={`Play video: ${video.title}`}
          >
            {video.provider === 'YOUTUBE' && (
              <img
                src={`https://i.ytimg.com/vi/${video.providerId}/hqdefault.jpg`}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                className="absolute inset-0 size-full object-cover opacity-70"
              />
            )}
            <span className="relative grid size-16 place-items-center rounded-full bg-white text-pitch-900 transition-transform group-hover:scale-105">
              <Play aria-hidden className="ml-1 size-7 fill-current" />
            </span>
          </button>
        )}
      </div>
      <figcaption className="mt-2">
        <p className="font-semibold">{video.title}</p>
        <p className="text-sm text-muted">
          {[
            video.competitionName,
            video.eventDate && formatDate(video.eventDate),
            video.provider === 'YOUTUBE' ? 'YouTube' : 'Vimeo',
          ]
            .filter(Boolean)
            .join(', ')}
        </p>
        {video.description && <p className="mt-1 text-sm">{video.description}</p>}
      </figcaption>
    </figure>
  );
}
