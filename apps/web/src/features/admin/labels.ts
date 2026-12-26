import type { UserStatus } from '@unboxtalent/shared';

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: 'Active',
  RESTRICTED: 'Restricted',
  SUSPENDED: 'Suspended',
  DELETED: 'Deleted',
};
