export type UserRole = 'CLIENT' | 'ADMIN';

export const UserRole = {
  CLIENT: 'CLIENT' as const,
  ADMIN: 'ADMIN' as const,
};
