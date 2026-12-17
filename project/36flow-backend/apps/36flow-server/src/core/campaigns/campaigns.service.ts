import { BadRequestException, Injectable, Logger, Optional } from '@nestjs/common'
import { AiClientService } from '@yikart/36flow-ai-client'
import { AccountRepository, BrandRepository, CampaignMilestoneRepository, CampaignRepository, CampaignStatus, MilestoneStatus } from '@yikart/mongodb'
import { AppException, getVietnamDateParts, ResponseCode, setPostTimeInVietnam } from '@yikart/common'
import { config } from '../../config'
import { CreateCampaignDto, PlanCampaignDto, UpdateCampaignDto } from './campaigns.dto'
import { RelayClientService } from '../channels/relay/relay-client.service'
import { AccountService } from '../channels/accounts/account.service'

@Injectable()
export class CampaignsService {
  private readonly logger = new Logger(CampaignsService.name)
  private readonly inMemoryCampaigns = new Map<string, any>()

  constructor(
    @Optional() private readonly campaignRepository?: CampaignRepository,
    @Optional() private readonly milestoneRepository?: CampaignMilestoneRepository,
    @Optional() private readonly aiClientService?: AiClientService,
    @Optional() private readonly accountRepository?: AccountRepository,
    @Optional() private readonly brandRepository?: BrandRepository,
    @Optional() private readonly relayClientService?: RelayClientService,
    @Optional() private readonly accountService?: AccountService,
  ) {}

  /**
   * Helper to parse JSON from AI model response string
   */
  private parseJson(text: string): any {
    try {
      let cleaned = text.trim()
      if (cleaned.startsWith('```json')) {
        cleaned = cleaned.replace(/^```json/, '').replace(/```$/, '').trim()
      } else if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```/, '').replace(/```$/, '').trim()
      }
      return JSON.parse(cleaned)
    } catch (e: any) {
      this.logger.error(`Failed to parse AI JSON response: ${e.message}`)
      return null
    }
  }

  /**
   * Resolve the target platform types from pages for AI media type selection
   */
  private async resolveAccountTypes(pages: string[] = []): Promise<string[]> {
    if (pages.length === 0) return []
    try {
      if (this.accountRepository) {
        const accounts = await this.accountRepository.listByIds(pages)
        return Array.from(new Set((accounts || []).map(a => a.type).filter(Boolean)))
      }
    } catch (err: any) {
      this.logger.warn(`resolveAccountTypes failed: ${err.message}`)
    }
    return []
  }

  /**
   * Resolve and validate the user's brand:
   * - returns null when useBrand=false
   * - when a brandId is given it must belong to the user, otherwise throws ForbiddenException
   * - when no brandId is given it falls back to the user's default brand
   */
  private async resolveCampaignBrand(
    userId: string,
    dto: { brandId?: string, useBrand?: boolean },
  ): Promise<{ brandId?: string, useBrand: boolean, brand: any | null }> {
    const useBrand = dto.useBrand ?? false
    if (!useBrand) {
      return { useBrand, brandId: undefined, brand: null }
    }

    if (dto.brandId) {
      const brandDoc = await this.brandRepository?.findOneByIdAndUserId(dto.brandId, userId)
      if (!brandDoc) {
        throw new AppException(ResponseCode.BusinessMemberNotOwner)
      }
      const brand = brandDoc.toObject ? brandDoc.toObject() : brandDoc
      return { useBrand, brandId: brand.id || brand._id, brand }
    }

    const defaultBrandDoc = await this.brandRepository?.findDefaultByUserId(userId)
    if (!defaultBrandDoc) {
      return { useBrand, brandId: undefined, brand: null }
    }
    const defaultBrand = defaultBrandDoc.toObject ? defaultBrandDoc.toObject() : defaultBrandDoc
    return { useBrand, brandId: defaultBrand.id || defaultBrand._id, brand: defaultBrand }
  }

  /**
   * Delegates AI Campaign Planning exclusively to 36flow-ai microservice
   */
  async planCampaign(userId: string, dto: PlanCampaignDto) {
    if (!this.aiClientService) {
      throw new AppException(ResponseCode.CampaignPlanFailed)
    }

    const accountTypes = await this.resolveAccountTypes(dto.pages)
    const { brand } = await this.resolveCampaignBrand(userId, dto)
    // When useBrand is explicitly false, NEVER pass any brand data to AI
    const resolvedBrand = dto.useBrand === true ? brand : null

    let aiPlan: any = null

    try {
      const aiInput = {
        name: dto.name,
        websiteUrl: dto.websiteUrl,
        productDetails: dto.productDetails,
        durationDays: Math.min(15, Math.max(1, Number(dto.durationDays) || 15)),
        startDate: dto.startDate,
        startTime: dto.startTime,
        postFrequency: dto.postFrequency,
        postsPerDay: dto.postsPerDay,
        language: dto.language,
        objective: dto.objective,
        pages: dto.pages,
        crawlUrls: dto.crawlUrls,
        nurtureMode: dto.nurtureMode,
        useBrand: dto.useBrand,
        brandId: dto.brandId,
        accountTypes,
        brand: resolvedBrand,
        mediaTypeFilter: dto.mediaTypeFilter,
        plannerModel: dto.plannerModel,
        enableAgentReach: dto.enableAgentReach,
        agentReachSources: dto.agentReachSources,
        researchQuery: dto.researchQuery,
      }
      const rawRes: any = await this.aiClientService.ai.planCampaign(aiInput)
      this.logger.log(`aiClientService.ai.planCampaign output: ${JSON.stringify(rawRes)?.substring(0, 200)}`)

      if (rawRes?.dailyMilestones && Array.isArray(rawRes.dailyMilestones)) {
        aiPlan = rawRes
      } else {
        const textContent =
          typeof rawRes === 'string'
            ? rawRes
            : rawRes?.content || rawRes?.data?.content || rawRes?.data || rawRes?.choices?.[0]?.message?.content || ''

        const parsed = typeof textContent === 'object' ? textContent : this.parseJson(String(textContent))
        if (parsed?.dailyMilestones && Array.isArray(parsed.dailyMilestones) && parsed.dailyMilestones.length > 0) {
          aiPlan = parsed
        }
      }
    } catch (err: any) {
      this.logger.error(`Error calling 36flow-ai campaign plan microservice: ${err.message}`)
      throw new AppException(ResponseCode.CampaignPlanFailed)
    }

    const milestones = aiPlan?.dailyMilestones || []
    const proposedNewPages = aiPlan?.proposedNewPages || []

    if (!Array.isArray(milestones) || milestones.length === 0) {
      throw new AppException(ResponseCode.CampaignPlanFailed)
    }

    const campaignName = dto.name?.trim() || aiPlan?.name || 'Marketing Campaign'
    const durationDays = Number(dto.durationDays) || aiPlan?.durationDays || 7
    const objective = dto.objective || aiPlan?.objective || 'ENGAGEMENT'

    return {
      name: campaignName,
      objective,
      durationDays,
      dailyMilestones: milestones,
      proposedNewPages,
      ceoReviewNotes: aiPlan?.ceoReviewNotes || `The ${durationDays}-day marketing plan has been auto-approved.`,
    }
  }

  /**
   * SSE Stream proxy for AI Campaign Planning with real-time progress events
   */
  async planCampaignStream(userId: string, dto: PlanCampaignDto, res: any) {
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache, no-transform')
    res.setHeader('Connection', 'keep-alive')
    res.setHeader('X-Accel-Buffering', 'no')
    if (typeof res.flushHeaders === 'function') {
      res.flushHeaders()
    }

    const sendSse = (data: any) => {
      res.write(`data: ${JSON.stringify(data)}\n\n`)
      if (typeof res.flush === 'function') res.flush()
    }

    this.logger.log(`planCampaignStream incoming dto: ${JSON.stringify(dto)}`)

    sendSse({
      type: 'progress',
      step: 'RESOLVING',
      message: '🔍 Resolving data & brand profile...',
      percent: 10,
    })

    try {
      const accountTypes = await this.resolveAccountTypes(dto.pages)
      const { brand } = await this.resolveCampaignBrand(userId, dto)
      // When useBrand is explicitly false, NEVER pass any brand data to AI
      const resolvedBrand = dto.useBrand === true ? brand : null
      const aiInput = {
        name: dto.name,
        websiteUrl: dto.websiteUrl,
        productDetails: dto.productDetails,
        durationDays: Math.min(15, Math.max(1, Number(dto.durationDays) || 15)),
        startDate: dto.startDate,
        startTime: dto.startTime,
        postFrequency: dto.postFrequency,
        postsPerDay: dto.postsPerDay,
        language: dto.language,
        objective: dto.objective,
        pages: dto.pages,
        crawlUrls: dto.crawlUrls,
        nurtureMode: dto.nurtureMode,
        useBrand: dto.useBrand,
        brandId: dto.brandId,
        accountTypes,
        brand: resolvedBrand,
        mediaTypeFilter: dto.mediaTypeFilter,
        plannerModel: dto.plannerModel,
        enableAgentReach: dto.enableAgentReach,
        agentReachSources: dto.agentReachSources,
        researchQuery: dto.researchQuery,
      }

      let aiBaseUrl = (config as any)?.aiClient?.baseUrl || 'http://127.0.0.1:3010'
      aiBaseUrl = aiBaseUrl.replace('localhost', '127.0.0.1')
      const aiUrl = `${aiBaseUrl}/internal/ai/campaign/plan/stream`
      const internalToken = (config as any)?.auth?.internalToken || (config as any)?.internalToken || process.env['INTERNAL_TOKEN'] || ''
      const response = await fetch(aiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${internalToken}`,
        },
        body: JSON.stringify(aiInput),
      })

      if (!response.ok || !response.body) {
        throw new Error(`AI Service stream error: ${response.statusText}`)
      }

      const reader = (response.body as any).getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n\n')
        buffer = lines.pop() || ''

        for (const block of lines) {
          if (!block.trim()) continue
          const dataLine = block.split('\n').find(l => l.startsWith('data:'))
          if (dataLine) {
            const jsonStr = dataLine.replace(/^data:\s*/, '').trim()
            try {
              const parsed = JSON.parse(jsonStr)
              sendSse(parsed)
            } catch {}
          }
        }
      }

      if (buffer.trim()) {
        const dataLine = buffer.split('\n').find(l => l.startsWith('data:'))
        if (dataLine) {
          const jsonStr = dataLine.replace(/^data:\s*/, '').trim()
          try {
            const parsed = JSON.parse(jsonStr)
            sendSse(parsed)
          } catch {}
        }
      }
    } catch (err: any) {
      this.logger.error(`planCampaignStream error: ${err.message}`)
      sendSse({
        type: 'error',
        error: err.message || 'Lỗi kết nối khi khởi tạo kế hoạch AI',
      })
    } finally {
      res.end()
    }
  }

  async createCampaign(userId: string, dto: CreateCampaignDto) {
    const campaignId = 'camp_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7)
    const { brandId, useBrand } = await this.resolveCampaignBrand(userId, dto)
    const fallbackCampaign = {
      id: campaignId,
      userId,
      name: dto.name,
      websiteUrl: dto.websiteUrl || '',
      productDetails: dto.productDetails || '',
      objective: dto.objective,
      durationDays: dto.durationDays,
      postFrequency: dto.postFrequency,
      nurtureMode: dto.nurtureMode ?? false,
      autoPublish: dto.autoPublish ?? true,
      pages: dto.pages || [],
      crawlUrls: dto.crawlUrls || [],
      brandId,
      useBrand,
      preScheduleHours: dto.preScheduleHours ?? 12,
      status: CampaignStatus.DRAFT,
      publishedPosts: 0,
      totalPosts: dto.dailyMilestones?.length || dto.durationDays,
      dailyMilestones: dto.dailyMilestones || [],
      createdAt: new Date(),
    }

    try {
      if (this.campaignRepository) {
        const campaign: any = await this.campaignRepository.create({
          id: campaignId,
          userId,
          name: dto.name,
          websiteUrl: dto.websiteUrl || '',
          productDetails: dto.productDetails || '',
          objective: dto.objective,
          durationDays: Math.min(15, Math.max(1, Number(dto.durationDays) || 15)),
          postFrequency: dto.postFrequency,
          nurtureMode: dto.nurtureMode ?? false,
          autoPublish: dto.autoPublish ?? true,
          pages: dto.pages || [],
          crawlUrls: dto.crawlUrls || [],
          enableAgentReach: dto.enableAgentReach ?? false,
          agentReachSources: dto.agentReachSources || [],
          researchQuery: dto.researchQuery || '',
          brandId,
          useBrand,
          language: dto.language || 'vi',
          postsPerDay: dto.postsPerDay || 1,
          startDate: dto.startDate || '',
          startTime: dto.startTime || '',
          preScheduleHours: dto.preScheduleHours ?? 12,
          status: CampaignStatus.DRAFT,
          publishedPosts: 0,
          totalPosts: dto.dailyMilestones?.length || dto.durationDays,
        })

        const plainCampaign = campaign?.toObject ? campaign.toObject() : campaign
        const realCampaignId = String(plainCampaign?.id || plainCampaign?._id || campaignId)

        if (this.milestoneRepository && dto.dailyMilestones && Array.isArray(dto.dailyMilestones)) {
          const baseDate = dto.startDate ? new Date(dto.startDate) : new Date()
          const now = new Date()
          for (const m of dto.dailyMilestones) {
            const dayOffset = (m.dayNumber || 1) - 1
            const scheduledDate = new Date(baseDate.getTime() + dayOffset * 86400000)
            if (m.postTime) {
              const [h, min] = m.postTime.split(':').map(Number)
              if (!isNaN(h)) setPostTimeInVietnam(scheduledDate, h, min || 0)
            }

            // If milestone is scheduled in the past today, shift it forward to future hours today
            const vnNow = getVietnamDateParts(now)
            const vnScheduled = getVietnamDateParts(scheduledDate)
            const isSameVnDay = vnNow.year === vnScheduled.year && vnNow.month === vnScheduled.month && vnNow.day === vnScheduled.day
            if (scheduledDate.getTime() <= now.getTime() && isSameVnDay) {
              const futureMins = vnNow.minute + 15
              const h = Math.min(23, vnNow.hour + Math.floor(futureMins / 60))
              const min = futureMins % 60
              setPostTimeInVietnam(scheduledDate, h, min)
              m.postTime = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
            }

            await this.milestoneRepository.create({
              campaignId: realCampaignId,
              userId,
              dayNumber: m.dayNumber,
              scheduledDate,
              postTime: m.postTime || '19:00',
              topic: m.topic,
              brief: m.brief || '',
              isTrendReactive: Boolean(m.isTrendReactive),
              contentType: m.contentType || 'SHORT_FORM',
              assetType: m.assetType || 'SINGLE_IMAGE',
              imageCount: m.imageCount ?? (m.assetType === 'MULTI_IMAGE' ? 3 : 1),
              videoCount: m.videoCount ?? (m.assetType === 'VIDEO' ? 1 : 0),
              mediaModel: m.mediaModel,
              aspectRatio: m.aspectRatio,
              resolution: m.resolution,
              durationSeconds: m.durationSeconds,
              draftQuantity: m.draftQuantity,
              estimatedCredits: m.estimatedCredits,
              platformOverrides: m.platformOverrides,
              preScheduleHours: dto.preScheduleHours ?? 12,
              status: MilestoneStatus.PENDING,
            })
          }
        }
        return { ...plainCampaign, id: realCampaignId, dailyMilestones: dto.dailyMilestones || [] }
      }
    } catch (err: any) {
      this.logger.warn(`Database unreachable during createCampaign, using in-memory store: ${err.message}`)
    }

    this.inMemoryCampaigns.set(campaignId, fallbackCampaign)
    return fallbackCampaign
  }


  /**
   * Safe lookup helper to retrieve a campaign by ID or _id without Mongoose CastError exceptions
   */
  private async findCampaignSafely(campaignId: string, userId?: string): Promise<any | null> {
    if (this.inMemoryCampaigns.has(campaignId)) {
      return this.inMemoryCampaigns.get(campaignId)
    }

    if (!this.campaignRepository) return null

    let campaign: any = null

    // 1. Try findByIdAndUserId
    if (userId) {
      try {
        campaign = await this.campaignRepository.findByIdAndUserId(campaignId, userId)
      } catch (err: any) {
        this.logger.debug(`findByIdAndUserId exception: ${err.message}`)
      }
    }

    // 2. Try getById
    if (!campaign) {
      try {
        campaign = await this.campaignRepository.getById(campaignId)
      } catch (err: any) {
        this.logger.debug(`getById exception: ${err.message}`)
      }
    }

    // 3. Fallback: search by user's campaign list or in-memory map by id string
    if (!campaign && userId) {
      try {
        const userCampaigns = await this.campaignRepository.findByUserId(userId)
        campaign = (userCampaigns || []).find((c: any) => {
          const cid = String(c.id || c._id)
          return cid === campaignId || c.id === campaignId
        })
      } catch (err: any) {
        this.logger.debug(`findByUserId lookup exception: ${err.message}`)
      }
    }

    // 4. Fallback search across all active campaigns
    if (!campaign) {
      try {
        const allCampaigns = await this.campaignRepository.findActiveCampaigns()
        campaign = (allCampaigns || []).find((c: any) => {
          const cid = String(c.id || c._id)
          return cid === campaignId || c.id === campaignId
        })
      } catch (err: any) {
        this.logger.debug(`findActiveCampaigns lookup exception: ${err.message}`)
      }
    }

    return campaign
  }

  /**
   * Helper to check whether any of the requested channels (pages) is already active in another RUNNING campaign.
   */
  async getChannelCampaignConflict(
    userId: string,
    targetPageIds: string[] = [],
    excludeCampaignId?: string,
  ): Promise<{ channelId: string; channelTitle: string; runningCampaignId: string; runningCampaignName: string } | null> {
    if (!targetPageIds || targetPageIds.length === 0) return null

    let userCampaigns: any[] = []
    if (this.campaignRepository) {
      userCampaigns = (await this.campaignRepository.findByUserId(userId)) || []
    }
    const memCampaigns = Array.from(this.inMemoryCampaigns.values()).filter(c => c.userId === userId)
    const allCampaigns = [...userCampaigns, ...memCampaigns]

    const runningCampaigns = allCampaigns.filter((c: any) => {
      const cId = String(c.id || c._id)
      if (excludeCampaignId && (cId === excludeCampaignId || c.id === excludeCampaignId)) {
        return false
      }
      return c.status === CampaignStatus.RUNNING
    })

    for (const pageId of targetPageIds) {
      const conflictingCampaigns = runningCampaigns.filter((c: any) => {
        const pages = Array.isArray(c.pages) ? c.pages : []
        return pages.includes(pageId)
      })

      // Cho phép mỗi tài khoản/kênh chạy tối đa 2 chiến dịch đồng thời
      if (conflictingCampaigns.length >= 2) {
        let channelTitle = pageId
        if (this.accountRepository) {
          try {
            const acc = await this.accountRepository.getById(pageId)
            if (acc?.nickname || acc?.account) {
              channelTitle = acc.nickname || acc.account
            }
          } catch {}
        }
        const campaignNames = conflictingCampaigns.map((c: any) => c.name || 'Chiến dịch đang chạy').join(', ')
        return {
          channelId: pageId,
          channelTitle,
          runningCampaignId: String(conflictingCampaigns[0].id || conflictingCampaigns[0]._id),
          runningCampaignName: campaignNames,
        }
      }
    }

    return null
  }

  async updateCampaign(userId: string, campaignId: string, dto: UpdateCampaignDto) {
    try {
      if (this.campaignRepository) {
        const campaign: any = await this.findCampaignSafely(campaignId, userId)
        if (!campaign) {
          throw new AppException(ResponseCode.CampaignNotFound)
        }

        const realId = String(campaign.id || campaign._id || campaignId)

        // Conflict check: if pages are being updated and the campaign is RUNNING
        if (dto.pages !== undefined && campaign.status === CampaignStatus.RUNNING) {
          const conflict = await this.getChannelCampaignConflict(userId, dto.pages, realId)
          if (conflict) {
            throw new BadRequestException(
              `Kênh "${conflict.channelTitle}" đang chạy trong 2 chiến dịch (${conflict.runningCampaignName}). Mỗi tài khoản chỉ được chạy tối đa 2 chiến dịch tại một thời điểm.`
            )
          }
        }

        const updateData: any = {}
        if (dto.name !== undefined) updateData.name = dto.name
        if (dto.websiteUrl !== undefined) updateData.websiteUrl = dto.websiteUrl
        if (dto.productDetails !== undefined) updateData.productDetails = dto.productDetails
        if (dto.objective !== undefined) updateData.objective = dto.objective
        if (dto.autoPublish !== undefined) updateData.autoPublish = dto.autoPublish
        if (dto.pages !== undefined) updateData.pages = dto.pages
        if (dto.brandId !== undefined || dto.useBrand !== undefined) {
          const { brandId, useBrand } = await this.resolveCampaignBrand(userId, dto)
          updateData.brandId = brandId
          updateData.useBrand = useBrand
        }
        if (dto.startDate !== undefined) updateData.startDate = dto.startDate
        if (dto.startTime !== undefined) updateData.startTime = dto.startTime
        if (dto.preScheduleHours !== undefined) updateData.preScheduleHours = dto.preScheduleHours

        await this.campaignRepository.updateById(realId, updateData)

        // Granular milestone update for running and draft campaigns:
        // Lock already published / past milestones; only update / recreate future pending milestones
        if (dto.dailyMilestones !== undefined && Array.isArray(dto.dailyMilestones)) {
          if (this.milestoneRepository) {
            const now = Date.now()
            const existing = (await this.milestoneRepository.findByCampaignId(realId)) || []

            // Identify locked milestones: published, generating, or already past scheduledDate
            const lockedMilestones = existing.filter((m: any) => {
              const isPast = m.scheduledDate && new Date(m.scheduledDate).getTime() <= now
              return m.status === MilestoneStatus.PUBLISHED || m.status === MilestoneStatus.GENERATING || isPast
            })
            const lockedDayNumbers = new Set(lockedMilestones.map((m: any) => m.dayNumber))

            // Delete ONLY editable future pending milestones
            const editableIds = existing
              .filter((m: any) => !lockedMilestones.some((lm: any) => String(lm.id || lm._id) === String(m.id || m._id)))
              .map((m: any) => String(m.id || m._id))

            if (editableIds.length > 0) {
              await this.milestoneRepository.deleteByIds(editableIds)
            }

            const baseDate = dto.startDate ? new Date(dto.startDate) : (campaign.createdAt ? new Date(campaign.createdAt) : new Date())
            const preScheduleHours = dto.preScheduleHours ?? campaign.preScheduleHours ?? 12
            const nowDate = new Date()

            let newlyCreatedCount = 0
            for (const m of dto.dailyMilestones) {
              // If this dayNumber is already locked and published, DO NOT duplicate it!
              if (lockedDayNumbers.has(m.dayNumber)) {
                continue
              }

              const dayOffset = (m.dayNumber || 1) - 1
              const scheduledDate = new Date(baseDate.getTime() + dayOffset * 86400000)
              if (m.postTime) {
                const [h, min] = m.postTime.split(':').map(Number)
                if (!isNaN(h)) setPostTimeInVietnam(scheduledDate, h, min || 0)
              }

              // If milestone is scheduled in the past today, shift it forward to future hours today
              const vnNowDate = getVietnamDateParts(nowDate)
              const vnScheduledDate = getVietnamDateParts(scheduledDate)
              const isSameVnDay = vnNowDate.year === vnScheduledDate.year && vnNowDate.month === vnScheduledDate.month && vnNowDate.day === vnScheduledDate.day
              if (scheduledDate.getTime() <= nowDate.getTime() && isSameVnDay) {
                const futureMins = vnNowDate.minute + 15
                const h = Math.min(23, vnNowDate.hour + Math.floor(futureMins / 60))
                const min = futureMins % 60
                setPostTimeInVietnam(scheduledDate, h, min)
                m.postTime = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
              }

              await this.milestoneRepository.create({
                campaignId: realId,
                userId,
                dayNumber: m.dayNumber,
                scheduledDate,
                postTime: m.postTime || '19:00',
                topic: m.topic,
                brief: m.brief || '',
                contentType: m.contentType || 'SHORT_FORM',
                assetType: m.assetType || 'SINGLE_IMAGE',
                imageCount: m.imageCount ?? (m.assetType === 'MULTI_IMAGE' ? 3 : 1),
                videoCount: m.videoCount ?? (m.assetType === 'VIDEO' ? 1 : 0),
                mediaModel: m.mediaModel,
                aspectRatio: m.aspectRatio,
                resolution: m.resolution,
                durationSeconds: m.durationSeconds,
                draftQuantity: m.draftQuantity,
                estimatedCredits: m.estimatedCredits,
                platformOverrides: m.platformOverrides,
                preScheduleHours,
                status: MilestoneStatus.PENDING,
              })
              newlyCreatedCount++
            }

            await this.campaignRepository.updateById(realId, {
              totalPosts: lockedMilestones.length + newlyCreatedCount,
            })
          }
        }

        const updated = await this.findCampaignSafely(realId, userId)
        let milestonesList: any[] = []
        if (this.milestoneRepository) {
          milestonesList = (await this.milestoneRepository.findByCampaignId(realId)) || []
        }
        return { ...updated, id: realId, dailyMilestones: milestonesList }
      }
    } catch (err: any) {
      this.logger.error(`updateCampaign error: ${err.message}`)
      throw err
    }

    throw new BadRequestException('Database is not ready.')
  }

  /**
   * List the user's connected channel accounts, enriched with active campaign status.
   */
  async listChannelCandidates(
    userId: string,
    excludeCampaignId?: string,
  ): Promise<Array<{
    id: string
    title: string
    platform: string
    isBusy: boolean
    runningCampaignId?: string
    runningCampaignName?: string
  }>> {
    try {
      let candidates: Array<{ id: string; title: string; platform: string }> = []
      if (this.accountService) {
        candidates = await this.accountService.listChannelCandidates(userId)
      } else if (this.accountRepository) {
        const accounts = await this.accountRepository.getUserAccountList(userId)
        candidates = (accounts || [])
          .filter(a => a && a.id && (a.nickname || a.account) && a.type)
          .map(a => ({ id: a.id, title: a.nickname || a.account || String(a.id), platform: a.type }))
      }
      if (!candidates || candidates.length === 0) return []

      let userCampaigns: any[] = []
      if (this.campaignRepository) {
        userCampaigns = (await this.campaignRepository.findByUserId(userId)) || []
      }
      const memCampaigns = Array.from(this.inMemoryCampaigns.values()).filter(c => c.userId === userId)
      const allCampaigns = [...userCampaigns, ...memCampaigns]

      const runningCampaigns = allCampaigns.filter((c: any) => {
        const cId = String(c.id || c._id)
        if (excludeCampaignId && (cId === excludeCampaignId || c.id === excludeCampaignId)) {
          return false
        }
        return c.status === CampaignStatus.RUNNING
      })

      const pageRunningMap = new Map<string, { count: number; names: string[]; ids: string[] }>()
      for (const rc of runningCampaigns) {
        const pages = Array.isArray(rc.pages) ? rc.pages : []
        const cId = String(rc.id || rc._id)
        const cName = rc.name || 'Chiến dịch đang chạy'
        for (const pid of pages) {
          const entry = pageRunningMap.get(pid) || { count: 0, names: [], ids: [] }
          entry.count += 1
          entry.names.push(cName)
          entry.ids.push(cId)
          pageRunningMap.set(pid, entry)
        }
      }

      return candidates.map(c => {
        const info = pageRunningMap.get(c.id)
        const runningCount = info?.count || 0
        // Chỉ coi là bận (đạt giới hạn) khi đã chạy 2 hoặc nhiều hơn 2 chiến dịch
        const isBusy = runningCount >= 2
        return {
          id: c.id,
          title: c.title,
          platform: c.platform,
          isBusy,
          runningCampaignId: info?.ids?.[0],
          runningCampaignName: info
            ? `${info.names.join(', ')} (${runningCount}/2)`
            : undefined,
        }
      })
    } catch (err: any) {
      this.logger.warn(`listChannelCandidates failed: ${err.message}`)
    }
    return []
  }

  async getUserCampaigns(userId: string) {
    let dbCampaigns: any[] = []
    try {
      if (this.campaignRepository) {
        dbCampaigns = (await this.campaignRepository.findByUserId(userId)) || []
        if (dbCampaigns.length === 0) {
          dbCampaigns = (await this.campaignRepository.findActiveCampaigns()) || []
        }
      }
    } catch (err: any) {
      this.logger.warn(`Database error in getUserCampaigns: ${err.message}`)
    }

    const memoryCampaigns = Array.from(this.inMemoryCampaigns.values())
    const combined = [...memoryCampaigns, ...dbCampaigns]

    const repo = this.milestoneRepository
    if (repo) {
      const enriched = await Promise.all(
        combined.map(async (camp: any) => {
          if (camp.dailyMilestones && camp.dailyMilestones.length > 0) return camp
          const targetId = String(camp.id || camp._id)
          try {
            let milestones = (await repo.findByCampaignId(targetId)) || []
            if (milestones.length === 0 && camp.id && camp.id !== targetId) {
              milestones = (await repo.findByCampaignId(camp.id)) || []
            }
            return { ...camp, dailyMilestones: milestones }
          } catch {
            return camp
          }
        })
      )
      return enriched
    }

    return combined
  }

  async toggleCampaign(userId: string, campaignId: string) {
    const campaign = await this.findCampaignSafely(campaignId, userId)
    if (campaign) {
      if (campaign.status === CampaignStatus.DRAFT) {
        throw new AppException(ResponseCode.CampaignCannotToggle)
      }
      const realId = String(campaign.id || campaign._id || campaignId)
      const newStatus = campaign.status === CampaignStatus.RUNNING ? CampaignStatus.PAUSED : CampaignStatus.RUNNING

      if (newStatus === CampaignStatus.RUNNING) {
        const conflict = await this.getChannelCampaignConflict(userId, campaign.pages || [], realId)
        if (conflict) {
          throw new BadRequestException(
            `Kênh "${conflict.channelTitle}" đang chạy trong 2 chiến dịch (${conflict.runningCampaignName}). Mỗi tài khoản chỉ được chạy tối đa 2 chiến dịch tại một thời điểm.`
          )
        }
      }

      if (this.campaignRepository) {
        await this.campaignRepository.updateById(realId, { status: newStatus })
      }
      if (this.inMemoryCampaigns.has(campaignId)) {
        this.inMemoryCampaigns.set(campaignId, { ...campaign, status: newStatus })
      }
      return { ...campaign, id: realId, status: newStatus }
    }

    return { id: campaignId, status: CampaignStatus.DRAFT }
  }

  /**
   * Get campaign details together with the user's milestone list.
   */
  async getCampaignById(userId: string, campaignId: string) {
    const rawCampaign = await this.findCampaignSafely(campaignId, userId)
    if (!rawCampaign) {
      throw new AppException(ResponseCode.CampaignNotFound)
    }

    const campaign = rawCampaign.toObject ? rawCampaign.toObject() : rawCampaign
    const targetId = String(campaign.id || campaign._id || campaignId)
    let milestones: any[] = []
    if (this.milestoneRepository) {
      try {
        milestones = (await this.milestoneRepository.findByCampaignId(targetId)) || []
        if (milestones.length === 0 && targetId !== campaignId) {
          const altMilestones = (await this.milestoneRepository.findByCampaignId(campaignId)) || []
          if (altMilestones.length > 0) milestones = altMilestones
        }
      } catch (err: any) {
        this.logger.warn(`milestoneRepository lookup warn: ${err.message}`)
      }
    }

    if (milestones.length === 0 && campaign.dailyMilestones && Array.isArray(campaign.dailyMilestones)) {
      milestones = campaign.dailyMilestones
    }

    const plainMilestones = milestones.map(m => (m?.toObject ? m.toObject() : m))
    return { ...campaign, id: targetId, dailyMilestones: plainMilestones }
  }

  /**
   * Launch a draft campaign (DRAFT => RUNNING).
   * Requirements: valid name, at least one channel (pages), and milestones.
   */
  async launchCampaign(userId: string, campaignId: string) {
    const campaign = await this.findCampaignSafely(campaignId, userId)
    if (!campaign) {
      throw new AppException(ResponseCode.CampaignNotFound)
    }

    if (campaign.status !== CampaignStatus.DRAFT) {
      throw new AppException(ResponseCode.CampaignStatusInvalid)
    }
    if (!Array.isArray(campaign.pages) || campaign.pages.length === 0) {
      throw new AppException(ResponseCode.CampaignCannotLaunch)
    }

    const realId = String(campaign.id || campaign._id || campaignId)
    const conflict = await this.getChannelCampaignConflict(userId, campaign.pages || [], realId)
    if (conflict) {
      throw new BadRequestException(
        `Kênh "${conflict.channelTitle}" đang chạy trong 2 chiến dịch (${conflict.runningCampaignName}). Mỗi tài khoản chỉ được chạy tối đa 2 chiến dịch tại một thời điểm.`
      )
    }

    if (this.campaignRepository) {
      await this.campaignRepository.updateById(realId, { status: CampaignStatus.RUNNING })
    }
    if (this.inMemoryCampaigns.has(campaignId)) {
      this.inMemoryCampaigns.set(campaignId, { ...campaign, status: CampaignStatus.RUNNING })
    }
    return { ...campaign, id: realId, status: CampaignStatus.RUNNING }
  }

  async deleteCampaign(userId: string, campaignId: string) {
    const campaign = await this.findCampaignSafely(campaignId, userId)
    const realId = campaign ? String(campaign.id || campaign._id || campaignId) : campaignId

    if (this.inMemoryCampaigns.has(campaignId)) {
      this.inMemoryCampaigns.delete(campaignId)
    }
    if (this.inMemoryCampaigns.has(realId)) {
      this.inMemoryCampaigns.delete(realId)
    }

    try {
      if (this.campaignRepository) {
        if (this.milestoneRepository) {
          await this.milestoneRepository.deleteByCampaignId(realId)
          if (realId !== campaignId) {
            await this.milestoneRepository.deleteByCampaignId(campaignId)
          }
        }
        await this.campaignRepository.deleteById(realId)
      }
    } catch (err: any) {
      this.logger.warn(`Database error in deleteCampaign: ${err.message}`)
    }

    return true
  }
}

