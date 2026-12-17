import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { DEFAULT_SCHEMA_OPTIONS } from '../mongodb.constants'
import { WithTimestampSchema } from './timestamp.schema'

export enum BusinessRole {
  Owner = 'OWNER',
  Admin = 'ADMIN',
  Member = 'MEMBER',
}

/**
 * Ma trận quyền cho thành viên/email được mời.
 * `platforms` rỗng/thiếu = áp dụng cho mọi nền tảng.
 * `channelOverrides` ghi đè theo từng channel (ưu tiên cao nhất).
 */
export interface PermissionMatrix {
  read: boolean
  edit: boolean
  delete: boolean
  publish: boolean
  connectChannel: boolean
  manageMembers: boolean
  platforms?: string[]
  channelOverrides?: Record<string, Partial<PermissionMatrix>>
}

@Schema({ ...DEFAULT_SCHEMA_OPTIONS, collection: 'businessMember' })
export class BusinessMember extends WithTimestampSchema {
  id: string

  @Prop({ required: true, type: String, index: true })
  businessId: string

  @Prop({ required: true, type: String, index: true })
  userId: string

  @Prop({ required: true, type: String, enum: BusinessRole, default: BusinessRole.Member })
  role: BusinessRole

  @Prop({ required: true, type: Object })
  permissions: PermissionMatrix

  @Prop({ required: true, type: Date })
  joinedAt?: Date

  @Prop({ required: false, type: Date })
  deletedAt?: Date
}

export const BusinessMemberSchema = SchemaFactory.createForClass(BusinessMember)
BusinessMemberSchema.index({ businessId: 1, userId: 1 }, { unique: true })