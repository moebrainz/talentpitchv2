export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://unboxtalent:unboxtalent@localhost:5432/unboxtalent_test';

Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: TEST_DATABASE_URL,
  WEB_URL: 'http://localhost:3000',
  AUTH_SECRET: 'test-only-auth-secret-0123456789abcdef',
  SIGNING_SECRET: 'test-only-signing-secret-0123456789abc',
  LOG_LEVEL: 'silent',
  STORAGE_DRIVER: 'local',
  LOCAL_STORAGE_DIR: '.storage/test',
  TRUST_PROXY_HOPS: '1',
  RATE_LIMIT_FACTOR: process.env.RATE_LIMIT_FACTOR ?? '1000',
});
