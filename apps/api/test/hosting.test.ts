import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { TestMessageDto } from '@unboxtalent/shared';
import { loadConfig } from '../src/config.js';
import { StorageService } from '../src/platform/storage.service.js';
import { PASSWORD, PNG, World } from './harness.js';

const production = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://example',
  AUTH_SECRET: 'a'.repeat(32),
  SIGNING_SECRET: 'b'.repeat(32),
};
const vercel = {
  ...production,
  VERCEL: '1',
  VERCEL_ENV: 'production',
  VERCEL_PROJECT_PRODUCTION_URL: 'site.example',
  VERCEL_URL: 'site-abc.example',
};

describe('settings', () => {
  it('takes the address and storage from Vercel', () => {
    expect(loadConfig({ ...vercel, TEST_MODE: 'true' })).toMatchObject({
      WEB_URL: 'https://site.example',
      STORAGE_DRIVER: 'database',
      TEST_MODE: true,
    });
    expect(loadConfig({ ...vercel, VERCEL_ENV: 'preview', TEST_MODE: 'true' }).WEB_URL).toBe(
      'https://site-abc.example',
    );
  });

  it('replaces values copied from a local .env file, and checks the build like the live site', () => {
    const copied = { NODE_ENV: 'development', WEB_URL: 'http://localhost:3000', STORAGE_DRIVER: 'local' };
    expect(loadConfig({ ...vercel, ...copied, TEST_MODE: 'true' })).toMatchObject({
      NODE_ENV: 'production',
      WEB_URL: 'https://site.example',
      STORAGE_DRIVER: 'database',
    });
    expect(() => loadConfig({ ...vercel, ...copied, TEST_MODE: 'false' })).toThrow('SMTP_URL');
  });

  it('still needs email in production unless test mode is chosen', () => {
    expect(() => loadConfig(vercel)).toThrow('SMTP_URL');
    expect(() => loadConfig({ ...vercel, TEST_MODE: 'true', SMTP_URL: 'smtp://mail' })).toThrow('TEST_MODE');
    const server = { ...production, WEB_URL: 'https://site.example', TEST_MODE: 'true' };
    expect(() => loadConfig({ ...server, STORAGE_DRIVER: 'local' })).toThrow('STORAGE_DRIVER');
  });
});

describe('a test site without email, disk or timers', () => {
  const secret = 'cron-secret-0123456789';
  let world: World;
  beforeAll(async () => {
    Object.assign(process.env, { TEST_MODE: 'true', STORAGE_DRIVER: 'database', CRON_SECRET: secret });
    world = await World.start();
  });
  afterAll(async () => {
    await world.stop();
    Object.assign(process.env, { TEST_MODE: 'false', STORAGE_DRIVER: 'local', CRON_SECRET: '' });
  });

  const join = async (role: string, email: string) => {
    const client = world.visitor();
    client.email = email;
    await client.ok('post', '/auth/register', {
      name: `Test ${role}`,
      email,
      password: PASSWORD,
      role,
      acceptTerms: true,
    });
    await client.ok('post', '/auth/login', { email, password: PASSWORD });
    return client;
  };

  it('lets people in without confirming, and shows messages to super administrators only', async () => {
    const person = await join('GUARDIAN', `mailbox-${process.pid}@example.com`);
    await person.ok('post', '/auth/forgot-password', { email: person.email });
    await person.call('get', '/admin/test-mailbox', undefined, 403);

    const { id } = await world.prisma.user.findUniqueOrThrow({ where: { email: person.email } });
    await world.prisma.userRole.create({ data: { userId: id, role: 'ADMIN' } });
    await world.prisma.adminGrant.create({ data: { userId: id, permission: 'SUPPORT' } });
    await person.call('get', '/admin/test-mailbox', undefined, 403);
    await world.prisma.adminGrant.create({ data: { userId: id, permission: 'SUPER' } });

    const [message] = await person.get<TestMessageDto[]>('/admin/test-mailbox');
    expect(message).toMatchObject({ to: person.email, subject: 'Reset your unboxtalent password' });
    const token = decodeURIComponent(/token=(\S+)/.exec(message!.body)![1]!);
    await person.ok('post', '/auth/reset-password', { token, password: 'a brand new password' });
  });

  it('keeps uploads in the database behind signed links', async () => {
    const storage = world.app.get(StorageService);
    await storage.put('photos/example.webp', PNG, 'image/webp');
    const link = (await storage.url('photos/example.webp')).replace('/api/v1', '');
    const visitor = world.visitor();
    expect((await visitor.call('get', link, undefined, 200)).body).toEqual(PNG);
    await visitor.call('get', `${link}x`, undefined, 404);
    await storage.remove(['photos/example.webp']);
    await visitor.call('get', link, undefined, 404);
  });

  it('runs the scheduled jobs only for a caller with the secret', async () => {
    const visitor = world.visitor();
    await visitor.call('get', '/jobs/run', undefined, 404);
    const agent = visitor['agent'];
    const run = (value: string) => agent.get('/api/v1/jobs/run').set('authorization', value);
    expect((await run('Bearer wrong')).status).toBe(404);
    expect((await run(`Bearer ${secret}`)).status).toBe(200);
  });
});
