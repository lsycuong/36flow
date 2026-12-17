import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { DEFAULT_SCHEMA_OPTIONS } from '../mongodb.constants'
import { WithTimestampSchema } from './timestamp.schema'

export enum RelayApiKeyStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  EXHAUSTED = 'exhausted',
}

@Schema({ ...DEFAULT_SCHEMA_OPTIONS, collection: 'relay_api_key' })
export class RelayApiKey extends WithTimestampSchema {
  id: string

  @Prop({
    required: true,
    unique: true,
    index: true,
    type: String,
  })
  key: string

  @Prop({
    required: true,
    type: String,
    enum: RelayApiKeyStatus,
    default: RelayApiKeyStatus.ACTIVE,
    index: true,
  })
  status: RelayApiKeyStatus

  @Prop({
    required: true,
    default: 0,
    type: Number,
  })
  assignedCount: number

  @Prop({
    required: false,
    type: Date,
  })
  lastAssignedAt?: Date

  @Prop({
    required: false,
    type: String,
  })
  note?: string

  @Prop({
    required: false,
    type: String,
  })
  apiKey?: string

  @Prop({
    required: false,
    type: String,
  })
  email?: string

  @Prop({
    required: false,
    type: Number,
  })
  maxMonthlyFreePosts?: number

  @Prop({
    required: false,
    type: Number,
  })
  monthlyUsage?: number

  @Prop({
    required: false,
    type: Number,
  })
  assignedUsersCount?: number

  @Prop({
    required: false,
    type: String,
  })
  password?: string

  @Prop({
    required: false,
    type: String,
  })
  twoFactorEmail?: string

  @Prop({
    required: false,
    type: Date,
  })
  createdAtRemote?: Date
}

export const RelayApiKeySchema = SchemaFactory.createForClass(RelayApiKey)
