import { createZodDto } from '@yikart/common'
import { BusinessRole, type BusinessMember } from '@yikart/mongodb'
import { z } from 'zod'

const BusinessMemberOutputSchema = z.object({
  id: z.string().describe('成员 ID'),
  businessId: z.string().describe('商家 ID'),
  userId: z.string().describe('用户 ID'),
  role: z.nativeEnum(BusinessRole).describe('角色'),
  joinedAt: z.coerce.date().optional().describe('加入时间'),
})

export const BusinessMemberVoSchema = z.preprocess((input) => {
  if (!input || typeof input !== 'object') {
    return input
  }
  const member = input as Partial<BusinessMember> & { _id?: unknown }
  return {
    id: String(member._id ?? member.id ?? ''),
    businessId: String(member.businessId ?? ''),
    userId: String(member.userId ?? ''),
    role: member.role,
    joinedAt: member.joinedAt || undefined,
  }
}, BusinessMemberOutputSchema)

export class BusinessMemberVo extends createZodDto(BusinessMemberVoSchema, 'BusinessMemberVo') {}