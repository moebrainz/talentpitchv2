import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Client, PNG, World } from './harness.js';

let world: World;
let admin: Client;
beforeAll(async () => {
  world = await World.start();
  admin = await world.admin('SUPER');
});
afterAll(() => world.stop());

const team = (name: string, type = 'CLUB') => ({ name, type, countryId: world.nigeria.id });
const statistics = (values: object, sport: 'football' | 'basketball' = 'football') => ({
  sport,
  seasonId: world.reference.seasons[0]!.id,
  competitionId: world.sport(sport).competitions[0]!.id,
  team: team('Stat Rovers'),
  sourceType: 'SELF_REPORTED',
  values,
});

describe('athlete profiles', () => {
  it('goes from draft to published only after review, and never leaks private data', async () => {
    const athlete = await world.signUp('ATHLETE');
    await athlete.ok('post', '/athletes', {
      displayName: 'Step By Step',
      dateOfBirth: '2003-04-05',
      sport: 'football',
      countryId: world.nigeria.id,
    });
    const blocked = await athlete.call('post', '/athletes/me/publish', undefined, 409);
    expect(blocked.body.message).toContain('playing position');
    await athlete.ok('patch', '/athletes/me', {
      bio: 'A short biography.',
      regionId: world.nigeria.regions[0]!.id,
      city: 'Aba',
    });
    await athlete.ok('put', '/athletes/me/football-profile', {
      primaryPositionId: world.position('football', 'ST'),
      preferredFoot: 'RIGHT',
    });
    const draft = await world.manage(athlete);
    await world.visitor().call('get', `/athletes/${draft.publicId}`, undefined, 404);

    const { publicId } = await world.publish(admin, athlete);
    const response = await world.visitor().call('get', `/athletes/${publicId}`, undefined, 200);
    const text = JSON.stringify(response.body);
    expect(response.body.ageBand).toBe('SENIOR');
    expect(response.body.city).toBeNull();
    for (const secret of [
      '2003-04-05',
      'dateOfBirth',
      athlete.email,
      'Aba',
      'userId',
      'evidence',
      'guardian',
    ])
      expect(text).not.toContain(secret);
  });

  it('refuses people under the minimum age and future birth dates', async () => {
    const athlete = await world.signUp('ATHLETE');
    const form = { displayName: 'Too Young', sport: 'football', countryId: world.nigeria.id };
    const young = await athlete.call(
      'post',
      '/athletes',
      { ...form, dateOfBirth: `${new Date().getUTCFullYear() - 9}-01-01` },
      400,
    );
    expect(young.body.fieldErrors.dateOfBirth).toContain('at least 13');
    await athlete.call('post', '/athletes', { ...form, dateOfBirth: '2999-01-01' }, 400);
  });

  it('refuses contact details in public text', async () => {
    const athlete = await world.athlete();
    for (const bio of ['Call me on 0803 555 1234', 'me@example.com', 'https://wa.me/123']) {
      expect((await athlete.call('patch', '/athletes/me', { bio }, 400)).body.fieldErrors.bio).toContain(
        'cannot include',
      );
    }
  });

  it('keeps football and basketball apart', async () => {
    const athlete = await world.athlete({ sport: 'basketball' });
    await athlete.call(
      'put',
      '/athletes/me/basketball-profile',
      { primaryPositionId: world.position('football', 'ST') },
      400,
    );
    await athlete.call(
      'put',
      '/athletes/me/basketball-profile',
      { primaryPositionId: world.position('basketball', 'C'), preferredFoot: 'LEFT' },
      400,
    );
    expect(
      (await athlete.call('post', '/athletes/me/statistics', statistics({ goals: 3 }, 'basketball'), 400))
        .body.fieldErrors['values.goals'],
    ).toBeDefined();
    await athlete.call('post', '/athletes/me/statistics', statistics({ goals: 3 }), 400);
    await athlete.ok(
      'post',
      '/athletes/me/statistics',
      statistics({ points: 210, threePointPct: 36.5 }, 'basketball'),
    );
    const { publicId } = await world.publish(admin, athlete);
    const profile = await world.profile(world.visitor(), publicId);
    expect(profile.sports).toHaveLength(1);
    expect(profile.sports[0]).toMatchObject({ sport: 'basketball', preferredFoot: null, heightCm: 190 });
    expect(profile.statistics[0]).toMatchObject({
      sport: 'basketball',
      verification: 'NOT_SUBMITTED',
      sourceType: 'SELF_REPORTED',
    });
    expect(profile.statistics[0]!.season && profile.statistics[0]!.competition).toBeTruthy();

    const search = (sport: string) =>
      world.visitor().get<{ items: { publicId: string }[] }>(`/athletes?sport=${sport}&q=${publicId}`);
    expect((await search('basketball')).items).toHaveLength(1);
    expect((await search('football')).items).toHaveLength(0);
  });

  it('checks figures against their definitions and refuses duplicate records', async () => {
    const athlete = await world.athlete();
    for (const values of [{ goals: -1 }, { goals: 2.5 }, { goals: 9999 }, { invented: 1 }, {}]) {
      await athlete.call('post', '/athletes/me/statistics', statistics(values), 400);
    }
    await athlete.ok('post', '/athletes/me/statistics', statistics({ goals: 4 }));
    expect(
      (await athlete.call('post', '/athletes/me/statistics', statistics({ goals: 5 }), 409)).body.code,
    ).toBe('DUPLICATE_RECORD');
  });

  it('returns a verified record to self-reported when it is edited', async () => {
    const athlete = await world.athlete();
    await athlete.ok('post', '/athletes/me/statistics', statistics({ goals: 4 }));
    const id = (await world.manage(athlete)).statistics[0]!.id;
    await athlete.ok('post', '/athletes/me/verifications', {
      type: 'STATISTICS',
      subjectId: id,
      evidenceUrl: 'https://league.example/report',
    });
    await world.review(admin, 'STATISTICS', athlete);
    expect((await world.manage(athlete)).statistics[0]!.verification).toBe('VERIFIED');
    await athlete.ok('patch', `/athletes/me/statistics/${id}`, statistics({ goals: 40 }));
    const after = await world.manage(athlete);
    expect(after.statistics[0]).toMatchObject({ verification: 'NOT_SUBMITTED', reviewedAt: null });
    expect(after.verifications[0]!.status).toBe('EXPIRED');
  });

  it('stops one athlete touching another athlete’s records', async () => {
    const owner = await world.athlete();
    const other = await world.athlete();
    await owner.ok('post', '/athletes/me/statistics', statistics({ goals: 4 }));
    const managed = await world.manage(owner);
    const id = managed.statistics[0]!.id;
    await other.call('patch', `/athletes/me/statistics/${id}`, statistics({ goals: 1 }), 404);
    await other.call('delete', `/athletes/me/statistics/${id}`, undefined, 404);
    await other.call('get', `/athletes/${managed.publicId}/manage`, undefined, 404);
    await other.call('patch', `/athletes/${managed.publicId}`, { bio: 'Taken over' }, 404);
    await other.call(
      'post',
      '/athletes/me/verifications',
      { type: 'STATISTICS', subjectId: id, evidenceUrl: 'https://x.example' },
      404,
    );
  });

  it('hides chosen sections and never names a school', async () => {
    const athlete = await world.athlete();
    await athlete.ok('post', '/athletes/me/team-history', {
      sport: 'football',
      team: team('Secret Grammar School', 'SCHOOL'),
      startDate: '2024-01-01',
    });
    const { publicId } = await world.publish(admin, athlete);
    const shown = await world.profile(world.visitor(), publicId);
    expect(shown.career[0]!.teamName).toBe('School team');
    await athlete.ok('put', '/athletes/me/privacy', {
      visibility: 'PUBLIC',
      hiddenFields: ['height', 'careerHistory', 'region'],
    });
    const hidden = await world.profile(world.visitor(), publicId);
    expect(hidden).toMatchObject({ career: [], region: null });
    expect(hidden.sports[0]!.heightCm).toBeNull();

    const scout = await world.verifiedScout(admin);
    const find = async (filter: string) =>
      (await scout.get<{ total: number }>(`/scouts/discover?q=${publicId}&${filter}`)).total;
    expect(await find('')).toBe(1);
    expect(await find('minHeight=170')).toBe(0);
    expect(await find(`region=${world.nigeria.regions.find((r) => r.name === 'Lagos')!.id}`)).toBe(0);
    expect(await find('team=grammar')).toBe(0);
  });

  it('counts one view per visitor per day', async () => {
    const athlete = await world.athlete();
    const { publicId } = await world.publish(admin, athlete);
    const visitor = world.visitor();
    await visitor.ok('post', `/athletes/${publicId}/views?from=search`);
    await visitor.ok('post', `/athletes/${publicId}/views`);
    const activity = await athlete.get<{ totalViews: number; views: unknown[] }>('/athletes/me/activity');
    expect(activity.totalViews).toBe(1);
    expect(activity.views).toHaveLength(30);
  });
});

describe('media', () => {
  it('re-encodes photos, strips location data and waits for review', async () => {
    const athlete = await world.athlete();
    const { publicId } = await world.publish(admin, athlete);
    const photo = await sharp({ create: { width: 900, height: 600, channels: 3, background: '#0b5a3c' } })
      .withExif({ IFD0: { Make: 'SecretCam' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '6/1 27/1 0/1' } })
      .jpeg()
      .toBuffer();
    const fields = { purpose: 'PROFILE_PHOTO', rightsConfirmed: 'true' };
    expect(
      (await athlete.upload('/athletes/me/photos', photo, 'me.jpg', { purpose: 'PROFILE_PHOTO' })).status,
    ).toBe(400);
    expect((await athlete.upload('/athletes/me/photos', photo, 'me.jpg', fields)).status).toBe(201);
    expect((await world.profile(world.visitor(), publicId)).photoUrl).toBeNull();

    const asset = (await world.manage(athlete)).media[0]!;
    await admin.ok('patch', `/admin/media/${asset.id}`, { state: 'APPROVED' });
    const url = (await world.profile(world.visitor(), publicId)).photoUrl!;
    const file = await world.visitor().call('get', url.replace('/api/v1', ''), undefined, 200);
    expect(file.headers['content-type']).toBe('image/webp');
    const metadata = await sharp(file.body as Buffer).metadata();
    expect(metadata.exif).toBeUndefined();
    await world.visitor().call('get', url.replace('/api/v1', '').replace(/s=./, 's=_'), undefined, 404);
  });

  it('refuses files that are not what they claim to be', async () => {
    const athlete = await world.athlete();
    const fields = { purpose: 'GALLERY', rightsConfirmed: 'true' };
    const html = Buffer.from('<html><script>alert(1)</script></html>');
    expect((await athlete.upload('/athletes/me/photos', html, 'photo.jpg', fields)).status).toBe(400);
    expect(
      (
        await athlete.upload(
          '/athletes/me/photos',
          Buffer.concat([PNG.subarray(0, 40), html]),
          'photo.png',
          fields,
        )
      ).status,
    ).toBe(400);
    expect(
      (await athlete.upload('/athletes/me/photos', Buffer.alloc(9 * 1024 * 1024), 'photo.png', fields))
        .status,
    ).toBe(413);
    expect((await athlete.upload('/media/evidence', html, 'doc.pdf')).status).toBe(400);
  });

  it('accepts video links from supported providers only', async () => {
    const athlete = await world.athlete();
    const video = { sport: 'football', title: 'Cup final goals', rightsConfirmed: true };
    await athlete.call(
      'post',
      '/athletes/me/videos',
      { ...video, url: 'https://evil.example/watch?v=dQw4w9WgXcQ' },
      400,
    );
    await athlete.ok('post', '/athletes/me/videos', { ...video, url: 'https://youtu.be/dQw4w9WgXcQ' });
    await athlete.call(
      'post',
      '/athletes/me/videos',
      { ...video, url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
      400,
    );
    expect((await world.manage(athlete)).media[0]).toMatchObject({
      moderation: 'PENDING',
      video: { provider: 'YOUTUBE', id: 'dQw4w9WgXcQ' },
    });
  });

  it('keeps evidence private to its owner', async () => {
    const owner = await world.athlete();
    const other = await world.athlete();
    const { body } = await owner.upload('/media/evidence', PNG, 'passport.png');
    await other.call(
      'post',
      '/athletes/me/verifications',
      { type: 'ATHLETE_IDENTITY', evidenceIds: [body.id] },
      400,
    );
    await other.call('delete', `/media/${body.id}`, undefined, 404);
    await owner.ok('post', '/athletes/me/verifications', {
      type: 'ATHLETE_IDENTITY',
      evidenceIds: [body.id],
    });
    expect(JSON.stringify(await world.manage(owner))).not.toContain('evidence/');
    await owner.call('delete', `/media/${body.id}`, undefined, 409);
  });
});
