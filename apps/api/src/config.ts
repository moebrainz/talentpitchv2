import { z } from 'zod';

const blankToUndefined = (value: unknown) => (value === '' ? undefined : value);
const optionalString = z.preprocess(blankToUndefined, z.string().optional());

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
    STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
    LOCAL_STORAGE_DIR: z.string().default('.storage'),
    S3_BUCKET: optionalString,
    S3_REGION: z.string().default('auto'),
    S3_ENDPOINT: optionalString,
    S3_ACCESS_KEY_ID: optionalString,
    S3_SECRET_ACCESS_KEY: optionalString,
    SENTRY_DSN: optionalString,
    /** Multiplies every rate limit. Only for automated tests; refused in production. */
    RATE_LIMIT_FACTOR: z.coerce.number().min(1).default(1),
  })
  .superRefine((env, ctx) => {
    const fail = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    if (env.STORAGE_DRIVER === 's3' && !env.S3_BUCKET)
      fail('S3_BUCKET', 'Required when STORAGE_DRIVER is s3');
    if (env.NODE_ENV !== 'production') return;
    if (!env.SMTP_URL) fail('SMTP_URL', 'Required in production');
    if (env.STORAGE_DRIVER !== 's3') fail('STORAGE_DRIVER', 'Must be s3 in production');
    if (!env.WEB_URL.startsWith('https://')) fail('WEB_URL', 'Must use https in production');
    if (env.RATE_LIMIT_FACTOR !== 1) fail('RATE_LIMIT_FACTOR', 'Must be 1 in production');
    if (env.AUTH_SECRET === env.SIGNING_SECRET) fail('SIGNING_SECRET', 'Must differ from AUTH_SECRET');
  });

export type Config = z.output<typeof envSchema>;
export const CONFIG = Symbol('CONFIG');

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const lines = result.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`);
  }
  return result.data;
}
