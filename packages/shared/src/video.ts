import type { VideoProvider } from './constants.js';

export interface ParsedVideo {
  provider: VideoProvider;
  id: string;
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID = /^\d{6,12}$/;

/** Accepts only links from supported providers and reduces them to a provider and an id. */
export function parseVideoUrl(input: string): ParsedVideo | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, '');
  const segments = url.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be') return youtube(segments[0]);
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (segments[0] === 'watch') return youtube(url.searchParams.get('v') ?? undefined);
    if (['embed', 'shorts', 'live'].includes(segments[0] ?? '')) return youtube(segments[1]);
    return null;
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = segments.find((segment) => VIMEO_ID.test(segment));
    return id ? { provider: 'VIMEO', id } : null;
  }
  return null;
}

function youtube(id: string | undefined): ParsedVideo | null {
  return id && YOUTUBE_ID.test(id) ? { provider: 'YOUTUBE', id } : null;
}

export function videoEmbedUrl({ provider, id }: ParsedVideo): string {
  return provider === 'YOUTUBE'
    ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`
    : `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1`;
}
