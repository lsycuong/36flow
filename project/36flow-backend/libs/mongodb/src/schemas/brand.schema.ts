import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { DEFAULT_SCHEMA_OPTIONS } from '../mongodb.constants'
import { WithTimestampSchema } from './timestamp.schema'

@Schema({ ...DEFAULT_SCHEMA_OPTIONS, collection: 'brand' })
export class Brand extends WithTimestampSchema {
  id: string

  @Prop({ required: true, type: String, index: true })
  userId: string

  @Prop({ required: false, type: String, index: true })
  businessId?: string

  @Prop({ required: true, type: String })
  name: string

  @Prop({ required: false, type: String, default: '' })
  tagline?: string

  @Prop({ required: false, type: String, default: '' })
  description?: string

  @Prop({ required: false, type: String, default: '' })
  websiteUrl?: string

  @Prop({ required: false, type: String, default: '' })
  logoUrl?: string

  @Prop({ required: false, type: String, default: '' })
  toneOfVoice?: string

  @Prop({ required: false, type: String, default: '' })
  copyStyle?: string

  @Prop({ required: false, type: String, default: '' })
  targetAudience?: string

  @Prop({ required: false, type: [String], default: [] })
  colors?: string[]

  @Prop({ required: false, type: [String], default: [] })
  allowedWords?: string[]

  @Prop({ required: false, type: [String], default: [] })
  prohibitedWords?: string[]

  @Prop({ required: false, type: Object })
  brandDna?: {
    vision?: string
    mission?: string
    values?: string[]
    positioning?: string
    personality?: string
  }

  @Prop({ required: false, type: Object })
  visualIdentity?: {
    colorPalette?: string[]
    logoVariants?: string[]
    typography?: string
  }

  @Prop({ required: true, type: Boolean, default: false, index: true })
  isDefault: boolean

  @Prop({ required: false, type: Boolean, default: true })
  isActive?: boolean
}

export const BrandSchema = SchemaFactory.createForClass(Brand)
BrandSchema.index({ userId: 1, isDefault: 1 })
BrandSchema.index({ userId: 1, name: 1 })
BrandSchema.index({ businessId: 1, isDefault: 1 })