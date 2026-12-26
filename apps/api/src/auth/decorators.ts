import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { AdminPermission, Role } from '@unboxtalent/shared';
import type { Request } from 'express';
import type { SessionUser } from '../platform/access.service.js';

export const PUBLIC = 'auth:public';
export const ROLES = 'auth:roles';
export const PERMISSIONS = 'auth:permissions';
export const ANY_STATUS = 'auth:any-status';

/** No sign-in needed. A valid session is still attached when there is one. */
export const Public = () => SetMetadata(PUBLIC, true);
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);
/** Administrators need one of these permissions. SUPER always passes. */
export const Permissions = (...permissions: AdminPermission[]) => SetMetadata(PERMISSIONS, permissions);
/** Stays available to restricted and suspended accounts, such as signing out or appealing. */
export const AnyStatus = () => SetMetadata(ANY_STATUS, true);

export interface AuthedRequest extends Request {
  user?: SessionUser;
}
const fromRequest = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<AuthedRequest>().user,
);
/** The signed-in user. Only use on routes that are not @Public(). */
export const CurrentUser = () => fromRequest();
export const OptionalUser = () => fromRequest();
