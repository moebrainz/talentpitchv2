import type { AuditLogDto, Paged } from '@unboxtalent/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Client, World } from './harness.js';

let world: World;
let admin: Client;
let scout: Client;
beforeAll(async () => {
  world = await World.start();
  admin = await world.admin('SUPER');
  scout = await world.verifiedScout(admin);
});
afterAll(() => world.stop());

const request = (athleteId: string) => ({
  athleteId,
  purpose: 'TRIAL',
  message: 'We would like to discuss a trial with your family.',
});

describe('under-age athletes', () => {
  it('cannot publish without a guardian, who must own the invited email address', async () => {
    const minor = await world.athlete({ age: 15 });
    expect((await minor.call('post', '/athletes/me/publish', undefined, 409)).body.message).toContain(
      'guardian',
    );
    await minor.call(
      'post',
      '/guardians/invitations',
      { name: 'Me', email: minor.email, relationship: 'PARENT' },
      400,
    );

    const guardian = await world.signUp('GUARDIAN');
    await minor.ok('post', '/guardians/invitations', {
      name: 'Parent',
      email: guardian.email,
      relationship: 'PARENT',
    });
    const token = await world.token(guardian.email);
    const decision = `/guardians/invitations/decision?token=${token}`;
    const grant = { decision: 'GRANT', confirmResponsibility: true, confirmProcessing: true };
    const impostor = await world.signUp('GUARDIAN');
    expect(
      (await impostor.get<{ athleteName: string }>(`/guardians/invitations?token=${token}`)).athleteName,
    ).toBe('');
    await impostor.call('post', decision, grant, 403);
    await guardian.call('post', decision, { ...grant, confirmResponsibility: false }, 400);
    await guardian.ok('post', decision, grant);
    await guardian.call('post', decision, grant, 404);
    await minor.ok('post', '/athletes/me/publish');
  });

  it('are hidden from the public unless the guardian allows it', async () => {
    const minor = await world.athlete({ age: 16 });
    const guardian = await world.consent(minor);
    await minor.ok('patch', '/athletes/me', { city: 'Badagry' });
    const managed = await world.publish(admin, minor);
    expect(managed).toMatchObject({
      visibility: 'PUBLIC',
      effectiveVisibility: 'VERIFIED_SCOUTS',
      isMinor: true,
    });
    await world.visitor().call('get', `/athletes/${managed.publicId}`, undefined, 404);
    await world.profile(scout, managed.publicId);

    await minor.ok('put', '/athletes/me/privacy', { visibility: 'PUBLIC', hiddenFields: [] });
    await guardian.ok('put', `/guardians/athletes/${managed.publicId}/permissions`, {
      allowPublicProfile: true,
      allowConnectionRequests: false,
    });
    expect((await world.profile(world.visitor(), managed.publicId)).city).toBeNull();
    await minor.call(
      'put',
      `/guardians/athletes/${managed.publicId}/permissions`,
      { allowPublicProfile: true, allowConnectionRequests: true },
      403,
    );
  });

  it('are only contacted through their guardian', async () => {
    const minor = await world.athlete({ age: 14 });
    const guardian = await world.consent(minor);
    const { publicId } = await world.publish(admin, minor);
    expect((await world.profile(scout, publicId)).viewer.contact).toBe('NOT_AVAILABLE');
    expect((await scout.call('post', '/connections', request(publicId), 403)).body.code).toBe(
      'CONTACT_NOT_ALLOWED',
    );

    await guardian.ok('put', `/guardians/athletes/${publicId}/permissions`, {
      allowPublicProfile: false,
      allowConnectionRequests: true,
    });
    await scout.ok('post', '/connections', request(publicId));
    expect(await world.requests(minor)).toHaveLength(0);
    const [item] = await world.requests(guardian);
    expect(item).toMatchObject({ direction: 'GUARDIAN', guardianDecision: 'PENDING' });
    for (const action of ['ACCEPT', 'GUARDIAN_APPROVE'])
      await minor.call('patch', `/connections/${item!.id}`, { action }, 404);

    await guardian.ok('patch', `/connections/${item!.id}`, { action: 'GUARDIAN_APPROVE', shareEmail: true });
    const sent = (await world.requests(scout)).find((entry) => entry.id === item!.id)!;
    expect(sent.sharedContact!.email).toBe(guardian.email);
    const [seen] = await world.requests(minor);
    expect(seen).toMatchObject({
      status: 'ACCEPTED',
      sharedContact: null,
      scoutContactEmail: null,
      actions: ['REPORT'],
    });
    const messages = await world.prisma.emailOutbox.findMany({ where: { to: scout.email } });
    expect(JSON.stringify([sent, messages])).not.toContain(minor.email);
  });

  it('disappear at once when consent is withdrawn', async () => {
    const minor = await world.athlete({ age: 15 });
    const guardian = await world.consent(minor, { allowPublicProfile: true, allowConnectionRequests: true });
    const { publicId } = await world.publish(admin, minor);
    await guardian.ok('patch', `/athletes/${publicId}`, { bio: 'Edited by a parent.' });
    await scout.ok('post', '/connections', request(publicId));
    await guardian.ok('delete', `/guardians/athletes/${publicId}/consent`);
    for (const viewer of [scout, world.visitor()])
      await viewer.call('get', `/athletes/${publicId}`, undefined, 404);
    await guardian.call('patch', `/athletes/${publicId}`, { bio: 'Too late.' }, 404);
    await minor.call('post', '/athletes/me/publish', undefined, 409);
    const sent = (await world.requests(scout)).find((entry) => entry.athlete.publicId === publicId)!;
    expect(sent.status).toBe('DECLINED');
  });

  it('need consent as soon as a corrected birth date makes them a minor', async () => {
    const athlete = await world.athlete({ age: 19 });
    const { publicId } = await world.publish(admin, athlete);
    const dateOfBirth = `${new Date().getUTCFullYear() - 15}-01-01`;
    await athlete.ok('patch', '/athletes/me', { dateOfBirth, bio: 'Birth date is ignored here.' });
    expect((await world.manage(athlete)).isMinor).toBe(false);
    await admin.ok('put', `/admin/athletes/${publicId}/birth-date`, {
      dateOfBirth,
      reason: 'Birth certificate shows a different year.',
    });
    await scout.call('get', `/athletes/${publicId}`, undefined, 404);
  });
});

describe('administration', () => {
  it('gives each administrator only the powers they were granted', async () => {
    const routes: Record<string, string[]> = {
      SUPPORT: ['/admin/users', '/admin/reference/teams', '/admin/analytics.csv'],
      VERIFICATION: ['/admin/verifications'],
      MODERATION: ['/admin/users', '/admin/reports', '/admin/media'],
      SUPER: ['/admin/audit-logs', '/admin/settings'],
    };
    const all = [...new Set(Object.values(routes).flat())];
    for (const permission of ['SUPPORT', 'VERIFICATION', 'MODERATION'] as const) {
      const client = await world.admin(permission);
      await client.get('/admin/overview');
      for (const path of all)
        await client.call('get', path, undefined, routes[permission]!.includes(path) ? 200 : 403);
    }
    for (const path of all) await admin.call('get', path, undefined, 200);
    for (const outsider of [scout, world.visitor()]) {
      for (const path of all) expect([401, 403]).toContain((await outsider.call('get', path)).status);
    }
  });

  it('stops moderators acting on administrators or themselves', async () => {
    const moderator = await world.admin('MODERATION');
    const id = async (client: Client) =>
      (await world.prisma.user.findUniqueOrThrow({ where: { email: client.email } })).id;
    const body = { status: 'SUSPENDED', reason: 'Testing the limits.' };
    await moderator.call('patch', `/admin/users/${await id(admin)}/status`, body, 403);
    await moderator.call('patch', `/admin/users/${await id(moderator)}/status`, body, 403);
    await moderator.call(
      'put',
      `/admin/users/${await id(scout)}/permissions`,
      { permissions: ['SUPER'], reason: 'Escalation' },
      403,
    );
  });

  it('records who decided, when and why, and lets people try again', async () => {
    const athlete = await world.athlete();
    await athlete.ok('post', '/athletes/me/achievements', {
      sport: 'football',
      title: 'Player of the season',
      year: 2025,
    });
    const subjectId = (await world.manage(athlete)).achievements[0]!.id;
    const submission = { type: 'ACHIEVEMENT', subjectId, evidenceUrl: 'https://league.example/awards' };
    await athlete.ok('post', '/athletes/me/verifications', submission);
    await athlete.call('post', '/athletes/me/verifications', submission, 409);

    const open = await world.prisma.verificationCase.findFirstOrThrow({
      where: { achievementId: subjectId },
    });
    await admin.call(
      'patch',
      `/admin/verifications/${open.id}`,
      { decision: 'REJECT', reasonCode: 'EVIDENCE_UNCLEAR' },
      400,
    );
    await world.review(admin, 'ACHIEVEMENT', athlete, {
      decision: 'REQUEST_INFO',
      reasonCode: 'EVIDENCE_UNCLEAR',
      note: 'The link does not open.',
    });
    expect((await world.manage(athlete)).verifications[0]).toMatchObject({
      status: 'MORE_INFO_REQUIRED',
      decisionNote: 'The link does not open.',
    });
    await athlete.ok('post', '/athletes/me/verifications', submission);
    const id = await world.review(admin, 'ACHIEVEMENT', athlete, {
      decision: 'REJECT',
      reasonCode: 'SOURCE_NOT_TRUSTED',
      note: 'We cannot confirm this award.',
    });
    await admin.call(
      'patch',
      `/admin/verifications/${id}`,
      { decision: 'APPROVE', reasonCode: 'EVIDENCE_CONFIRMED' },
      409,
    );
    await athlete.ok('post', '/athletes/me/verifications', submission);

    const log = await admin.get<Paged<AuditLogDto>>(
      `/admin/audit-logs?entityId=${id}&action=verification.reject`,
    );
    expect(log.items[0]).toMatchObject({
      actor: 'Test GUARDIAN',
      metadata: { reasonCode: 'SOURCE_NOT_TRUSTED', to: 'REJECTED' },
    });
    expect(Date.parse(log.items[0]!.at)).toBeGreaterThan(0);
  });

  it('does not let a reviewer decide their own request', async () => {
    const reviewer = await world.athlete();
    const { id } = await world.prisma.user.findUniqueOrThrow({ where: { email: reviewer.email } });
    await world.prisma.userRole.create({ data: { userId: id, role: 'ADMIN' } });
    await world.prisma.adminGrant.create({ data: { userId: id, permission: 'VERIFICATION' } });
    await reviewer.ok('post', '/athletes/me/publish');
    const own = await world.prisma.verificationCase.findFirstOrThrow({ where: { submitterId: id } });
    await reviewer.call(
      'patch',
      `/admin/verifications/${own.id}`,
      { decision: 'APPROVE', reasonCode: 'OTHER' },
      403,
    );
  });

  it('takes reports from visitors and puts child safety first', async () => {
    const { publicId } = await world.publish(admin, await world.athlete());
    const visitor = world.visitor();
    const report = {
      subjectType: 'ATHLETE',
      subjectId: publicId,
      description: 'Something is wrong with this profile.',
    };
    await visitor.call('post', '/reports', { ...report, category: 'INACCURATE' }, 400);
    await visitor.ok('post', '/reports', { ...report, category: 'INACCURATE', email: 'v@example.com' });
    await visitor.ok('post', '/reports', { ...report, category: 'SAFEGUARDING', email: 'v@example.com' });
    const { items } = await admin.get<Paged<{ id: string; category: string }>>('/admin/reports');
    expect(items[0]!.category).toBe('SAFEGUARDING');
    await admin.call('patch', `/admin/reports/${items[0]!.id}`, { status: 'RESOLVED' }, 400);
    await admin.ok('patch', `/admin/reports/${items[0]!.id}`, {
      status: 'RESOLVED',
      note: 'Checked with the guardian.',
    });
  });

  it('manages reference data and policy settings', async () => {
    const competition = { name: 'Test Cup', sportId: 'football', level: 'STATE', active: true };
    await admin.ok('post', '/admin/reference/competitions', competition);
    await admin.call('post', '/admin/reference/competitions', competition, 409);
    await admin.call('post', '/admin/reference/unknown', competition, 400);
    const settings = await admin.get<Record<string, unknown>>('/admin/settings');
    await admin.call('put', '/admin/settings', { ...settings, minimumAge: 18, adultAge: 18 }, 400);
    await admin.ok('put', '/admin/settings', { ...settings, announcement: 'Trials safety week' });
    expect((await world.visitor().get<{ announcement: string }>('/reference')).announcement).toBe(
      'Trials safety week',
    );
    await admin.ok('put', '/admin/settings', settings);
  });
});
