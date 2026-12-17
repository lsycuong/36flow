export interface CreditSummary {
  currentBalance: number
  totalSpent: number
  thisMonthSpent: number
  lastMonthSpent: number
  growthPercent: number
  totalTopUp: number
  totalCalls: number
  totalOrders: number
}

export interface CategoryUsage {
  points: number
  calls?: number
  orders?: number
  percent: number
}

export interface ModelUsageItem {
  model: string
  displayName: string
  category: 'AI Video' | 'AI Image' | 'AI Agent'
  calls: number
  pointsUsed: number
  sharePercent: number
}

export interface ConsumptionTrendItem {
  date: string
  video: number
  image: number
  agent: number
  total: number
}

export interface CreditAnalyticsResponse {
  summary: CreditSummary
  categories: {
    video: CategoryUsage
    image: CategoryUsage
    agent: CategoryUsage
  }
  modelUsage: ModelUsageItem[]
  consumptionTrend: ConsumptionTrendItem[]
}

export interface CreditLogItem {
  id: string
  type: 'TOP_UP' | 'AI_VIDEO' | 'AI_IMAGE' | 'AI_AGENT' | 'AUTO_REPLY' | 'REFUND'
  title: string
  description: string
  amount: number
  status: string
  createdAt: string
  metadata?: Record<string, any>
}

export interface CreditLogsResponse {
  items: CreditLogItem[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
