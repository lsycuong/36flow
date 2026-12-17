import { createZodDto } from '@yikart/common'
import z from 'zod'

export const flow36AiClientConfigSchema = z.object({
  baseUrl: z.string(),
  token: z.string(),
})

export class Flow36AiClientConfig extends createZodDto(flow36AiClientConfigSchema) {}
