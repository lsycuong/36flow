import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { DEFAULT_SCHEMA_OPTIONS } from '../mongodb.constants'
import { WithTimestampSchema } from './timestamp.schema'
import { BusinessRole, PermissionMatrix } from './business-member.schema'

export enum BusinessInviteStatus {
  Pending = 'PENDING',
  Accepted = 'ACCEPTED',
  Revoked = 'REVOKED',
  Expired = 'EXPIRED',
}

@Schema({ ...DEFAULT_SCHEMA_OPTIONS, collection: 'businessInvite' })
export class BusinessInvite extends WithTimestampSchema {
  id: string

  @Prop({ required: true, type: String, index: true })
  businessId: string

  @Prop({ required: true, type: String, index: true })
  email: string

  @Prop({ required: true, type: String })
  invitedBy: string

  @Prop({ required: true, type: String, enum: BusinessRole })
  role: BusinessRole

  @Prop({ required: true, type: Object })
  permissions: PermissionMatrix

  @Prop({ required: true, type: String })
  token: string

  @Prop({ required: true, type: String, enum: BusinessInviteStatus, default: BusinessInviteStatus.Pending })
  status: BusinessInviteStatus

  @Prop({ required: true, type: Date })
  expiresAt: Date

  @Prop({ required: false, type: String })
  acceptedBy?: string
}

export const BusinessInviteSchema = SchemaFactory.createForClass(BusinessInvite)
BusinessInviteSchema.index({ token: 1 }, { unique: true })
BusinessInviteSchema.index({ businessId: 1, email: 1 })