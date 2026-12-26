import { Controller, Delete, Get, HttpCode, Inject, Patch, Post, Req, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  changePasswordSchema,
  deleteAccountSchema,
  emailSchema,
  loginSchema,
  type MeDto,
  pageSchema,
  registerSchema,
  resetPasswordSchema,
  tokenSchema,
  updateMeSchema,
} from '@unboxtalent/shared';
import { APIError } from 'better-auth/api';
import type { Request, Response } from 'express';
import type { z } from 'zod';
import { AppError, invalid } from '../common/errors.js';
import { Limit } from '../common/limits.js';
import { ZBody, ZQuery } from '../common/zod.js';
import type { SessionUser } from '../platform/access.service.js';
import { AuditService } from '../platform/audit.service.js';
import { NotificationsService } from '../platform/notifications.service.js';
import { PrismaService } from '../prisma.js';
import { AUTH, type Auth } from './better-auth.js';
import { AnyStatus, CurrentUser, Public } from './decorators.js';
import { forwardCookies, toHeaders } from './headers.js';
import { UsersService } from './users.service.js';

const wrongPassword = () =>
  new AppError(401, 'BAD_CREDENTIALS', 'That email and password do not match an account.');
const badToken = () =>
  new AppError(400, 'BAD_TOKEN', 'This link has expired or has already been used. Request a new one.');

async function orElse<T>(
  work: Promise<T>,
  onRefusal: (error: InstanceType<typeof APIError>) => Error,
): Promise<T> {
  try {
    return await work;
  } catch (error) {
    if (error instanceof APIError && error.statusCode < 500) throw onRefusal(error);
    throw error;
  }
}

@ApiTags('Authentication')
@Controller('auth')
@Public()
@AnyStatus()
export class AuthController {
  constructor(
    @Inject(AUTH) private readonly auth: Auth,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Always answers the same way, so it cannot be used to find out who has an account. */
  @Post('register')
  @HttpCode(202)
  @Limit(10, 60)
  async register(@ZBody(registerSchema) body: z.infer<typeof registerSchema>): Promise<{ ok: true }> {
    const { name, email, password, role } = body;
    await orElse(
      this.auth.api
        .signUpEmail({ body: { name, email, password, signupRole: role } })
        .catch((error: unknown) => {
          if (error instanceof APIError && String(error.body?.code).startsWith('USER_ALREADY_EXISTS'))
            return null;
          throw error;
        }),
      (error) => new AppError(400, 'REGISTRATION_FAILED', error.message),
    );
    return { ok: true };
  }

  @Post('login')
  @HttpCode(200)
  @Limit(20, 15)
  async login(
    @ZBody(loginSchema) body: z.infer<typeof loginSchema>,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ ok: true }> {
    const { headers, response: result } = await orElse(
      this.auth.api.signInEmail({ body, headers: toHeaders(request), returnHeaders: true }),
      (error) =>
        error.body?.code === 'EMAIL_NOT_VERIFIED'
          ? new AppError(
              403,
              'EMAIL_NOT_VERIFIED',
              'Confirm your email address first. We can send you a new link.',
            )
          : wrongPassword(),
    );
    forwardCookies(headers, response);
    await this.audit.log({
      actorId: result.user.id,
      action: 'auth.login',
      entityType: 'User',
      entityId: result.user.id,
    });
    return { ok: true };
  }

  @Post('logout')
  @HttpCode(200)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ ok: true }> {
    const { headers } = await this.auth.api.signOut({ headers: toHeaders(request), returnHeaders: true });
    forwardCookies(headers, response);
    return { ok: true };
  }

  @Post('verify-email')
  @HttpCode(200)
  @Limit(20, 15)
  async verifyEmail(@ZBody(tokenSchema) body: z.infer<typeof tokenSchema>): Promise<{ ok: true }> {
    await orElse(this.auth.api.verifyEmail({ query: { token: body.token } }), badToken);
    return { ok: true };
  }

  @Post('resend-verification')
  @HttpCode(202)
  @Limit(5, 60)
  async resend(@ZBody(emailSchema) { email }: z.infer<typeof emailSchema>): Promise<{ ok: true }> {
    const user = await this.prisma.user.findUnique({ where: { email }, select: { emailVerified: true } });
    if (user && !user.emailVerified) await this.auth.api.sendVerificationEmail({ body: { email } });
    return { ok: true };
  }

  @Post('forgot-password')
  @HttpCode(202)
  @Limit(5, 60)
  async forgot(@ZBody(emailSchema) { email }: z.infer<typeof emailSchema>): Promise<{ ok: true }> {
    await this.auth.api.requestPasswordReset({ body: { email } });
    return { ok: true };
  }

  @Post('reset-password')
  @HttpCode(200)
  @Limit(10, 60)
  async reset(@ZBody(resetPasswordSchema) body: z.infer<typeof resetPasswordSchema>): Promise<{ ok: true }> {
    await orElse(
      this.auth.api.resetPassword({ body: { token: body.token, newPassword: body.password } }),
      badToken,
    );
    return { ok: true };
  }
}

@ApiTags('Account')
@Controller('users/me')
@AnyStatus()
export class UsersController {
  constructor(
    @Inject(AUTH) private readonly auth: Auth,
    private readonly users: UsersService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  me(@CurrentUser() user: SessionUser): Promise<MeDto> {
    return this.users.me(user);
  }

  @Patch()
  async update(
    @CurrentUser() user: SessionUser,
    @ZBody(updateMeSchema) body: z.infer<typeof updateMeSchema>,
  ): Promise<{ ok: true }> {
    await this.users.rename(user, body.name);
    return { ok: true };
  }

  @Post('password')
  @HttpCode(200)
  @Limit(10, 60)
  async password(
    @CurrentUser() user: SessionUser,
    @ZBody(changePasswordSchema) body: z.infer<typeof changePasswordSchema>,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ ok: true }> {
    const { headers } = await orElse(
      this.auth.api.changePassword({
        body: { ...body, revokeOtherSessions: true },
        headers: toHeaders(request),
        returnHeaders: true,
      }),
      () => invalid('currentPassword', 'That is not your current password.'),
    );
    forwardCookies(headers, response);
    await this.audit.log({
      actorId: user.id,
      action: 'auth.password_changed',
      entityType: 'User',
      entityId: user.id,
    });
    return { ok: true };
  }

  @Delete()
  @Limit(5, 60)
  async remove(
    @CurrentUser() user: SessionUser,
    @ZBody(deleteAccountSchema) body: z.infer<typeof deleteAccountSchema>,
    @Req() request: Request,
  ): Promise<{ ok: true }> {
    await orElse(
      this.auth.api.verifyPassword({ body: { password: body.password }, headers: toHeaders(request) }),
      () => invalid('password', 'That is not your password.'),
    );
    await this.users.requestDeletion(user);
    await this.prisma.session.deleteMany({ where: { userId: user.id, id: { not: user.sessionId } } });
    return { ok: true };
  }

  @Post('cancel-deletion')
  @HttpCode(200)
  async cancelDeletion(@CurrentUser() user: SessionUser): Promise<{ ok: true }> {
    await this.users.cancelDeletion(user);
    return { ok: true };
  }

  @Get('notifications')
  list(@CurrentUser() user: SessionUser, @ZQuery(pageSchema) { page }: z.infer<typeof pageSchema>) {
    return this.notifications.list(user.id, page);
  }

  @Post('notifications/read')
  @HttpCode(200)
  async read(@CurrentUser() user: SessionUser): Promise<{ ok: true }> {
    await this.notifications.markAllRead(user.id);
    return { ok: true };
  }
}
