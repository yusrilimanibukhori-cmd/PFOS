export type InternalRole = 'manager' | 'super_admin';

export function isInternalRole(value: unknown): value is InternalRole {
  return value === 'manager' || value === 'super_admin';
}

export const internalRoleLabels: Record<InternalRole, string> = { manager: 'Manager', super_admin: 'Super Admin' };
