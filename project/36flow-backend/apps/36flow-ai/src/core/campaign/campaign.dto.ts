import { z } from 'zod'

export const CampaignMilestoneSchema = z.object({
  dayNumber: z.number().int().min(1).describe('Day number of the campaign (1-based)'),
  postTime: z.string().describe('Post time in HH:MM format'),
  topic: z.string().min(1).describe('Specific post topic title 100% relevant to the brand/product'),
  brief: z.string().min(1).describe('Implementation idea summary 15-25 words'),
  contentType: z.string().optional().default('SHORT_FORM').describe('Content type: SHORT_FORM, LONG_FORM, STORYTELLING, DIRECT_PRODUCT_SALES'),
  assetType: z.string().optional().default('SINGLE_IMAGE').describe('Asset type: SINGLE_IMAGE, MULTI_IMAGE, VIDEO'),
  imageCount: z.number().int().min(1).max(9).optional().describe('Number of images for image-based posts (1 for SINGLE_IMAGE, 2-9 for MULTI_IMAGE)'),
  videoCount: z.number().int().min(1).max(1).optional().default(1).describe('Number of videos (always 1 when assetType is VIDEO)'),
})

export const CampaignPlanResultSchema = z.object({
  proposedNewPages: z.array(z.object({
    name: z.string(),
    category: z.string(),
  })).optional(),
  dailyMilestones: z.array(CampaignMilestoneSchema),
})

export type CampaignPlanResult = z.infer<typeof CampaignPlanResultSchema>

export interface PlanCampaignAiInput {
  name?: string
  websiteUrl?: string
  productDetails?: string
  durationDays?: number
  postFrequency?: string
  postsPerDay?: number
  objective?: string
  crawlUrls?: string[]
  nurtureMode?: boolean
  plannerModel?: string
  prompt?: string
  enableAgentReach?: boolean
  agentReachSources?: string[]
  researchQuery?: string
  mediaTypeFilter?: string
  startDate?: string
  startTime?: string
  language?: string
  /** 目标平台类型列表（由 server 解析 pages 后传入），用于按平台规则选择媒体类型 */
  accountTypes?: string[]
  /** 品牌信息（用户主动选择/默认品牌），用于保持品牌调性 */
  brand?: {
    id?: string
    name?: string
    description?: string
    tagline?: string
    toneOfVoice?: string
    colors?: string[]
    websiteUrl?: string
    targetAudience?: string
    brandDna?: {
      vision?: string
      mission?: string
      values?: string[]
      positioning?: string
      personality?: string
    }
    prohibitedWords?: string[]
    allowedWords?: string[]
    copyStyle?: string
  } | null
}
