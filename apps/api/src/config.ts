import { z } from 'zod';

const blankToUndefined = (value: unknown) => (value === '' ? undefined : value);
const optionalString = z.preprocess(blankToUndefined, z.string().optional());

/**
 * Vercel tells the app its own address and gives it no lasting disk, so the settings that follow from that do not
 * have to be entered by hand. Values copied from a local .env file, which cannot work there, are replaced.
 */
function withVercelDefaults(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  if (!env.VERCEL) return env;
  const host =
    env.VERCEL_ENV === 'production'
      ? env.VERCEL_PROJECT_PRODUCTION_URL
      : (env.VERCEL_BRANCH_URL ?? env.VERCEL_URL);
  const ownAddress = env.WEB_URL && !env.WEB_URL.startsWith('http://localhost') ? env.WEB_URL : undefined;
  const ownStorage = env.STORAGE_DRIVER !== 'local' ? env.STORAGE_DRIVER : undefined;
  return {
    ...env,
    // The build has no NODE_ENV. Without this it would accept settings that the live API then refuses.
    NODE_ENV: 'production',
    WEB_URL: ownAddress || (host && `https://${host}`),
    STORAGE_DRIVER: ownStorage || 'database',
  };
}

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().default(4000),
    DATABASE_URL: z.string().min(1),
    WEB_URL: z.url().transform((value) => value.replace(/\/+$/, '')),
    AUTH_SECRET: z.string().min(32),
    SIGNING_SECRET: z.string().min(32),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(1),
    LOG_LEVEL: z.enum(['silent', 'debug', 'info', 'warn', 'error']).default('info'),
    SMTP_URL: optionalString,
    EMAIL_FROM: z.string().default('unboxtalent <no-reply@example.com>'),
    /** "database" keeps files in PostgreSQL. It suits a small test site that has no object storage. */
    STORAGE_DRIVER: z.enum(['local', 's3', 'database']).default('local'),
    LOCAL_STORAGE_DIR: z.string().default('.storage'),
    S3_BUCKET: optionalString,
    S3_REGION: z.string().default('auto'),
    S3_ENDPOINT: optionalString,
    S3_ACCESS_KEY_ID: optionalString,
    S3_SECRET_ACCESS_KEY: optionalString,
    /**
     * For trying the product out with invented people. Nothing is emailed: new accounts count as confirmed, and
     * super administrators can read every message, with its links, in the admin area.
     */
    TEST_MODE: z.preprocess(
      blankToUndefined,
      z
        .enum(['true', 'false'])
        .default('false')
        .transform((value) => value === 'true'),
    ),
    /** Lets a scheduler outside the app start the hourly jobs. Without it that address is closed. */
    CRON_SECRET: z.preprocess(blankToUndefined, z.string().min(16).optional()),
    SENTRY_DSN: optionalString,
    /** Multiplies every rate limit. Only for automated tests; refused in production. */
    RATE_LIMIT_FACTOR: z.coerce.number().min(1).default(1),
  })
  .superRefine((env, ctx) => {
    const fail = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    if (env.STORAGE_DRIVER === 's3' && !env.S3_BUCKET)
      fail('S3_BUCKET', 'Required when STORAGE_DRIVER is s3');
    if (env.TEST_MODE && env.SMTP_URL) fail('TEST_MODE', 'Must be off when SMTP_URL is set');
    if (env.NODE_ENV !== 'production') return;
    if (!env.SMTP_URL && !env.TEST_MODE) fail('SMTP_URL', 'Required in production, unless TEST_MODE is true');
    if (env.STORAGE_DRIVER === 'local') fail('STORAGE_DRIVER', 'Must be s3 or database in production');
    if (!env.WEB_URL.startsWith('https://')) fail('WEB_URL', 'Must use https in production');
    if (env.RATE_LIMIT_FACTOR !== 1) fail('RATE_LIMIT_FACTOR', 'Must be 1 in production');
    if (env.AUTH_SECRET === env.SIGNING_SECRET) fail('SIGNING_SECRET', 'Must differ from AUTH_SECRET');
  });

export type Config = z.output<typeof envSchema>;
export const CONFIG = Symbol('CONFIG');

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = envSchema.safeParse(withVercelDefaults(env));
  if (!result.success) {
    const lines = result.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`);
  }
  return result.data;
}
