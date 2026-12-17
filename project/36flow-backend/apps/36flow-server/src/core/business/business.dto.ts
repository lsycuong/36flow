import { createZodDto } from '@yikart/common'
import { z } from 'zod'

const PermissionMatrixSchema = z.object({
  read: z.boolean().describe('查看'),
  edit: z.boolean().describe('编辑'),
  delete: z.boolean().describe('删除'),
  publish: z.boolean().describe('发布'),
  connectChannel: z.boolean().describe('连接渠道'),
  manageMembers: z.boolean().describe('管理成员'),
  platforms: z.array(z.string()).optional().describe('允许的平台'),
  channelOverrides: z.record(z.string(), z.object({
    edit: z.boolean().optional(),
  })).optional().describe('按渠道覆盖权限'),
})

export const BusinessCreateSchema = z.object({
  name: z.string().min(1).max(60).describe('商家名称'),
  avatarUrl: z.string().url().optional().describe('头像地址'),
})

export class BusinessCreateDto extends createZodDto(BusinessCreateSchema) {}

export const BusinessUpdateSchema = z.object({
  name: z.string().min(1).max(60).optional().describe('商家名称'),
  avatarUrl: z.string().url().optional().describe('头像地址'),
})

export class BusinessUpdateDto extends createZodDto(BusinessUpdateSchema) {}

export const BusinessTransferOwnerSchema = z.object({
  targetUserId: z.string().min(1).describe('目标 ADMIN 用户 ID'),
})

export class BusinessTransferOwnerDto extends createZodDto(BusinessTransferOwnerSchema) {}

export const BusinessUpdateMemberPermissionsSchema = z.object({
  permissions: PermissionMatrixSchema.describe('成员权限矩阵'),
})

export class BusinessUpdateMemberPermissionsDto extends createZodDto(BusinessUpdateMemberPermissionsSchema) {}