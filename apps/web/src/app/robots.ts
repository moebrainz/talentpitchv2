import type { MetadataRoute } from 'next';
import { siteUrl, testMode } from '@/lib/site';

// The address is only known when the server runs, not when the image is built.
export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  if (testMode) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/athlete/',
        '/guardian',
        '/scout',
        '/admin',
        '/account',
        '/onboarding',
        '/notifications',
        '/dashboard',
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
