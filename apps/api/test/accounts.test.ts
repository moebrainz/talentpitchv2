import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { JobsService } from '../src/jobs/jobs.service.js';
import { PASSWORD, World } from './harness.js';

let world: World;
beforeAll(async () => (world = await World.start()));
afterAll(() => world.stop());

describe('accounts', () => {
  it('needs a confirmed email before signing in, and links work once', async () => {
    const client = world.visitor();
    const email = 'confirm@example.com';
    await client.ok('post', '/auth/register', {
      name: 'New Person',
      email,
      password: PASSWORD,
      role: 'ATHLETE',
      acceptTerms: true,
    });
    expect((await client.call('post', '/auth/login', { email, password: PASSWORD }, 403)).body.code).toBe(
      'EMAIL_NOT_VERIFIED',
    );
    await client.ok('post', '/auth/verify-email', { token: await world.token(email) });
    const login = await client.call('post', '/auth/login', { email, password: PASSWORD }, 200);
    expect(login.headers['set-cookie']?.[0]).toMatch(/HttpOnly/i);
    expect(login.headers['set-cookie']?.[0]).toMatch(/SameSite=Lax/i);
    expect(JSON.stringify(login.body)).not.toContain('token');
    await client.ok('post', '/auth/logout');
    await client.call('get', '/users/me', undefined, 401);
  });

  it('answers the same way whether or not an email is registered', async () => {
    const known = await world.signUp('SCOUT');
    const visitor = world.visitor();
    const form = { name: 'Copy Cat', password: 'another password', role: 'ATHLETE', acceptTerms: true };
    const taken = await visitor.call('post', '/auth/register', { ...form, email: known.email });
    const fresh = await visitor.call('post', '/auth/register', { ...form, email: 'fresh@example.com' });
    expect([taken.status, taken.body]).toEqual([fresh.status, fresh.body]);
    // The existing account keeps its password and role.
    await world.visitor().ok('post', '/auth/login', { email: known.email, password: PASSWORD });
    expect((await known.get<{ roles: string[] }>('/users/me')).roles).toEqual(['SCOUT']);
    for (const email of [known.email, 'nobody@example.com'])
      await visitor.call('post', '/auth/forgot-password', { email }, 202);
  });

  it('does not let anyone choose or change to a privileged role', async () => {
    const visitor = world.visitor();
    for (const role of ['ADMIN', 'ORG_REP']) {
      await visitor.call(
        'post',
        '/auth/register',
        { name: 'Sneaky', email: 'sneaky@example.com', password: PASSWORD, role, acceptTerms: true },
        400,
      );
    }
    const athlete = await world.signUp('ATHLETE');
    await athlete.ok('patch', '/users/me', {
      name: 'Still Me',
      roles: ['ADMIN'],
      role: 'ADMIN',
      status: 'ACTIVE',
    });
    expect((await athlete.get<{ roles: string[] }>('/users/me')).roles).toEqual(['ATHLETE']);
    await athlete.call('get', '/admin/overview', undefined, 403);
  });

  it('resets a password once and signs out other sessions', async () => {
    const client = await world.signUp('ATHLETE');
    await world.visitor().ok('post', '/auth/forgot-password', { email: client.email });
    const token = await world.token(client.email);
    const visitor = world.visitor();
    await visitor.ok('post', '/auth/reset-password', { token, password: 'a brand new password' });
    await visitor.call('post', '/auth/reset-password', { token, password: 'a second new password' }, 400);
    await client.call('get', '/users/me', undefined, 401);
    await visitor.call('post', '/auth/login', { email: client.email, password: PASSWORD }, 401);
    await visitor.ok('post', '/auth/login', { email: client.email, password: 'a brand new password' });
  });

  it('refuses writes that come from another site', async () => {
    const client = await world.signUp('ATHLETE');
    const agent = client['agent'] as {
      patch(path: string): { set(h: object): { send(b: object): Promise<{ status: number }> } };
    };
    const send = (headers: object) =>
      agent.patch('/api/v1/users/me').set(headers).send({ name: 'Changed Name' });
    expect((await send({ origin: 'https://evil.example' })).status).toBe(403);
    expect((await send({ 'sec-fetch-site': 'cross-site' })).status).toBe(403);
    expect((await send({ origin: 'http://localhost:3000' })).status).toBe(200);
    const otherAddress = { origin: 'https://deployment.example', 'sec-fetch-site': 'same-origin' };
    expect((await send(otherAddress)).status).toBe(200);
  });

  it('hides everything on a deletion request, then erases it after the grace period', async () => {
    const admin = await world.admin('SUPER');
    const athlete = await world.athlete();
    const { publicId } = await world.publish(admin, athlete);
    await athlete.call('delete', '/users/me', { password: 'wrong password' }, 400);
    await athlete.ok('delete', '/users/me', { password: PASSWORD });
    await world.visitor().call('get', `/athletes/${publicId}`, undefined, 404);
    expect((await athlete.call('patch', '/athletes/me', { bio: 'Edit' }, 403)).body.code).toBe(
      'ACCOUNT_CLOSING',
    );

    const jobs = world.app.get(JobsService);
    await jobs.purgeAccounts();
    const { id } = await world.prisma.user.findUniqueOrThrow({ where: { email: athlete.email } });
    await world.prisma.user.update({
      where: { id },
      data: { deletionRequestedAt: new Date(Date.now() - 31 * 86_400_000) },
    });
    await jobs.purgeAccounts();
    expect(await world.prisma.user.count({ where: { id } })).toBe(0);
    expect(await world.prisma.athlete.count({ where: { publicId } })).toBe(0);
    expect(await world.prisma.auditLog.count({ where: { entityId: id, action: 'user.purged' } })).toBe(1);
  });

  it('keeps the audit log append-only', async () => {
    await world.signUp('ATHLETE');
    await expect(world.prisma.auditLog.deleteMany()).rejects.toThrow(/append-only/);
    await expect(world.prisma.auditLog.updateMany({ data: { action: 'x' } })).rejects.toThrow(/append-only/);
  });
});
