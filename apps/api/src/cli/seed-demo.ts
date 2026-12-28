import 'reflect-metadata';
import { randomBytes } from 'node:crypto';
import type { AgeBand, Role, SportId } from '@unboxtalent/shared';
import { AGE_BAND_RANGES, CONSENT_VERSION, latestBirthDateForAge } from '@unboxtalent/shared';
import { AthletesService } from '../athletes/athletes.service.js';
import { AUTH, type Auth } from '../auth/better-auth.js';
import { daysFromNow, normalizeName, publicId } from '../common/util.js';
import { CONFIG, type Config } from '../config.js';
import { PrismaService } from '../prisma.js';
import { SetupError, withApp } from './context.js';
import { seedReference } from './seed-reference.js';

/**
 * Invented people and teams for development and demonstrations. Every profile is flagged as a sample and is
 * labelled that way wherever it appears.
 */
interface Sample {
  name: string;
  sport: SportId;
  band: AgeBand;
  state: string;
  positions: string[];
  height: number;
  side: 'LEFT' | 'RIGHT' | 'BOTH';
  team: string;
  level: string;
  bio: string;
  stats: Record<string, number>;
  verified?: boolean;
  featured?: boolean;
}

const f = (sample: Omit<Sample, 'sport'>): Sample => ({ ...sample, sport: 'football' });
const b = (sample: Omit<Sample, 'sport'>): Sample => ({ ...sample, sport: 'basketball' });
const SAMPLES: Sample[] = [
  f({
    name: 'Tobi Sample-Ade',
    band: 'U20',
    state: 'Lagos',
    positions: ['LW', 'ST'],
    height: 176,
    side: 'RIGHT',
    team: 'Lagoon Rovers (sample)',
    level: 'State football league',
    bio: 'Left winger who likes to come inside on the right foot. Played every state league match last season.',
    stats: { appearances: 22, minutes: 1810, goals: 9, assists: 7 },
    verified: true,
    featured: true,
  }),
  f({
    name: 'Chidera Sample-Okeke',
    band: 'U23',
    state: 'Enugu',
    positions: ['CB', 'DM'],
    height: 188,
    side: 'RIGHT',
    team: 'Coal City Athletic (sample)',
    level: 'Nigeria Nationwide League One',
    bio: 'Centre back, comfortable stepping into midfield. Captain for the last two seasons.',
    stats: { appearances: 28, minutes: 2520, goals: 3, tackles: 61, interceptions: 48 },
    verified: true,
    featured: true,
  }),
  f({
    name: 'Musa Sample-Bello',
    band: 'U20',
    state: 'Kano',
    positions: ['DM', 'CM'],
    height: 180,
    side: 'LEFT',
    team: 'Pillar Youth (sample)',
    level: 'Academy or youth league',
    bio: 'Left-footed midfielder who sits in front of the back four and keeps the ball moving.',
    stats: { appearances: 18, minutes: 1440, assists: 5, interceptions: 37 },
    featured: true,
  }),
  f({
    name: 'Ese Sample-Oghene',
    band: 'SENIOR',
    state: 'Delta',
    positions: ['GK'],
    height: 191,
    side: 'RIGHT',
    team: 'Warri Harbour (sample)',
    level: 'Nigeria National League',
    bio: 'Goalkeeper with four seasons of senior football. Strong on crosses.',
    stats: { appearances: 31, minutes: 2790, cleanSheets: 13, saves: 102 },
    verified: true,
    featured: true,
  }),
  f({
    name: 'Ibrahim Sample-Yusuf',
    band: 'U23',
    state: 'Kaduna',
    positions: ['ST', 'AM'],
    height: 183,
    side: 'BOTH',
    team: 'Crocodile City (sample)',
    level: 'State football league',
    bio: 'Striker who scores with either foot and presses from the front.',
    stats: { appearances: 24, minutes: 1980, goals: 17, assists: 4 },
  }),
  f({
    name: 'Dami Sample-Afolabi',
    band: 'U20',
    state: 'Oyo',
    positions: ['RB', 'RM'],
    height: 174,
    side: 'RIGHT',
    team: 'Ibadan Hills (sample)',
    level: 'Academy or youth league',
    bio: 'Attacking right back. Also plays further forward on the right.',
    stats: { appearances: 20, minutes: 1700, assists: 8, tackles: 33 },
  }),
  f({
    name: 'Kelechi Sample-Nwosu',
    band: 'U23',
    state: 'Imo',
    positions: ['AM', 'CM'],
    height: 172,
    side: 'LEFT',
    team: 'Heartland Colts (sample)',
    level: 'Nigeria Nationwide League One',
    bio: 'Attacking midfielder who takes set pieces.',
    stats: { appearances: 26, minutes: 2100, goals: 6, assists: 12 },
    verified: true,
  }),
  f({
    name: 'Blessing Sample-Udo',
    band: 'U23',
    state: 'Akwa Ibom',
    positions: ['RW', 'ST'],
    height: 168,
    side: 'LEFT',
    team: 'Uyo Stars (sample)',
    level: 'Nigeria Women Football League',
    bio: 'Right winger who cuts in on the left foot.',
    stats: { appearances: 21, minutes: 1650, goals: 8, assists: 6 },
  }),
  f({
    name: 'Segun Sample-Balogun',
    band: 'SENIOR',
    state: 'Ogun',
    positions: ['CM'],
    height: 178,
    side: 'RIGHT',
    team: 'Abeokuta Rock (sample)',
    level: 'State football league',
    bio: 'Box-to-box midfielder, available for assessment on weekends.',
    stats: { appearances: 19, minutes: 1530, goals: 4, assists: 3 },
  }),
  f({
    name: 'Amina Sample-Garba',
    band: 'U20',
    state: 'Federal Capital Territory',
    positions: ['LB', 'LM'],
    height: 165,
    side: 'LEFT',
    team: 'Capital Queens (sample)',
    level: 'Academy or youth league',
    bio: 'Left back who joined her first academy three years ago.',
    stats: { appearances: 17, minutes: 1390, assists: 4, tackles: 29 },
  }),
  f({
    name: 'Junior Sample-Eze',
    band: 'U17',
    state: 'Lagos',
    positions: ['ST'],
    height: 175,
    side: 'RIGHT',
    team: 'Lagoon Rovers (sample)',
    level: 'Academy or youth league',
    bio: 'Young striker in his second academy season.',
    stats: { appearances: 15, minutes: 980, goals: 11 },
  }),
  b({
    name: 'Zainab Sample-Lawal',
    band: 'U23',
    state: 'Lagos',
    positions: ['PG'],
    height: 171,
    side: 'RIGHT',
    team: 'Lagos Tides (sample)',
    level: 'State basketball league',
    bio: 'Point guard who runs the offence and defends full court.',
    stats: { appearances: 24, minutes: 690, points: 288, assists: 141, steals: 52, threePointPct: 34.5 },
    verified: true,
    featured: true,
  }),
  b({
    name: 'Emeka Sample-Obi',
    band: 'U20',
    state: 'Anambra',
    positions: ['C', 'PF'],
    height: 206,
    side: 'RIGHT',
    team: 'Onitsha Towers (sample)',
    level: 'Academy or youth league',
    bio: 'Centre still growing into his frame. Protects the rim.',
    stats: { appearances: 20, minutes: 540, points: 212, rebounds: 187, blocks: 44, fieldGoalPct: 57 },
    featured: true,
  }),
  b({
    name: 'Tari Sample-Briggs',
    band: 'U23',
    state: 'Rivers',
    positions: ['SF', 'SG'],
    height: 196,
    side: 'LEFT',
    team: 'Port City Hoops (sample)',
    level: 'National Division One (basketball)',
    bio: 'Left-handed wing who shoots off the catch.',
    stats: { appearances: 27, minutes: 810, points: 401, rebounds: 122, threePointPct: 38.2 },
    verified: true,
    featured: true,
  }),
  b({
    name: 'Halima Sample-Danjuma',
    band: 'SENIOR',
    state: 'Plateau',
    positions: ['PF'],
    height: 185,
    side: 'RIGHT',
    team: 'Jos Highlanders (sample)',
    level: 'National Division One (basketball)',
    bio: 'Power forward with international youth experience.',
    stats: { appearances: 25, minutes: 720, points: 310, rebounds: 206 },
  }),
];

await withApp(async (app) => {
  const config = app.get<Config>(CONFIG);
  if (config.NODE_ENV === 'production' && !config.TEST_MODE)
    throw new SetupError('Sample data is not allowed in production, unless TEST_MODE is true.');
  const prisma = app.get(PrismaService);
  const auth = app.get<Auth>(AUTH);
  const athletes = app.get(AthletesService);
  await seedReference(prisma);
  // Every step below can be repeated, so a run that was interrupted is finished by the next one.
  if ((await prisma.athlete.count({ where: { isSample: true } })) >= SAMPLES.length) {
    console.log('Sample data is already there.');
    return;
  }
  const password = process.env.DEMO_PASSWORD ?? randomBytes(9).toString('base64url');
  const passwordHash = await (await auth.$context).password.hash(password);
  const account = async (name: string, email: string, role: Role) => {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      // Left by an earlier run, or registered by somebody else. Either way only this password may open it.
      await prisma.account.updateMany({
        where: { userId: existing.id, providerId: 'credential' },
        data: { password: passwordHash },
      });
      await prisma.session.deleteMany({ where: { userId: existing.id } });
      await prisma.userRole.createMany({ data: [{ userId: existing.id, role }], skipDuplicates: true });
      return prisma.user.update({ where: { email }, data: { emailVerified: true } });
    }
    await auth.api.signUpEmail({ body: { name, email, password, signupRole: role } });
    await prisma.emailOutbox.deleteMany({ where: { to: email } });
    return prisma.user.update({ where: { email }, data: { emailVerified: true } });
  };

  const nigeria = await prisma.country.findUniqueOrThrow({
    where: { code: 'NG' },
    include: { regions: true },
  });
  const season = await prisma.season.findFirstOrThrow({
    where: { name: { contains: '/' }, endDate: { lt: new Date() } },
    orderBy: { startDate: 'desc' },
  });
  const admin = await account('Sample Administrator', 'admin@example.com', 'ATHLETE');
  await prisma.userRole.deleteMany({ where: { userId: admin.id } });
  await prisma.userRole.create({ data: { userId: admin.id, role: 'ADMIN' } });
  await prisma.adminGrant.createMany({
    data: [{ userId: admin.id, permission: 'SUPER' }],
    skipDuplicates: true,
  });
  const guardian = await account('Sample Guardian', 'guardian@example.com', 'GUARDIAN');

  const scoutUser = await account('Sample Scout', 'scout@example.com', 'SCOUT');
  const organisation = await prisma.organisation.upsert({
    where: {
      countryId_normalizedName: { countryId: nigeria.id, normalizedName: 'sample scouting network' },
    },
    update: {},
    create: {
      name: 'Sample Scouting Network',
      normalizedName: 'sample scouting network',
      type: 'AGENCY',
      countryId: nigeria.id,
      verification: 'VERIFIED',
    },
  });
  await prisma.scoutProfile.upsert({
    where: { userId: scoutUser.id },
    update: {},
    create: {
      publicId: publicId('SC'),
      userId: scoutUser.id,
      fullName: 'Sample Scout',
      jobTitle: 'Regional scout',
      bio: 'Sample scout account for demonstrations.',
      countryId: nigeria.id,
      sports: ['football', 'basketball'],
      verification: 'VERIFIED',
      verifiedUntil: daysFromNow(365),
      organisationId: organisation.id,
    },
  });

  for (const [index, sample] of SAMPLES.entries()) {
    const user = await account(
      sample.name,
      index === 0 ? 'player@example.com' : `player${index + 1}@example.com`,
      'ATHLETE',
    );
    if (await prisma.athlete.count({ where: { userId: user.id } })) continue;
    const { min } = AGE_BAND_RANGES[sample.band];
    const minor = sample.band === 'U17';
    // Under-20 samples are 18 or 19, so only the one meant to show the guardian journey is under age.
    const age = sample.band === 'U20' ? 18 : minor ? 16 : min + 1;
    const positions = await prisma.position.findMany({
      where: { sportId: sample.sport, code: { in: sample.positions } },
    });
    const team = await prisma.team.upsert({
      where: {
        sportId_countryId_type_normalizedName: {
          sportId: sample.sport,
          countryId: nigeria.id,
          type: 'CLUB',
          normalizedName: normalizeName(sample.team),
        },
      },
      create: {
        name: sample.team,
        normalizedName: normalizeName(sample.team),
        sportId: sample.sport,
        countryId: nigeria.id,
        type: 'CLUB',
      },
      update: {},
    });
    const competition = await prisma.competition.findUniqueOrThrow({
      where: { sportId_name: { sportId: sample.sport, name: sample.level } },
    });
    const metrics = await prisma.metricDefinition.findMany({ where: { sportId: sample.sport } });
    const verification = sample.verified ? 'VERIFIED' : 'NOT_SUBMITTED';
    const athlete = await prisma.athlete.create({
      data: {
        publicId: publicId('UT'),
        userId: user.id,
        displayName: sample.name,
        bio: sample.bio,
        countryId: nigeria.id,
        regionId: nigeria.regions.find((region) => region.name === sample.state)?.id,
        status: 'PUBLISHED',
        visibility: minor ? 'VERIFIED_SCOUTS' : 'PUBLIC',
        featured: sample.featured ?? false,
        isSample: true,
        approvedAt: new Date(),
        publishedAt: new Date(),
        private: {
          create: { dateOfBirth: new Date(latestBirthDateForAge(age).getTime() - 90 * 86_400_000) },
        },
        sports: { create: { sportId: sample.sport, isPrimary: true } },
        positions: {
          create: positions.map((position) => ({
            positionId: position.id,
            isPrimary: position.code === sample.positions[0],
          })),
        },
        ...(sample.sport === 'football'
          ? { football: { create: { preferredFoot: sample.side, heightCm: sample.height } } }
          : {
              basketball: {
                create: {
                  shootingHand: sample.side === 'LEFT' ? 'LEFT' : 'RIGHT',
                  heightCm: sample.height,
                  wingspanCm: sample.height + 6,
                },
              },
            }),
        career: {
          create: { sportId: sample.sport, teamId: team.id, startDate: season.startDate, verification },
        },
        statistics: {
          create: {
            sportId: sample.sport,
            seasonId: season.id,
            competitionId: competition.id,
            teamId: team.id,
            sourceType: sample.verified ? 'TEAM_RECORD' : 'SELF_REPORTED',
            verification,
            reviewedAt: sample.verified ? new Date() : null,
            values: {
              create: Object.entries(sample.stats).map(([key, value]) => ({
                metricId: metrics.find((metric) => metric.key === key)!.id,
                value,
              })),
            },
          },
        },
        ...(minor && {
          guardians: {
            create: {
              guardianId: guardian.id,
              invitedName: 'Sample Guardian',
              invitedEmail: guardian.email,
              relationship: 'PARENT',
              status: 'GRANTED',
              consentVersion: CONSENT_VERSION,
              allowConnectionRequests: true,
              decidedAt: new Date(),
            },
          },
        }),
      },
    });
    await athletes.touch(athlete.id);
  }
  console.log(
    `Added ${SAMPLES.length} sample athletes. Sign in as admin@, scout@, guardian@ or player@example.com with password: ${password}`,
  );
});
