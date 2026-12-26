import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const site = process.env.SITE_URL ?? 'http://localhost:3000';
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/athlete/', '/guardian', '/scout', '/admin', '/account', '/onboarding', '/notifications', '/dashboard'] },
    sitemap: `${site}/sitemap.xml`,
  };
}
