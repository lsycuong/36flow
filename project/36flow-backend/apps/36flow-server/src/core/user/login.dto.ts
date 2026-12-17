import { createZodDto } from '@yikart/common'
import { z } from 'zod'

export const GoogleLoginSchema = z.object({
  clientId: z.string().optional(),
  credential: z.string({ message: 'Google credential is required' }),
  placeId: z.string().optional(),
})
export class GoogleLoginDto extends createZodDto(GoogleLoginSchema, 'GoogleLoginDto') {}

export const SendEmailCodeSchema = z.object({
  mail: z.string().email(),
})
export class SendEmailCodeDto extends createZodDto(SendEmailCodeSchema, 'SendEmailCodeDto') {}

export const EmailCodeLoginSchema = z.object({
  mail: z.string().email(),
  code: z.string().optional(),
  inviteCode: z.string().optional(),
})
export class EmailCodeLoginDto extends createZodDto(EmailCodeLoginSchema, 'EmailCodeLoginDto') {}
