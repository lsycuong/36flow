import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { DEFAULT_SCHEMA_OPTIONS } from '../mongodb.constants'
import { WithTimestampSchema } from './timestamp.schema'

@Schema({ ...DEFAULT_SCHEMA_OPTIONS, collection: 'businessChannel' })
export class BusinessChannel extends WithTimestampSchema {
  id: string

  @Prop({ required: true, type: String, index: true })
  businessId: string

  @Prop({ required: true, type: String, index: true })
  accountId: string

  @Prop({ required: true, type: String })
  addedBy: string
}

export const BusinessChannelSchema = SchemaFactory.createForClass(BusinessChannel)
BusinessChannelSchema.index({ businessId: 1, accountId: 1 }, { unique: true })