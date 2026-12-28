import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

// The address is only known when the server runs, not when the image is built.
export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    '',
    '/football',
    '/basketball',
    '/discover',
    '/how-it-works',
    '/about',
    '/help',
    '/safeguarding',
    '/privacy',
    '/terms',
  ].map((path) => ({ url: siteUrl + path }));
}
