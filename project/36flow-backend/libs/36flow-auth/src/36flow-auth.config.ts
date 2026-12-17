import { createZodDto } from '@yikart/common'
import { z } from 'zod'

export const FLOW36_AUTH_OPTIONS = Symbol('FLOW36_AUTH_OPTIONS')

export const flow36AuthConfigSchema = z.object({
  secret: z.string().default(''),
  internalToken: z.string().min(1),
})

export class Flow36AuthConfig extends createZodDto(flow36AuthConfigSchema) {}

export interface TokenPayload {
  readonly id: string
  readonly mail?: string
  readonly name?: string
  readonly shopDomain?: string
  readonly exp?: number
}

export type Flow36AuthOptions<TTokenInfo = unknown> = Flow36AuthConfig & {
  getTokenInfo: (payload: TokenPayload) => TTokenInfo | Promise<TTokenInfo>
  getTokenInfoByApiKey?: (apiKey: string) => TTokenInfo | Promise<TTokenInfo>
}
