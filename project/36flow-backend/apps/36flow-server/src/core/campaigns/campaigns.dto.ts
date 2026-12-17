import { Expose, Type } from 'class-transformer'
import { IsArray, IsBoolean, IsNumber, IsOptional, IsString, ValidateNested } from 'class-validator'

export class PlanCampaignDto {
  @Expose()
  @IsOptional()
  @IsString()
  name?: string

  @Expose()
  @IsOptional()
  @IsString()
  websiteUrl?: string

  @Expose()
  @IsOptional()
  @IsString()
  productDetails?: string

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  durationDays?: number

  @Expose()
  @IsOptional()
  @IsString()
  postFrequency?: string

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  postsPerDay?: number

  @Expose()
  @IsOptional()
  @IsString()
  objective?: string

  @Expose()
  @IsOptional()
  @IsArray()
  pages?: string[]

  @Expose()
  @IsOptional()
  @IsArray()
  crawlUrls?: string[]

  @Expose()
  @IsOptional()
  @IsBoolean()
  nurtureMode?: boolean

  @Expose()
  @IsOptional()
  @IsString()
  brandId?: string

  @Expose()
  @IsOptional()
  @IsBoolean()
  useBrand?: boolean

  @Expose()
  @IsOptional()
  @IsString()
  plannerModel?: string

  @Expose()
  @IsOptional()
  @IsString()
  startDate?: string

  @Expose()
  @IsOptional()
  @IsString()
  startTime?: string

  @Expose()
  @IsOptional()
  @IsString()
  mediaTypeFilter?: string

  @Expose()
  @IsOptional()
  @IsString()
  language?: string

  @Expose()
  @IsOptional()
  @IsBoolean()
  enableAgentReach?: boolean

  @Expose()
  @IsOptional()
  @IsArray()
  agentReachSources?: string[]

  @Expose()
  @IsOptional()
  @IsString()
  researchQuery?: string
}

export class MilestoneDto {
  @Expose()
  @Type(() => Number)
  @IsNumber()
  dayNumber: number

  @Expose()
  @IsOptional()
  @IsString()
  postTime?: string

  @Expose()
  @IsString()
  topic: string

  @Expose()
  @IsOptional()
  @IsString()
  brief?: string

  @Expose()
  @IsOptional()
  @IsString()
  contentType?: string

  @Expose()
  @IsOptional()
  @IsString()
  assetType?: string

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  imageCount?: number

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  videoCount?: number

  /** Per-milestone channel override: if provided, publish only to these page IDs */
  @Expose()
  @IsOptional()
  @IsArray()
  pages?: string[]

  @Expose()
  @IsOptional()
  @IsString()
  mediaModel?: string

  @Expose()
  @IsOptional()
  @IsString()
  aspectRatio?: string

  @Expose()
  @IsOptional()
  @IsString()
  resolution?: string

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  durationSeconds?: number

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  draftQuantity?: number

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  estimatedCredits?: number

  @Expose()
  @IsOptional()
  @IsBoolean()
  isTrendReactive?: boolean

  @Expose()
  @IsOptional()
  platformOverrides?: Record<string, any>
}

export class CreateCampaignDto {
  @Expose()
  @IsOptional()
  @IsBoolean()
  enableAgentReach?: boolean

  @Expose()
  @IsOptional()
  @IsArray()
  agentReachSources?: string[]

  @Expose()
  @IsOptional()
  @IsString()
  researchQuery?: string
  @Expose()
  @IsOptional()
  @IsString()
  id?: string

  @Expose()
  @IsOptional()
  @IsString()
  name?: string

  @Expose()
  @IsOptional()
  @IsString()
  websiteUrl?: string

  @Expose()
  @IsOptional()
  @IsString()
  productDetails?: string

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  durationDays?: number

  @Expose()
  @IsOptional()
  @IsString()
  postFrequency?: string

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  postsPerDay?: number

  @Expose()
  @IsOptional()
  @IsString()
  objective?: string

  @Expose()
  @IsOptional()
  @IsString()
  promptTemplate?: string

  @Expose()
  @IsOptional()
  @IsBoolean()
  autoPublish?: boolean

  @Expose()
  @IsOptional()
  @IsArray()
  pages?: string[]

  @Expose()
  @IsOptional()
  @IsArray()
  crawlUrls?: string[]

  @Expose()
  @IsOptional()
  @IsBoolean()
  nurtureMode?: boolean

  @Expose()
  @IsOptional()
  @IsString()
  brandId?: string

  @Expose()
  @IsOptional()
  @IsBoolean()
  useBrand?: boolean

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  preScheduleHours?: number

  @Expose()
  @IsOptional()
  @IsString()
  startDate?: string

  @Expose()
  @IsOptional()
  @IsString()
  startTime?: string

  @Expose()
  @IsOptional()
  @IsString()
  language?: string

  @Expose()
  @IsOptional()
  @IsString()
  mediaTypeFilter?: string

  @Expose()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MilestoneDto)
  dailyMilestones?: MilestoneDto[]
}

export class UpdateCampaignDto {
  @Expose()
  @IsOptional()
  @IsString()
  name?: string

  @Expose()
  @IsOptional()
  @IsString()
  websiteUrl?: string

  @Expose()
  @IsOptional()
  @IsString()
  productDetails?: string

  @Expose()
  @IsOptional()
  @IsString()
  objective?: string

  @Expose()
  @IsOptional()
  @IsString()
  promptTemplate?: string

  @Expose()
  @IsOptional()
  @IsBoolean()
  autoPublish?: boolean

  @Expose()
  @IsOptional()
  @IsArray()
  pages?: string[]

  @Expose()
  @IsOptional()
  @IsString()
  brandId?: string

  @Expose()
  @IsOptional()
  @IsBoolean()
  useBrand?: boolean

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  preScheduleHours?: number

  @Expose()
  @IsOptional()
  @IsString()
  startDate?: string

  @Expose()
  @IsOptional()
  @IsString()
  startTime?: string

  @Expose()
  @IsOptional()
  @IsString()
  language?: string

  @Expose()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MilestoneDto)
  dailyMilestones?: MilestoneDto[]
}

