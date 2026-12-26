import { Injectable } from '@nestjs/common';
import type { AdminPermission, Role, UserStatus, Visibility } from '@unboxtalent/shared';
import { ageInYears, latestBirthDateForAge } from '@unboxtalent/shared';
import { forbidden, notFound } from '../common/errors.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma.js';
import { SettingsService } from './settings.service.js';

export interface SessionUser {
  id: string;
  sessionId: string;
  name: string;
  email: string;
  status: UserStatus;
  statusReason: string | null;
  deletionRequestedAt: Date | null;
  roles: Role[];
  permissions: AdminPermission[];
}
export interface ScoutAccess {
  id: string;
  organisationId: string;
  organisationName: string;
}
/** Who is looking at athlete data. `scout` is only set for scouts who currently have full access. */
export interface Viewer {
  user?: SessionUser;
  scout?: ScoutAccess;
}

/** The single place that decides who can see and manage an athlete. */
@Injectable()
export class AccessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  async viewer(user?: SessionUser): Promise<Viewer> {
    if (!user) return {};
    return { user, scout: await this.scoutAccess(user) };
  }

  /** Scout access needs a current identity check and a verified organisation. */
  async scoutAccess(user: SessionUser): Promise<ScoutAccess | undefined> {
    if (user.status !== 'ACTIVE' || user.deletionRequestedAt || !user.roles.includes('SCOUT'))
      return undefined;
    const profile = await this.prisma.scoutProfile.findFirst({
      where: {
        userId: user.id,
        verification: 'VERIFIED',
        verifiedUntil: { gt: new Date() },
        organisation: { verification: 'VERIFIED' },
      },
      select: { id: true, organisationId: true, organisation: { select: { name: true } } },
    });
    return profile
      ? {
          id: profile.id,
          organisationId: profile.organisationId,
          organisationName: profile.organisation.name,
        }
      : undefined;
  }

  async requireScout(user: SessionUser): Promise<ScoutAccess> {
    const scout = await this.scoutAccess(user);
    if (!scout) {
      throw forbidden(
        'This opens once your identity and organisation have been verified.',
        'SCOUT_NOT_VERIFIED',
      );
    }
    return scout;
  }

  async adultCutoff(): Promise<Date> {
    return latestBirthDateForAge((await this.settings.get()).adultAge);
  }

  async isMinor(dateOfBirth: Date): Promise<boolean> {
    return ageInYears(dateOfBirth) < (await this.settings.get()).adultAge;
  }

  /** Published athletes this viewer may see. Every search, list and profile read goes through this filter. */
  async visibleTo(viewer: Viewer): Promise<Prisma.AthleteWhereInput> {
    const cutoff = await this.adultCutoff();
    const scout = viewer.scout;
    return {
      status: 'PUBLISHED',
      visibility: { in: scout ? ['PUBLIC', 'VERIFIED_SCOUTS'] : ['PUBLIC'] },
      user: { status: 'ACTIVE', deletionRequestedAt: null },
      OR: [
        { private: { dateOfBirth: { lte: cutoff } } },
        { guardians: { some: { status: 'GRANTED', ...(!scout && { allowPublicProfile: true }) } } },
      ],
      ...(scout && { blocks: { none: { scoutId: scout.id } } }),
    };
  }

  /**
   * Resolves an athlete the user may manage: their own profile, or that of a minor whose guardian consent they hold.
   */
  async managed(user: SessionUser, ref: string) {
    const athlete = await this.prisma.athlete.findFirst({
      where:
        ref === 'me'
          ? { userId: user.id }
          : {
              publicId: ref,
              private: { dateOfBirth: { gt: await this.adultCutoff() } },
              guardians: { some: { guardianId: user.id, status: 'GRANTED' } },
            },
      include: { private: true, sports: true },
    });
    if (!athlete?.private) throw notFound('That athlete profile');
    return {
      ...athlete,
      dateOfBirth: athlete.private.dateOfBirth,
      minor: await this.isMinor(athlete.private.dateOfBirth),
      byGuardian: ref !== 'me',
    };
  }

  /** What the visibility setting amounts to once guardian permissions are applied. */
  effectiveVisibility(
    visibility: Visibility,
    minor: boolean,
    consent: { status: string; allowPublicProfile: boolean } | null | undefined,
  ): Visibility {
    if (!minor) return visibility;
    if (consent?.status !== 'GRANTED') return 'PRIVATE';
    return visibility === 'PUBLIC' && !consent.allowPublicProfile ? 'VERIFIED_SCOUTS' : visibility;
  }
}

export type ManagedAthlete = Awaited<ReturnType<AccessService['managed']>>;
