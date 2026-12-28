const vercelHost =
  process.env.VERCEL_ENV === 'production'
    ? process.env.VERCEL_PROJECT_PRODUCTION_URL
    : (process.env.VERCEL_BRANCH_URL ?? process.env.VERCEL_URL);

/** Public address of this site. Vercel supplies its own when SITE_URL is not set. Server only. */
export const siteUrl =
  vercelHost && (process.env.SITE_URL ?? 'http://localhost').startsWith('http://localhost')
    ? `https://${vercelHost}`
    : process.env.SITE_URL || 'http://localhost:3000';

/** True on a test site: no email is sent, and new accounts work straight away. Server only. */
export const testMode = process.env.TEST_MODE === 'true';
