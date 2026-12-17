import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import mongoose from 'mongoose'
import { DEFAULT_SCHEMA_OPTIONS } from '../mongodb.constants'
import { WithTimestampSchema } from './timestamp.schema'

export enum CampaignStatus {
  DRAFT = 'DRAFT',
  RUNNING = 'RUNNING',
  PAUSED = 'PAUSED',
  COMPLETED = 'COMPLETED',
}

@Schema({ ...DEFAULT_SCHEMA_OPTIONS, collection: 'campaign' })
export class Campaign extends WithTimestampSchema {
  id: string

  @Prop({ required: true, type: String, index: true })
  userId: string

  @Prop({ required: true, type: String })
  name: string

  @Prop({ required: false, type: String, default: '' })
  websiteUrl?: string

  @Prop({ required: false, type: String, default: '' })
  productDetails?: string

  @Prop({ required: false, type: String, default: 'vi' })
  language?: string

  @Prop({ required: false, type: Number, default: 1 })
  postsPerDay?: number

  @Prop({ required: false, type: String, default: '' })
  startDate?: string

  @Prop({ required: false, type: String, default: '' })
  startTime?: string

  @Prop({ required: true, type: Number, default: 30 })
  durationDays: number

  @Prop({ required: true, type: String, default: '1_POST_PER_DAY' })
  postFrequency: string

  @Prop({ required: true, type: String, default: 'ENGAGEMENT' })
  objective: string

  @Prop({ required: false, type: String, default: '' })
  promptTemplate?: string

  @Prop({ required: true, type: Boolean, default: true })
  autoPublish: boolean

  @Prop({ required: false, type: [String], default: [] })
  pages?: string[]

  @Prop({ required: false, type: [String], default: [] })
  crawlUrls?: string[]

  @Prop({ required: false, type: Boolean, default: false })
  nurtureMode?: boolean

  @Prop({ required: false, type: String, default: '' })
  brandId?: string

  @Prop({ required: false, type: Boolean, default: false })
  useBrand?: boolean

  /** 提前生成发布记录的小时数（相对 scheduledDate，默认 12h） */
  @Prop({ required: false, type: Number, default: 12 })
  preScheduleHours?: number

  @Prop({ required: false, type: Boolean, default: false })
  enableAgentReach?: boolean

  @Prop({ required: false, type: [String], default: [] })
  agentReachSources?: string[]

  @Prop({ required: false, type: String, default: '' })
  researchQuery?: string

  @Prop({ required: true, type: String, enum: CampaignStatus, default: CampaignStatus.RUNNING, index: true })
  status: CampaignStatus

  @Prop({ required: true, type: Number, default: 0 })
  totalPosts: number

  @Prop({ required: true, type: Number, default: 0 })
  publishedPosts: number

  @Prop({ required: false, type: mongoose.Schema.Types.Mixed })
  masterPlan?: Record<string, any>
}

export const CampaignSchema = SchemaFactory.createForClass(Campaign)
CampaignSchema.index({ userId: 1, status: 1 })
