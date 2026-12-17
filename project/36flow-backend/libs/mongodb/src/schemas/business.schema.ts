import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { DEFAULT_SCHEMA_OPTIONS } from '../mongodb.constants'
import { WithTimestampSchema } from './timestamp.schema'

@Schema({ ...DEFAULT_SCHEMA_OPTIONS, collection: 'business' })
export class Business extends WithTimestampSchema {
  id: string

  @Prop({ required: true, type: String, index: true })
  ownerUserId: string

  @Prop({ required: true, type: String })
  name: string

  @Prop({ required: false, type: String, default: '' })
  avatarUrl?: string

  @Prop({ required: false, type: Boolean, default: false, index: true })
  isDefault: boolean

  @Prop({ required: false, type: Date })
  deletedAt?: Date
}

export const BusinessSchema = SchemaFactory.createForClass(Business)
BusinessSchema.index({ ownerUserId: 1, isDefault: 1 })