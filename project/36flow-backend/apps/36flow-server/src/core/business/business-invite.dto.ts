import { createZodDto } from '@yikart/common'
import { BusinessRole, type PermissionMatrix } from '@yikart/mongodb'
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

export const CreateInviteSchema = z.object({
  email: z.string().email().describe('被邀请邮箱'),
  role: z.enum([BusinessRole.Admin, BusinessRole.Member]).describe('角色（ADMIN/MEMBER）'),
  permissions: PermissionMatrixSchema.optional().describe('自定义权限'),
  businessName: z.string().optional().describe('商家名称（用于邮件内容）'),
})

export class CreateInviteDto extends createZodDto(CreateInviteSchema) {}

export type { PermissionMatrix }