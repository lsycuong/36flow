import type { BusinessMember, PermissionMatrix } from '@yikart/mongodb'

export const BUSINESS_HEADER = 'x-business-id'

export type BusinessAction =
  | 'read'
  | 'edit'
  | 'delete'
  | 'publish'
  | 'connectChannel'
  | 'manageMembers'

/**
 * Quy ước quyền (thiết kế §2.2): OWNER/ADMIN ưu tiên theo role, MEMBER theo PermissionMatrix,
 * ưu tiên `channelOverrides` > `platforms` > role.
 */
export function resolvePermission(
  member: Pick<BusinessMember, 'role' | 'permissions'>,
  action: BusinessAction,
  platform?: string,
  accountId?: string,
): boolean {
  if (member.role === 'OWNER') {
    return true
  }

  const permissions = member.permissions ?? DEFAULT_MEMBER_PERMISSIONS

  if (accountId && permissions.channelOverrides?.[accountId]) {
    const override = permissions.channelOverrides[accountId]
    if (override[action] !== undefined) {
      return override[action]
    }
  }

  if (platform && permissions.platforms && permissions.platforms.length > 0) {
    if (!permissions.platforms.includes(platform)) {
      return false
    }
    return permissions[action] ?? false
  }

  if (member.role === 'ADMIN') {
    return permissions[action] ?? false
  }

  return permissions[action] ?? false
}

export const DEFAULT_MEMBER_PERMISSIONS: PermissionMatrix = {
  read: true,
  edit: false,
  delete: false,
  publish: false,
  connectChannel: false,
  manageMembers: false,
}

export const ADMIN_PERMISSIONS: PermissionMatrix = {
  read: true,
  edit: true,
  delete: true,
  publish: true,
  connectChannel: true,
  manageMembers: true,
}

export const OWNER_PERMISSIONS: PermissionMatrix = {
  read: true,
  edit: true,
  delete: true,
  publish: true,
  connectChannel: true,
  manageMembers: true,
}