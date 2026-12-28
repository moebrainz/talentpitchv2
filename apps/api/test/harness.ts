import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type {
  AthleteProfileDto,
  ConnectionDto,
  ManagedAthleteDto,
  ReferenceDto,
  Role,
  SportId,
} from '@unboxtalent/shared';
import { latestBirthDateForAge } from '@unboxtalent/shared';
import request from 'supertest';
import { expect } from 'vitest';
import { createApp } from '../src/create-app.js';
import { seedReference } from '../src/cli/seed-reference.js';
import { isoDay } from '../src/common/util.js';
import { loadConfig } from '../src/config.js';
import { PrismaService } from '../src/prisma.js';

export const PASSWORD = 'correct horse battery';
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

/** One person using the API, with their own cookie jar. */
export class Client {
  private readonly agent;
  email = '';
  constructor(app: NestExpressApplication) {
    this.agent = request.agent(app.getHttpServer());
  }
  async call(method: Method, path: string, body?: object, expected?: number) {
    const response = await this.agent[method](`/api/v1${path}`).send(body);
    if (expected !== undefined)
      expect(response.status, `${method} ${path}: ${JSON.stringify(response.body)}`).toBe(expected);
    return response;
  }
  async get<T>(path: string): Promise<T> {
    return (await this.call('get', path, undefined, 200)).body as T;
  }
  async ok(method: Method, path: string, body?: object): Promise<void> {
    const response = await this.call(method, path, body);
    expect(response.status, `${method} ${path}: ${JSON.stringify(response.body)}`).toBeLessThan(300);
  }
  upload(path: string, file: Buffer, name: string, fields: Record<string, string> = {}) {
    return this.agent.post(`/api/v1${path}`).field(fields).attach('file', file, name);
  }
}

export class World {
  private constructor(
    readonly app: NestExpressApplication,
    readonly prisma: PrismaService,
    readonly reference: ReferenceDto,
  ) {}
  private static count = 0;

  static async start(): Promise<World> {
    const app = await createApp(loadConfig());
    await app.init();
    const prisma = app.get(PrismaService);
    await seedReference(prisma);
    const { body } = await request(app.getHttpServer()).get('/api/v1/reference');
    return new World(app, prisma, body as ReferenceDto);
  }
  stop = () => this.app.close();
  visitor = () => new Client(this.app);

  get nigeria() {
    return this.reference.countries.find((country) => country.code === 'NG')!;
  }
  sport(id: SportId) {
    return this.reference.sports.find((sport) => sport.id === id)!;
  }
  position(sport: SportId, code: string) {
    return this.sport(sport).positions.find((position) => position.code === code)!.id;
  }

  /** The one-time token in the newest message to an address. */
  async token(email: string): Promise<string> {
    const message = await this.prisma.emailOutbox.findFirstOrThrow({
      where: { to: email, body: { contains: 'token=' } },
      orderBy: { createdAt: 'desc' },
    });
    return decodeURIComponent(/token=(\S+)/.exec(message.body!)![1]!);
  }

  async signUp(
    role: Role,
    email = `${role.toLowerCase()}-${process.pid}-${World.count++}@example.com`,
  ): Promise<Client> {
    const client = this.visitor();
    client.email = email;
    await client.ok('post', '/auth/register', {
      name: `Test ${role}`,
      email,
      password: PASSWORD,
      role,
      acceptTerms: true,
    });
    await client.ok('post', '/auth/verify-email', { token: await this.token(email) });
    await client.ok('post', '/auth/login', { email, password: PASSWORD });
    return client;
  }

  async admin(...permissions: ('SUPPORT' | 'VERIFICATION' | 'MODERATION' | 'SUPER')[]): Promise<Client> {
    const client = await this.signUp('GUARDIAN');
    const { id } = await this.prisma.user.findUniqueOrThrow({ where: { email: client.email } });
    await this.prisma.userRole.create({ data: { userId: id, role: 'ADMIN' } });
    await this.prisma.adminGrant.createMany({
      data: permissions.map((permission) => ({ userId: id, permission })),
    });
    return client;
  }

  async athlete({ age = 20, sport = 'football' as SportId, name = 'Ada Test' } = {}): Promise<Client> {
    const client = await this.signUp('ATHLETE');
    await client.ok('post', '/athletes', {
      displayName: name,
      dateOfBirth: isoDay(latestBirthDateForAge(age)),
      sport,
      countryId: this.nigeria.id,
      regionId: this.nigeria.regions.find((region) => region.name === 'Lagos')!.id,
    });
    await client.ok('patch', '/athletes/me', { bio: 'Quick, direct and happy on either side.' });
    if (sport === 'football') {
      await client.ok('put', '/athletes/me/football-profile', {
        primaryPositionId: this.position('football', 'LW'),
        preferredFoot: 'LEFT',
        heightCm: 175,
      });
    } else {
      await client.ok('put', '/athletes/me/basketball-profile', {
        primaryPositionId: this.position('basketball', 'PG'),
        heightCm: 190,
        shootingHand: 'RIGHT',
      });
    }
    return client;
  }

  manage = (client: Client) => client.get<ManagedAthleteDto>('/athletes/me/manage');

  async consent(
    athlete: Client,
    options: { allowPublicProfile?: boolean; allowConnectionRequests?: boolean } = {},
  ): Promise<Client> {
    const guardian = await this.signUp('GUARDIAN');
    await athlete.ok('post', '/guardians/invitations', {
      name: 'Parent',
      email: guardian.email,
      relationship: 'PARENT',
    });
    const token = await this.token(guardian.email);
    await guardian.ok('post', `/guardians/invitations/decision?token=${token}`, {
      decision: 'GRANT',
      confirmResponsibility: true,
      confirmProcessing: true,
      ...options,
    });
    return guardian;
  }

  async review(
    admin: Client,
    type: string,
    subject: { email: string },
    decision: object = { decision: 'APPROVE', reasonCode: 'EVIDENCE_CONFIRMED' },
  ): Promise<string> {
    const row = await this.prisma.verificationCase.findFirstOrThrow({
      where: {
        type: type as never,
        submitter: { email: subject.email },
        status: { in: ['PENDING', 'IN_REVIEW'] },
      },
    });
    await admin.ok('patch', `/admin/verifications/${row.id}`, decision);
    return row.id;
  }

  async publish(admin: Client, athlete: Client, visibility = 'PUBLIC'): Promise<ManagedAthleteDto> {
    await athlete.ok('put', '/athletes/me/privacy', { visibility, hiddenFields: ['city'] });
    await athlete.ok('post', '/athletes/me/publish');
    await this.review(admin, 'PROFILE_PUBLICATION', athlete);
    return this.manage(athlete);
  }

  async scout(organisation = `Org ${World.count++} ${process.pid}`): Promise<Client> {
    const client = await this.signUp('SCOUT');
    await client.ok('post', '/scouts/profile', {
      fullName: 'Sam Scout',
      jobTitle: 'Scout',
      countryId: this.nigeria.id,
      sports: ['football'],
      organisation: { name: organisation, type: 'CLUB', countryId: this.nigeria.id },
    });
    return client;
  }

  async verifiedScout(admin: Client, organisation?: string): Promise<Client> {
    const client = await this.scout(organisation);
    const { body } = await client.upload('/media/evidence', PNG, 'id.png');
    await client.ok('post', '/scouts/verification', { evidenceIds: [(body as { id: string }).id] });
    await this.review(admin, 'SCOUT_IDENTITY', client);
    const pending = await this.prisma.verificationCase.count({
      where: { type: 'ORGANISATION', submitter: { email: client.email }, status: 'PENDING' },
    });
    if (pending) await this.review(admin, 'ORGANISATION', client);
    return client;
  }

  profile = (viewer: Client, publicId: string) => viewer.get<AthleteProfileDto>(`/athletes/${publicId}`);
  requests = async (client: Client) => (await client.get<{ items: ConnectionDto[] }>('/connections')).items;
}
export { PNG };
