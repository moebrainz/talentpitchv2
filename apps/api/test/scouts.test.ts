import type { AthleteCardDto, EvaluationNoteDto, Paged, ShortlistDto } from '@unboxtalent/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { JobsService } from '../src/jobs/jobs.service.js';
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
  purpose: 'ASSESSMENT',
  message: 'We would like to watch you play this month.',
});

describe('scout access', () => {
  it('stays closed until both identity and organisation are verified', async () => {
    const athlete = await world.athlete();
    const { publicId } = await world.publish(admin, athlete, 'VERIFIED_SCOUTS');
    const pending = await world.scout();
    const locked = [
      '/scouts/discover',
      '/shortlists',
      '/comparisons',
      '/evaluation-notes',
      '/scouts/overview',
      `/scouts/compare?sport=football&ids=${publicId}`,
    ];
    for (const path of locked)
      expect((await pending.call('get', path, undefined, 403)).body.code).toBe('SCOUT_NOT_VERIFIED');
    await pending.call('post', '/connections', request(publicId), 403);
    await pending.call('get', `/athletes/${publicId}`, undefined, 404);
    await athlete.call('get', '/scouts/discover', undefined, 403);
    await world.visitor().call('get', '/scouts/discover', undefined, 401);

    await world.prisma.scoutProfile.updateMany({
      where: { user: { email: pending.email } },
      data: { verification: 'VERIFIED', verifiedUntil: new Date(Date.now() + 1e9) },
    });
    await pending.call('get', '/scouts/discover', undefined, 403);
    expect((await world.profile(scout, publicId)).viewer.kind).toBe('SCOUT');
  });

  it('ends when the scout changes organisation, is suspended or reaches the expiry date', async () => {
    const mover = await world.verifiedScout(admin);
    await mover.get('/scouts/discover');
    await mover.ok('put', '/scouts/profile', {
      fullName: 'Sam Scout',
      jobTitle: 'Scout',
      countryId: world.nigeria.id,
      sports: ['football'],
      organisation: { name: 'Somewhere Bigger FC', type: 'CLUB', countryId: world.nigeria.id },
    });
    await mover.call('get', '/scouts/discover', undefined, 403);

    const suspended = await world.verifiedScout(admin);
    const { id } = await world.prisma.user.findUniqueOrThrow({ where: { email: suspended.email } });
    await admin.ok('patch', `/admin/users/${id}/status`, {
      status: 'SUSPENDED',
      reason: 'Asked a player for money.',
    });
    expect((await suspended.call('get', '/scouts/discover', undefined, 403)).body.code).toBe(
      'ACCOUNT_SUSPENDED',
    );
    await suspended.ok('post', '/reports', {
      subjectType: 'ACCOUNT',
      category: 'APPEAL',
      description: 'This was a misunderstanding.',
    });

    const lapsed = await world.verifiedScout(admin);
    await world.prisma.scoutProfile.updateMany({
      where: { user: { email: lapsed.email } },
      data: { verifiedUntil: new Date(Date.now() - 1000) },
    });
    await lapsed.call('get', '/scouts/discover', undefined, 403);
    await world.app.get(JobsService).expireScouts();
    expect((await lapsed.get<{ identityStatus: string }>('/scouts/profile')).identityStatus).toBe('EXPIRED');
  });
});

describe('discovery', () => {
  it('filters, paginates in a stable order and caps the page size', async () => {
    const names = ['Page One', 'Page Two', 'Page Three'];
    for (const name of names) await world.publish(admin, await world.athlete({ name, age: 21 }));
    const page = (number: number) =>
      scout.get<Paged<AthleteCardDto>>(`/scouts/discover?q=Page&pageSize=2&sort=name&page=${number}`);
    const [first, second] = [await page(1), await page(2)];
    expect(first.total).toBe(3);
    expect([...first.items, ...second.items].map((item) => item.displayName)).toEqual([
      'Page One',
      'Page Three',
      'Page Two',
    ]);
    await scout.call('get', '/scouts/discover?pageSize=1000', undefined, 400);

    const total = async (filter: string) =>
      (await scout.get<Paged<AthleteCardDto>>(`/scouts/discover?q=Page&${filter}`)).total;
    expect(await total('ageBand=U23&position=LW&foot=LEFT&minHeight=170')).toBe(3);
    expect(await total('ageBand=U20')).toBe(0);
    expect(await total('position=GK')).toBe(0);
    expect(await total('foot=RIGHT')).toBe(0);
    expect(await total('hasVideo=true')).toBe(0);
    expect(await total('verified=STATISTICS')).toBe(0);
  });

  it('shows visitors public profiles only', async () => {
    const athlete = await world.athlete({ name: 'Scouts Only' });
    const { publicId } = await world.publish(admin, athlete, 'VERIFIED_SCOUTS');
    expect((await world.visitor().get<Paged<AthleteCardDto>>(`/athletes?q=${publicId}`)).total).toBe(0);
    expect((await scout.get<Paged<AthleteCardDto>>(`/scouts/discover?q=${publicId}`)).total).toBe(1);
    await athlete.ok('put', '/athletes/me/privacy', { visibility: 'PRIVATE', hiddenFields: [] });
    expect((await scout.get<Paged<AthleteCardDto>>(`/scouts/discover?q=${publicId}`)).total).toBe(0);
  });
});

describe('shortlists, comparisons and notes', () => {
  it('are private to the scout, and drop athletes who go private', async () => {
    const athlete = await world.athlete();
    const { publicId } = await world.publish(admin, athlete);
    const { body } = await scout.call('post', '/shortlists', { name: 'Wingers' }, 201);
    await scout.ok('post', `/shortlists/${body.id}/athletes`, {
      athleteId: publicId,
      note: 'Good first touch',
    });
    expect((await scout.get<ShortlistDto>(`/shortlists/${body.id}`)).items[0]!.note).toBe('Good first touch');

    const rival = await world.verifiedScout(admin);
    await rival.call('get', `/shortlists/${body.id}`, undefined, 404);
    await rival.call('delete', `/shortlists/${body.id}`, undefined, 404);
    expect((await athlete.get<{ shortlistedCount: number }>('/athletes/me/activity')).shortlistedCount).toBe(
      1,
    );

    await athlete.ok('post', '/athletes/me/deactivate');
    expect(await scout.get<ShortlistDto>(`/shortlists/${body.id}`)).toMatchObject({
      items: [],
      unavailable: 1,
    });
  });

  it('compares only athletes of the same sport that the scout can see', async () => {
    const footballer = (await world.publish(admin, await world.athlete())).publicId;
    const baller = (await world.publish(admin, await world.athlete({ sport: 'basketball' }))).publicId;
    const profiles = await scout.get<{ publicId: string }[]>(
      `/scouts/compare?sport=football&ids=${footballer},${baller},UT-MISSING1`,
    );
    expect(profiles.map((profile) => profile.publicId)).toEqual([footballer]);
  });

  it('shares a note with the organisation only when asked to', async () => {
    const organisation = 'Shared Notes FC';
    const author = await world.verifiedScout(admin, organisation);
    const colleague = await world.verifiedScout(admin, organisation);
    const { publicId } = await world.publish(admin, await world.athlete());
    await author.ok('post', `/athletes/${publicId}/evaluation-notes`, { body: 'Only for me' });
    await author.ok('post', `/athletes/${publicId}/evaluation-notes`, {
      body: 'For the team',
      sharedWithOrganisation: true,
    });
    const read = async (client: Client) =>
      (await client.get<Paged<EvaluationNoteDto>>(`/evaluation-notes?athlete=${publicId}`)).items;
    expect(await read(author)).toHaveLength(2);
    const seen = await read(colleague);
    expect(seen.map((note) => note.body)).toEqual(['For the team']);
    expect(await read(scout)).toHaveLength(0);
    await colleague.call('patch', `/evaluation-notes/${seen[0]!.id}`, { body: 'Changed' }, 404);
    expect(JSON.stringify(await world.profile(world.visitor(), publicId))).not.toContain('For the team');
  });
});

describe('contact requests', () => {
  it('shares contact details only after an adult accepts', async () => {
    const athlete = await world.athlete();
    const { publicId } = await world.publish(admin, athlete);
    await scout.ok('post', '/connections', request(publicId));
    await scout.call('post', '/connections', request(publicId), 409);
    const [received] = await world.requests(athlete);
    expect(received).toMatchObject({
      status: 'PENDING',
      direction: 'RECEIVED',
      scoutContactEmail: null,
      actions: ['ACCEPT', 'DECLINE', 'REPORT'],
    });
    const outsider = await world.athlete();
    await outsider.call('patch', `/connections/${received!.id}`, { action: 'ACCEPT' }, 404);
    await scout.call('patch', `/connections/${received!.id}`, { action: 'ACCEPT' }, 409);

    await athlete.ok('patch', `/connections/${received!.id}`, {
      action: 'ACCEPT',
      shareEmail: true,
      message: 'Weekends are best.',
    });
    const sent = (await world.requests(scout)).find((item) => item.id === received!.id)!;
    expect(sent).toMatchObject({
      status: 'ACCEPTED',
      sharedContact: { email: athlete.email },
      responseMessage: 'Weekends are best.',
    });
    expect((await world.requests(athlete))[0]!.scoutContactEmail).toBe(scout.email);
    await athlete.call('patch', `/connections/${received!.id}`, { action: 'DECLINE' }, 409);
  });

  it('blocks a reported scout and opens a report', async () => {
    const athlete = await world.athlete();
    const { publicId } = await world.publish(admin, athlete);
    const bad = await world.verifiedScout(admin);
    await bad.ok('post', '/connections', request(publicId));
    const [item] = await world.requests(athlete);
    await athlete.ok('patch', `/connections/${item!.id}`, {
      action: 'REPORT',
      message: 'Asked for a registration fee.',
    });
    await bad.call('get', `/athletes/${publicId}`, undefined, 404);
    expect((await bad.get<Paged<AthleteCardDto>>(`/scouts/discover?q=${publicId}`)).total).toBe(0);
    await bad.call('post', '/connections', request(publicId), 404);
    const reports = await admin.get<Paged<{ description: string }>>('/admin/reports');
    expect(reports.items.some((report) => report.description === 'Asked for a registration fee.')).toBe(true);
  });

  it('expires unanswered requests', async () => {
    const athlete = await world.athlete();
    const { publicId } = await world.publish(admin, athlete);
    await scout.ok('post', '/connections', request(publicId));
    const [item] = await world.requests(athlete);
    await world.prisma.connectionRequest.update({
      where: { id: item!.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await athlete.call('patch', `/connections/${item!.id}`, { action: 'ACCEPT' }, 409);
    await world.app.get(JobsService).expireConnections();
    expect((await world.requests(athlete))[0]!.status).toBe('EXPIRED');
  });
});
