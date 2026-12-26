import type { MetadataRoute } from 'next';

// The address is only known when the server runs, not when the image is built.
export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.SITE_URL ?? 'http://localhost:3000';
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
  ].map((path) => ({ url: site + path }));
}
