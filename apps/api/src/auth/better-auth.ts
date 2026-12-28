import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { SIGNUP_ROLES, type Role } from '@unboxtalent/shared';
import type { Config } from '../config.js';
import type { PrismaService } from '../prisma.js';
import type { EmailService } from '../platform/email.service.js';

const DAY = 60 * 60 * 24;

/**
 * Better Auth owns password hashing, sessions and one-time tokens. Its own HTTP routes are not mounted: the
 * AuthController calls it in-process, so the documented /auth endpoints are the only way in.
 */
export function createAuth(prisma: PrismaService, email: EmailService, config: Config) {
  return betterAuth({
    appName: 'unboxtalent',
    baseURL: config.WEB_URL,
    basePath: '/api/v1/auth',
    secret: config.AUTH_SECRET,
    trustedOrigins: [config.WEB_URL],
    telemetry: { enabled: false },
    logger: { level: 'error' },
    database: prismaAdapter(prisma, { provider: 'postgresql', transaction: true }),
    user: { additionalFields: { signupRole: { type: 'string', required: false, input: true } } },
    session: { expiresIn: 14 * DAY, updateAge: DAY },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      autoSignIn: false,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      sendResetPassword: async ({ user, token }) => {
        await email.queue(user.email, 'Reset your unboxtalent password', [
          `Hello ${user.name},`,
          'Use this link to choose a new password. It works once and expires in 1 hour.',
          `${config.WEB_URL}/reset-password?token=${encodeURIComponent(token)}`,
          'If you did not ask for this, ignore this email. Your password has not changed.',
        ]);
      },
    },
    emailVerification: {
      sendOnSignUp: !config.TEST_MODE,
      expiresIn: DAY,
      sendVerificationEmail: async ({ user, token }) => {
        await email.queue(user.email, 'Confirm your email for unboxtalent', [
          `Hello ${user.name},`,
          'Confirm your email address to finish creating your account. This link expires in 24 hours.',
          `${config.WEB_URL}/verify-email?token=${encodeURIComponent(token)}`,
        ]);
      },
    },
    databaseHooks: {
      user: {
        create: {
          // Without email nobody could confirm an address, so a test site counts every new one as confirmed.
          before: async (user) => ({ data: { ...user, emailVerified: config.TEST_MODE } }),
          after: async (user) => {
            const role = SIGNUP_ROLES.find(
              (candidate) => candidate === (user as { signupRole?: string }).signupRole,
            ) as Role | undefined;
            if (role) await prisma.userRole.create({ data: { userId: user.id, role } });
          },
        },
      },
    },
    advanced: {
      cookiePrefix: 'unboxtalent',
      useSecureCookies: config.WEB_URL.startsWith('https://'),
      database: { generateId: 'uuid' },
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', path: '/' },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
export const AUTH = Symbol('AUTH');
