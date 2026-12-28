import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AdminPermission, Role } from '@unboxtalent/shared';
import { AppError, forbidden } from '../common/errors.js';
import { CONFIG, type Config } from '../config.js';
import type { SessionUser } from '../platform/access.service.js';
import { PrismaService } from '../prisma.js';
import { AUTH, type Auth } from './better-auth.js';
import { ANY_STATUS, type AuthedRequest, PERMISSIONS, PUBLIC, ROLES } from './decorators.js';
import { toHeaders } from './headers.js';

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

/** Runs on every route. Routes are closed unless they are marked @Public(). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    @Inject(AUTH) private readonly auth: Auth,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const meta = <T>(key: string) =>
      this.reflector.getAllAndOverride<T | undefined>(key, [context.getHandler(), context.getClass()]);
    const writes = !SAFE_METHODS.includes(request.method);
    if (writes) this.assertSameOrigin(request);

    request.user = await this.loadUser(request);
    const user = request.user;
    if (!user) {
      if (meta<boolean>(PUBLIC)) return true;
      throw new AppError(401, 'SIGN_IN_REQUIRED', 'Sign in to continue.');
    }
    if (!meta<boolean>(ANY_STATUS) && !meta<boolean>(PUBLIC)) {
      if (user.status === 'SUSPENDED' || user.status === 'DELETED') {
        throw forbidden(
          'Your account is suspended. You can appeal from your account page.',
          'ACCOUNT_SUSPENDED',
        );
      }
      if (writes && user.status === 'RESTRICTED') {
        throw forbidden(
          'Your account is restricted, so you cannot make changes. You can appeal from your account page.',
          'ACCOUNT_RESTRICTED',
        );
      }
      if (writes && user.deletionRequestedAt) {
        throw forbidden(
          'Your account is due to be deleted. Cancel the deletion to make changes.',
          'ACCOUNT_CLOSING',
        );
      }
    }
    const roles = meta<Role[]>(ROLES);
    if (roles && !roles.some((role) => user.roles.includes(role))) throw forbidden();
    const permissions = meta<AdminPermission[]>(PERMISSIONS);
    if (
      permissions &&
      !(
        user.roles.includes('ADMIN') &&
        [...permissions, 'SUPER'].some((p) => user.permissions.includes(p as AdminPermission))
      )
    ) {
      throw forbidden();
    }
    return true;
  }

  /** Cookies are SameSite=Lax. This also refuses writes that a browser says came from another site. */
  private assertSameOrigin(request: AuthedRequest): void {
    const origin = request.headers.origin;
    const site = request.headers['sec-fetch-site'];
    // Pages cannot set Sec-Fetch-Site themselves. Relying on it lets the site work on every address it is
    // reached at, such as the extra ones Vercel gives each deployment.
    const allowed =
      site === 'same-origin' || (origin ? origin === this.config.WEB_URL : !site || site === 'none');
    if (!allowed) throw forbidden('This request came from another site.', 'CROSS_SITE');
  }

  private async loadUser(request: AuthedRequest): Promise<SessionUser | undefined> {
    if (!request.headers.cookie) return undefined;
    const session = await this.auth.api.getSession({ headers: toHeaders(request) });
    if (!session) return undefined;
    const user = await this.prisma.user.findUnique({
      where: { id: session.user.id },
      include: { roles: true, adminGrants: true },
    });
    if (!user) return undefined;
    return {
      id: user.id,
      sessionId: session.session.id,
      name: user.name,
      email: user.email,
      status: user.status,
      statusReason: user.statusReason,
      deletionRequestedAt: user.deletionRequestedAt,
      roles: user.roles.map(({ role }) => role),
      permissions: user.adminGrants.map(({ permission }) => permission),
    };
  }
}
