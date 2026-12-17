import { createZodDto } from '@yikart/common'
import type { Business } from '@yikart/mongodb'
import { z } from 'zod'

const BusinessOutputSchema = z.object({
  id: z.string().describe('商家 ID'),
  name: z.string().describe('商家名称'),
  avatarUrl: z.string().optional().describe('头像地址'),
  isDefault: z.boolean().describe('是否默认商家'),
  ownerUserId: z.string().describe('所有者用户 ID'),
})

export const BusinessVoSchema = z.preprocess((input) => {
  if (!input || typeof input !== 'object') {
    return input
  }

  const business = input as Partial<Business> & { _id?: unknown }
  return {
    id: String(business._id ?? business.id ?? ''),
    name: business.name ?? '',
    avatarUrl: business.avatarUrl || undefined,
    isDefault: Boolean(business.isDefault),
    ownerUserId: String(business.ownerUserId ?? ''),
  }
}, BusinessOutputSchema)

export class BusinessVo extends createZodDto(BusinessVoSchema, 'BusinessVo') {}