/**
 * Content Analytics API Types
 */

export interface AnalyticsCoreOverview {
  publishWork: number
  views: number
  like: number
  comment: number
  share: number
  favorite: number
}

export interface AnalyticsDailyTrendItem {
  date: string
  views: number
  like: number
  comment: number
  share: number
  favorite: number
}

export interface AnalyticsDailyTrendStats {
  totalGrowth: number
  dailyAverage: number
  highestGrowthDate: string
}

export interface AnalyticsPlatformContributionItem {
  platform: string
  publishWork: number
  views: number
  like: number
  comment: number
  share: number
  favorite: number
  percent: number
}

export interface AnalyticsAverageGrowthPerPostItem {
  platform: string
  avgViews: number
  avgLike: number
  avgComment: number
  avgShare: number
}

export interface AnalyticsTopGrowingWorkItem {
  id: string
  title: string
  desc?: string
  accountType?: string
  coverUrl?: string
  videoUrl?: string
  workLink?: string
  publishTime?: string
  views: number
  like: number
  comment: number
  share: number
  favorite: number
}

export interface ContentAnalyticsOverviewVo {
  coreOverview: AnalyticsCoreOverview
  dailyTrend: AnalyticsDailyTrendItem[]
  dailyTrendStats: AnalyticsDailyTrendStats
  platformContribution: AnalyticsPlatformContributionItem[]
  averageGrowthPerPost: AnalyticsAverageGrowthPerPostItem[]
  topGrowingWorks: AnalyticsTopGrowingWorkItem[]
  updatedAt?: string
}

export interface GetContentAnalyticsParams {
  platform?: string
  startDate?: string
  endDate?: string
  businessId?: string
}
