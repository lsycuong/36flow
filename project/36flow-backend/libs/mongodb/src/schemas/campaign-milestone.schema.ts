import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import mongoose from 'mongoose'
import { DEFAULT_SCHEMA_OPTIONS } from '../mongodb.constants'
import { WithTimestampSchema } from './timestamp.schema'

export enum MilestoneStatus {
  PENDING = 'PENDING',
  GENERATING = 'GENERATING',
  SCHEDULED = 'SCHEDULED',
  PUBLISHED = 'PUBLISHED',
  AWAITING_CREDITS = 'AWAITING_CREDITS',
  FAILED = 'FAILED',
}

@Schema({ ...DEFAULT_SCHEMA_OPTIONS, collection: 'campaignMilestone' })
export class CampaignMilestone extends WithTimestampSchema {
  id: string

  @Prop({ required: true, type: String, index: true })
  campaignId: string

  @Prop({ required: true, type: String, index: true })
  userId: string

  @Prop({ required: true, type: Number })
  dayNumber: number

  @Prop({ required: true, type: Date, index: true })
  scheduledDate: Date

  @Prop({ required: false, type: String, default: '19:00' })
  postTime?: string

  @Prop({ required: true, type: String })
  topic: string

  @Prop({ required: false, type: String, default: '' })
  brief?: string

  @Prop({ required: false, type: String, default: 'SHORT_FORM' })
  contentType?: string

  @Prop({ required: false, type: String, default: 'SINGLE_IMAGE' })
  assetType?: string

  @Prop({ required: false, type: Number, default: 1 })
  imageCount?: number

  @Prop({ required: false, type: Number, default: 0 })
  videoCount?: number

  @Prop({ required: false, type: String })
  mediaModel?: string

  @Prop({ required: false, type: String })
  aspectRatio?: string

  @Prop({ required: false, type: String })
  resolution?: string

  @Prop({ required: false, type: Number })
  durationSeconds?: number

  @Prop({ required: false, type: Number })
  draftQuantity?: number

  @Prop({ required: false, type: Number })
  estimatedCredits?: number

  @Prop({ required: false, type: Object })
  platformOverrides?: Record<string, any>

  /** 提前生成发布记录的小时数（相对 scheduledDate，默认 12h），实现“提前于 G 时创建” */
  @Prop({ required: false, type: Number, default: 12 })
  preScheduleHours?: number

  /** Đánh dấu bài viết thuộc nhóm Đón đầu xu hướng (Trend-Reactive) để Just-in-Time tìm kiếm tin nóng */
  @Prop({ required: false, type: Boolean, default: false })
  isTrendReactive?: boolean

  @Prop({ required: true, type: String, enum: MilestoneStatus, default: MilestoneStatus.PENDING, index: true })
  status: MilestoneStatus

  @Prop({ required: false, type: String })
  taskId?: string

  @Prop({ required: false, type: String })
  publishRecordId?: string

  @Prop({ required: false, type: String })
  errorMsg?: string
}

export const CampaignMilestoneSchema = SchemaFactory.createForClass(CampaignMilestone)
CampaignMilestoneSchema.index({ campaignId: 1, dayNumber: 1 })
CampaignMilestoneSchema.index({ status: 1, scheduledDate: 1 })
