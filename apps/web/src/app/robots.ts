import type { MetadataRoute } from 'next';

// The address is only known when the server runs, not when the image is built.
export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  const site = process.env.SITE_URL ?? 'http://localhost:3000';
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
    sitemap: `${site}/sitemap.xml`,
  };
}
