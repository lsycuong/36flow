import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { DEFAULT_SCHEMA_OPTIONS } from '../mongodb.constants'
import { WithTimestampSchema } from './timestamp.schema'

export enum AuditAction {
  Create = 'CREATE',
  Update = 'UPDATE',
  Delete = 'DELETE',
  Publish = 'PUBLISH',
  Invite = 'INVITE',
  TransferOwner = 'TRANSFER_OWNER',
}

@Schema({ ...DEFAULT_SCHEMA_OPTIONS, collection: 'auditLog' })
export class AuditLog extends WithTimestampSchema {
  id: string

  @Prop({ required: true, type: String, index: true })
  businessId: string

  @Prop({ required: true, type: String, enum: AuditAction })
  action: AuditAction

  @Prop({ required: true, type: String })
  entity: string

  @Prop({ required: true, type: String })
  entityId: string

  @Prop({ required: true, type: String })
  actorId: string

  @Prop({ required: false, type: String })
  actorName?: string

  @Prop({ required: false, type: Object })
  meta?: Record<string, unknown>
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog)
AuditLogSchema.index({ businessId: 1, createdAt: -1 })