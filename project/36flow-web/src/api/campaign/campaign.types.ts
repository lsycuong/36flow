/**
 * Auto Campaign API Types
 */

export interface CampaignPlanPayload {
  name: string
  websiteUrl?: string
  productDetails?: string
  pages?: string[]
  durationDays?: number
  postFrequency?: string
  objective?: string
  crawlUrls?: string[]
  nurtureMode?: boolean
  brandId?: string
  useBrand?: boolean
  startDate?: string
  startTime?: string
  language?: string
  enableAgentReach?: boolean
  agentReachSources?: string[]
  researchQuery?: string
  /** How many posts per channel per day the AI planner should generate. Default: 1 */
  postsPerDay?: number
  /** Media type constraint preference: ALL (Mixed), IMAGE_ONLY (Single/Multi Image), VIDEO_ONLY (Video) */
  mediaTypeFilter?: 'ALL' | 'IMAGE_ONLY' | 'VIDEO_ONLY' | string
}

export interface PlatformMediaConfig {
  assetType?: 'TEXT_ONLY' | 'SINGLE_IMAGE' | 'MULTI_IMAGE' | 'VIDEO'
  imageCount?: number
  videoCount?: number
  mediaModel?: string
  aspectRatio?: string
  resolution?: string
  durationSeconds?: number
  draftQuantity?: number
  estimatedCredits?: number
}

export interface CampaignMilestoneItem {
  dayNumber: number
  postTime: string
  topic: string
  brief: string
  contentType: 'SHORT_FORM' | 'LONG_FORM' | 'STORYTELLING' | 'DIRECT_PRODUCT_SALES'
  assetType: 'TEXT_ONLY' | 'SINGLE_IMAGE' | 'MULTI_IMAGE' | 'VIDEO'
  imageCount?: number
  videoCount?: number
  mediaModel?: string
  aspectRatio?: string
  resolution?: string
  durationSeconds?: number
  draftQuantity?: number
  estimatedCredits?: number
  platformOverrides?: Record<string, PlatformMediaConfig>
  status?: 'PENDING' | 'GENERATING' | 'SCHEDULED' | 'PUBLISHED' | 'AWAITING_CREDITS' | 'FAILED'
  scheduledDate?: string | Date
  /** Override which channel pages to publish this milestone to. If omitted, uses campaign-level pages. */
  pages?: string[]
}

export interface CampaignPlanResult {
  name: string
  objective: string
  durationDays: number
  dailyMilestones: CampaignMilestoneItem[]
  ceoReviewNotes?: string
}

export interface CampaignCreatePayload {
  name: string
  websiteUrl?: string
  productDetails?: string
  durationDays: number
  postFrequency?: string
  objective?: string
  promptTemplate?: string
  autoPublish?: boolean
  pages?: string[]
  crawlUrls?: string[]
  nurtureMode?: boolean
  brandId?: string
  useBrand?: boolean
  preScheduleHours?: number
  startDate?: string
  startTime?: string
  dailyMilestones: CampaignMilestoneItem[]
  /** How many posts per channel per day */
  postsPerDay?: number
  mediaTypeFilter?: 'ALL' | 'IMAGE_ONLY' | 'VIDEO_ONLY' | string
}

export interface CampaignUpdatePayload {
  name?: string
  websiteUrl?: string
  productDetails?: string
  objective?: string
  promptTemplate?: string
  autoPublish?: boolean
  pages?: string[]
  brandId?: string
  useBrand?: boolean
  preScheduleHours?: number
  startDate?: string
  startTime?: string
  dailyMilestones?: CampaignMilestoneItem[]
  postsPerDay?: number
}

export interface CampaignVo {
  id: string
  name: string
  websiteUrl?: string
  productDetails?: string
  durationDays: number
  postFrequency?: string
  objective?: string
  promptTemplate?: string
  autoPublish?: boolean
  pages?: string[]
  crawlUrls?: string[]
  nurtureMode?: boolean
  brandId?: string
  useBrand?: boolean
  preScheduleHours?: number
  startDate?: string
  startTime?: string
  postsPerDay?: number
  status: 'DRAFT' | 'RUNNING' | 'PAUSED' | 'COMPLETED'
  totalPosts: number
  publishedPosts: number
  createdAt: string
  milestones?: CampaignMilestoneItem[]
  dailyMilestones?: CampaignMilestoneItem[]
}
