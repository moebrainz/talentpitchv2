import { type ExecutionContext, Injectable } from '@nestjs/common';
import { Throttle, ThrottlerGuard, type ThrottlerModuleOptions } from '@nestjs/throttler';
import type { AuthedRequest } from '../auth/decorators.js';

const MINUTE = 60_000;
const factor = () => Number(process.env.RATE_LIMIT_FACTOR ?? 1);

/** Allows `count` requests per `minutes` for each signed-in user, or for each address when signed out. */
export const Limit = (count: number, minutes: number) =>
  Throttle({ default: { limit: () => count * factor(), ttl: minutes * MINUTE } });

const requestOf = (context: ExecutionContext) => context.switchToHttp().getRequest<AuthedRequest>();
const emailOf = (request: AuthedRequest) => {
  const email: unknown = (request.body as { email?: unknown } | undefined)?.email;
  return typeof email === 'string' ? email.trim().toLowerCase().slice(0, 254) : undefined;
};

export const throttlerOptions: ThrottlerModuleOptions = {
  throttlers: [
    { name: 'default', limit: () => 300 * factor(), ttl: MINUTE },
    {
      // Slows password guessing against one account from many addresses.
      name: 'email',
      limit: () => 20 * factor(),
      ttl: 15 * MINUTE,
      skipIf: (context) => {
        const request = requestOf(context);
        return !(request.method === 'POST' && request.path.includes('/auth/') && emailOf(request));
      },
      getTracker: (request) => `email:${emailOf(request as AuthedRequest)}`,
    },
  ],
};

/** Registered after AuthGuard, so the signed-in user is known. */
@Injectable()
export class LimitGuard extends ThrottlerGuard {
  protected override async getTracker(request: Record<string, unknown>): Promise<string> {
    const { user, ip } = request as unknown as AuthedRequest;
    return user ? `user:${user.id}` : `ip:${ip}`;
  }
}
