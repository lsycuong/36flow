import type { LeanDoc, User } from '@yikart/mongodb'
import type { TokenPayload } from './36flow-auth.config'

export type TokenInfo = LeanDoc<User>
export type { TokenPayload }
