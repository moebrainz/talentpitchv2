import type { AdminPermission, MeDto } from '@unboxtalent/shared';
import { forbidden } from 'next/navigation';
import { requireMe } from '@/lib/api-server';

export const can = (me: MeDto, ...permissions: AdminPermission[]) =>
  me.adminPermissions.some((held) => held === 'SUPER' || permissions.includes(held));

export async function requireAdmin(...permissions: AdminPermission[]): Promise<MeDto> {
  const me = await requireMe('ADMIN');
  if (permissions.length && !can(me, ...permissions)) forbidden();
  return me;
}
