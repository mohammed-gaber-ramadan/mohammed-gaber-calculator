import type { Role } from '../domain';
import type { MessageKey } from './i18n/en';

export function roleLabelKey(role: Role): MessageKey {
  return role === 'manager' ? 'roleManager' : 'roleApprover';
}
