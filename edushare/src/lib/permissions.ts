import type { Material, PublicUser } from './types';
import { ANALYTICS_ROLES, MODERATION_ROLES } from './constants';

export const can = {
  upload: (u: PublicUser | null) => !!u && !u.uploadBlocked,
  editMaterial: (u: PublicUser | null, m: Material) => !!u && u.id === m.authorId,
  deleteMaterial: (u: PublicUser | null, m: Material) =>
    !!u && (u.id === m.authorId || MODERATION_ROLES.includes(u.role)),
  review: (u: PublicUser | null, m: Material) => !!u && u.id !== m.authorId,
  viewAnalytics: (u: PublicUser | null) => !!u && ANALYTICS_ROLES.includes(u.role),
  moderate: (u: PublicUser | null) => !!u && MODERATION_ROLES.includes(u.role),
  manageRoles: (u: PublicUser | null) => !!u && u.role === 'admin',
  manageBackups: (u: PublicUser | null) => !!u && u.role === 'admin',
  viewHidden: (u: PublicUser | null, m: Material) =>
    !!u && (u.id === m.authorId || MODERATION_ROLES.includes(u.role)),
};
