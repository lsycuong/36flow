import type { Locale } from '@yikart/common'
import { Injectable, Logger, Optional } from '@nestjs/common'
import { AppException, ResponseCode } from '@yikart/common'
import {
  AiLogRepository,
  BankTransactionRepository,
  PublishRecordRepository,
  UserAiInfo,
  UserRepository,
  UserType,
} from '@yikart/mongodb'
import { ReportLocationDto, UpdateUserInfoDto } from './user.dto'

const MODEL_CATALOG: Record<string, { name: string; category: 'AI Video' | 'AI Image' | 'AI Agent'; defaultRate: number }> = {
  // New Video Models (+20% base rates)
  'seedance_2.5': { name: 'Seedance 2.5', category: 'AI Video', defaultRate: 2028 },
  'seedance_2.0_fast': { name: 'Seedance 2.0 Fast', category: 'AI Video', defaultRate: 1716 },
  'Veo-3.1': { name: 'Google Veo 3.1', category: 'AI Video', defaultRate: 2184 },
  'doubao-seedance-2-0-260128': { name: 'Doubao Seedance 2.0 (HQ Video)', category: 'AI Video', defaultRate: 2028 },
  'doubao-seedance-2-0-fast-260128': { name: 'Doubao Seedance 2.0 Fast', category: 'AI Video', defaultRate: 1716 },
  'doubao-seedance-2-0-mini-260128': { name: 'Doubao Seedance 2.0 Mini', category: 'AI Video', defaultRate: 263 },
  'doubao-seedance-2-5-260128': { name: 'Doubao Seedance 2.5 Pro', category: 'AI Video', defaultRate: 2028 },
  'grok-imagine-video': { name: 'Grok Imagine Video', category: 'AI Video', defaultRate: 300 },
  'kling-video': { name: 'Kling AI Video', category: 'AI Video', defaultRate: 300 },
  'hailuo-video': { name: 'Hailuo MiniMax Video', category: 'AI Video', defaultRate: 280 },

  // New Image Models (+20% base rates)
  'gpt-image-2': { name: 'GPT Image 2', category: 'AI Image', defaultRate: 109 },
  'gpt-image-2.5-flare': { name: 'GPT Image 2.5 Flare', category: 'AI Image', defaultRate: 140 },
  'gpt-image-2.5-sunburst': { name: 'GPT Image 2.5 Sunburst', category: 'AI Image', defaultRate: 140 },
  'gemini-3-pro-image-preview': { name: 'Gemini 3 Pro Image Preview', category: 'AI Image', defaultRate: 109 },
  'gemini-3.1-flash-image-preview': { name: 'Gemini 3.1 Flash Image Preview', category: 'AI Image', defaultRate: 78 },
  'image-auto': { name: 'Image Auto (Combo)', category: 'AI Image', defaultRate: 109 },
  'gemini-3.1-flash-image': { name: 'Gemini 3.1 Flash Image', category: 'AI Image', defaultRate: 78 },
  'ag/gemini-3.1-flash-image': { name: 'Gemini 3.1 Flash Image', category: 'AI Image', defaultRate: 78 },
  'recraft-v3': { name: 'Recraft V3 Ultra HD', category: 'AI Image', defaultRate: 263 },
  'flux-pro': { name: 'Flux 1.1 Pro (4K)', category: 'AI Image', defaultRate: 263 },
  'midjourney-v6': { name: 'Midjourney V6.1', category: 'AI Image', defaultRate: 263 },
  'nano-banana-pro': { name: 'Nano Banana Pro', category: 'AI Image', defaultRate: 263 },

  // Agent Models
  'one': { name: 'VietCod One (Agent & Copy)', category: 'AI Agent', defaultRate: 30 },
  'claude-3-5-sonnet': { name: 'Claude 3.5 Sonnet (Agent)', category: 'AI Agent', defaultRate: 50 },
  'gpt-4o': { name: 'GPT-4o (Agent & Copy)', category: 'AI Agent', defaultRate: 50 },
  'deepseek-v3': { name: 'DeepSeek V3 (Agent)', category: 'AI Agent', defaultRate: 30 },
}

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name)

  constructor(
    private readonly userRepository: UserRepository,
    private readonly bankTxRepository: BankTransactionRepository,
    private readonly aiLogRepository: AiLogRepository,
    @Optional() private readonly publishRecordRepository?: PublishRecordRepository,
  ) { }

  /**
   * Get user information
   * @param id
   * @returns
   */
  async getUserInfoById(id: string) {
    const res = await this.userRepository.getById(id)
    if (!res)
      throw new AppException(ResponseCode.UserNotFound)

    const monthlyQuota = await this.userRepository.getMonthlyPostQuota(id)
    let publishedThisMonth = 0
    if (this.publishRecordRepository) {
      publishedThisMonth = await this.publishRecordRepository.countPublishedThisMonth(id)
    }
    const remainingFreePosts = Math.max(0, monthlyQuota - publishedThisMonth)

    return {
      ...res,
      monthlyQuota,
      publishedThisMonth,
      remainingFreePosts,
    }
  }

  /**
   * Update user information
   * @param id
   * @param newdData
   * @returns
   */
  async updateUserInfo(
    id: string,
    newdData: UpdateUserInfoDto,
  ): Promise<boolean> {
    const res = await this.userRepository.updateById(id, { $set: newdData })
    return res !== null
  }

  async updateLocation(id: string, data: ReportLocationDto): Promise<boolean> {
    const res = await this.userRepository.updateById(id, { $set: { location: data } })
    return res !== null
  }

  async setAiConfig(userId: string, aiConfig: Partial<UserAiInfo>): Promise<boolean> {
    const res = await this.userRepository.updateAiConfigById(userId, aiConfig)
    return res
  }

  async setAiConfigItem(userId: string, type: 'image' | 'edit' | 'video' | 'agent', value: {
    defaultModel: string
    // eslint-disable-next-line ts/no-explicit-any
    option?: Record<string, any>
  }): Promise<boolean> {
    const res = await this.userRepository.updateAiConfigItemById(userId, type, value)
    return res
  }

  async updateLocale(userId: string, locale: Locale): Promise<boolean> {
    const res = await this.userRepository.updateById(userId, { $set: { locale } })
    return res !== null
  }

  async switchUserType(userId: string, userType: UserType): Promise<boolean> {
    const result = await this.userRepository.updateUserTypeById(userId, userType)
    return result
  }

  async getCredits(userId: string): Promise<number> {
    return await this.userRepository.getCredits(userId)
  }

  async getCreditsAndQuota(userId: string) {
    const credits = await this.userRepository.getCredits(userId)
    const monthlyQuota = await this.userRepository.getMonthlyPostQuota(userId)
    let publishedThisMonth = 0
    if (this.publishRecordRepository) {
      publishedThisMonth = await this.publishRecordRepository.countPublishedThisMonth(userId)
    }
    const remainingFreePosts = Math.max(0, monthlyQuota - publishedThisMonth)
    return {
      credits,
      monthlyQuota,
      publishedThisMonth,
      remainingFreePosts,
    }
  }

  /**
   * Phân tích và thống kê mức tiêu thụ Credits thời gian thực của người dùng
   */
  async getCreditAnalytics(userId: string, businessId?: string, timeframe = '30d') {
    const currentBalance = await this.userRepository.getCredits(userId)

    const now = new Date()
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59)

    let trendDays = 30
    if (timeframe === '7d') trendDays = 7
    else if (timeframe === 'this_month') trendDays = now.getDate()

    // 1. Lấy thông tin nạp tiền ngân hàng
    const bankTxs = await (this.bankTxRepository as any).model.find(
      { userId, status: 'PROCESSED' } as any,
    ).sort({ createdAt: -1 }).lean().exec() as any[]
    const totalTopUp = bankTxs.reduce((sum, tx) => sum + (tx.creditsAdded || tx.amount || 0), 0)

    // 2. Lấy lịch sử gọi AI từ AiLog
    const aiLogs = await (this.aiLogRepository as any).model.find(
      { userId } as any,
    ).sort({ createdAt: -1 }).limit(500).lean().exec() as any[]

    // Tính toán theo từng nhóm và model
    const modelStatsMap = new Map<string, { calls: number; pointsUsed: number; category: 'AI Video' | 'AI Image' | 'AI Agent'; displayName: string }>()
    let videoPoints = 0
    let imagePoints = 0
    let agentPoints = 0
    let thisMonthSpent = 0
    let lastMonthSpent = 0

    // Xử lý AI Logs: CHỈ tính toán credit đối với AI Video và AI Image (Chat & Agent gọi tool là HOÀN TOÀN MIỄN PHÍ)
    aiLogs.forEach((log) => {
      const rawModel = log.model || 'gpt-4o'
      const catalog = MODEL_CATALOG[rawModel]
      const isVideo = log.type?.includes('video') || catalog?.category === 'AI Video'
      const isImage = log.type?.includes('image') || catalog?.category === 'AI Image'

      // Bỏ qua các tác vụ chat/agent/text - miễn phí 100% cho người dùng
      if (!isVideo && !isImage) return

      const category = isVideo ? 'AI Video' : 'AI Image'
      const pts = (log as any).estimatedCredits || catalog?.defaultRate || 263
      const logDate = new Date(log.createdAt || Date.now())
      if (logDate >= thisMonthStart) thisMonthSpent += pts
      else if (logDate >= lastMonthStart && logDate <= lastMonthEnd) lastMonthSpent += pts

      if (category === 'AI Video') videoPoints += pts
      else imagePoints += pts

      if (!modelStatsMap.has(rawModel)) {
        modelStatsMap.set(rawModel, {
          calls: 0,
          pointsUsed: 0,
          category,
          displayName: catalog?.name || rawModel,
        })
      }
      const item = modelStatsMap.get(rawModel)!
      item.calls += 1
      item.pointsUsed += pts
    })

    const totalSpent = videoPoints + imagePoints

    // Model Usage List
    const modelUsage = Array.from(modelStatsMap.entries()).map(([model, stat]) => ({
      model,
      displayName: stat.displayName,
      category: stat.category,
      calls: stat.calls,
      pointsUsed: stat.pointsUsed,
      sharePercent: totalSpent > 0 ? Math.round((stat.pointsUsed / totalSpent) * 100) : 0,
    })).sort((a, b) => b.pointsUsed - a.pointsUsed)

    // Tăng trưởng so với tháng trước
    const growthPercent = lastMonthSpent > 0
      ? Math.round(((thisMonthSpent - lastMonthSpent) / lastMonthSpent) * 100)
      : (thisMonthSpent > 0 ? 100 : 0)

    // Xây dựng chuỗi dữ liệu biểu đồ xu hướng tiêu thụ (Consumption Trend)
    const trendMap = new Map<string, { date: string; video: number; image: number; agent: number; total: number }>()
    for (let i = trendDays - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      trendMap.set(key, { date: key, video: 0, image: 0, agent: 0, total: 0 })
    }

    aiLogs.forEach((log) => {
      const rawModel = log.model || ''
      const catalog = MODEL_CATALOG[rawModel]
      const isVideo = log.type?.includes('video') || catalog?.category === 'AI Video'
      const isImage = log.type?.includes('image') || catalog?.category === 'AI Image'

      // Bỏ qua chat/agent miễn phí
      if (!isVideo && !isImage) return

      const d = new Date(log.createdAt || Date.now())
      const key = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      if (trendMap.has(key)) {
        const item = trendMap.get(key)!
        const pts = (log as any).estimatedCredits || catalog?.defaultRate || 263

        if (isVideo) item.video += pts
        else item.image += pts
        item.total += pts
      }
    })

    const consumptionTrend = Array.from(trendMap.values())

    return {
      summary: {
        currentBalance,
        totalSpent,
        thisMonthSpent,
        lastMonthSpent,
        growthPercent,
        totalTopUp,
        totalCalls: aiLogs.length,
      },
      categories: {
        video: {
          points: videoPoints,
          calls: aiLogs.filter(l => l.type?.includes('video') || MODEL_CATALOG[l.model || '']?.category === 'AI Video').length,
          percent: totalSpent > 0 ? Math.round((videoPoints / totalSpent) * 100) : 0,
        },
        image: {
          points: imagePoints,
          calls: aiLogs.filter(l => l.type?.includes('image') || MODEL_CATALOG[l.model || '']?.category === 'AI Image').length,
          percent: totalSpent > 0 ? Math.round((imagePoints / totalSpent) * 100) : 0,
        },
        agent: {
          points: 0,
          calls: aiLogs.filter(l => !l.type?.includes('video') && !l.type?.includes('image') && MODEL_CATALOG[l.model || '']?.category !== 'AI Video' && MODEL_CATALOG[l.model || '']?.category !== 'AI Image').length,
          percent: 0,
        },
      },
      modelUsage,
      consumptionTrend,
    }
  }

  /**
   * Lấy lịch sử nhật ký giao dịch & tiêu thụ Credits hợp nhất (Top-up, AI Video, AI Image)
   * Lưu ý: Tác vụ chat AI, đàm thoại và gọi công cụ của Agent được MIỄN PHÍ 100% nên không ghi nhận trừ credit.
   */
  async getCreditLogs(userId: string, options: { businessId?: string; type?: string; page?: number; pageSize?: number; timeframe?: string }) {
    const page = Math.max(1, options.page || 1)
    const pageSize = Math.max(1, Math.min(100, options.pageSize || 20))
    const filterType = (options.type || 'ALL').toUpperCase()

    const rawLogs: Array<{
      id: string
      type: 'TOP_UP' | 'AI_VIDEO' | 'AI_IMAGE' | 'AUTO_REPLY' | 'REFUND'
      title: string
      description: string
      amount: number
      status: string
      createdAt: string
      metadata?: Record<string, any>
    }> = []

    // 1. Nạp tiền ngân hàng
    if (filterType === 'ALL' || filterType === 'TOP_UP') {
      const bankTxs = await (this.bankTxRepository as any).model.find(
        { userId } as any,
      ).sort({ createdAt: -1 }).limit(100).lean().exec() as any[]
      bankTxs.forEach((tx: any) => {
        const added = tx.creditsAdded || tx.amount || 0
        rawLogs.push({
          id: `tx-${tx._id || tx.transactionID}`,
          type: 'TOP_UP',
          title: `Nạp tiền qua VietQR (+${added.toLocaleString('vi-VN')} cr)`,
          description: `Mã GD: ${tx.transactionID} • ${tx.description || 'Chuyển khoản thành công'}`,
          amount: added,
          status: tx.status || 'COMPLETED',
          createdAt: String(tx.createdAt || new Date().toISOString()),
          metadata: { transactionID: tx.transactionID, amountVnd: tx.amount },
        })
      })
    }

    // 2. AI Generations: Chỉ hiển thị các tác vụ tạo/chỉnh sửa Ảnh và Video (Chat & Agent gọi tool là hoàn toàn miễn phí, không trừ credit)
    if (filterType === 'ALL' || filterType === 'AI_VIDEO' || filterType === 'AI_IMAGE') {
      const aiLogs = await (this.aiLogRepository as any).model.find(
        { userId } as any,
      ).sort({ createdAt: -1 }).limit(200).lean().exec() as any[]
      aiLogs.forEach((log: any) => {
        const rawModel = log.model || ''
        const catalog = MODEL_CATALOG[rawModel]
        const isVideo = log.type?.includes('video') || catalog?.category === 'AI Video'
        const isImage = log.type?.includes('image') || catalog?.category === 'AI Image'

        // Bỏ qua chat/agent/tool calls vì được miễn phí cho người dùng
        if (!isVideo && !isImage) return

        const typeKey: 'AI_VIDEO' | 'AI_IMAGE' = isVideo ? 'AI_VIDEO' : 'AI_IMAGE'
        if (filterType !== 'ALL' && filterType !== typeKey) return

        const cost = (log as any).estimatedCredits || catalog?.defaultRate || 263
        const isFailed = log.status === 'failed' || log.status === 'error'
        const promptSnippet = log.request?.prompt
          ? ` • "${String(log.request.prompt).slice(0, 65)}${String(log.request.prompt).length > 65 ? '...' : ''}"`
          : (log.channel ? ` • Kênh: ${log.channel}` : '')
        const errorSnippet = isFailed && log.error ? ` • ${String(log.error).slice(0, 45)}` : ''

        rawLogs.push({
          id: `ai-${log._id}`,
          type: typeKey,
          title: `${catalog?.name || rawModel || (isVideo ? 'Tạo Video AI' : 'Tạo Ảnh AI')}`,
          description: `${isFailed ? 'Thất bại (Không trừ credit)' : 'Thành công'}${promptSnippet}${errorSnippet}`,
          amount: isFailed ? 0 : -cost,
          status: isFailed ? 'FAILED' : 'COMPLETED',
          createdAt: String(log.createdAt || new Date().toISOString()),
          metadata: { model: log.model, taskId: log.taskId, prompt: log.request?.prompt },
        })
      })
    }

    // Sắp xếp thời gian giảm dần
    rawLogs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    // Phân trang
    const total = rawLogs.length
    const startIndex = (page - 1) * pageSize
    const paginatedItems = rawLogs.slice(startIndex, startIndex + pageSize)

    return {
      items: paginatedItems,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    }
  }
}
