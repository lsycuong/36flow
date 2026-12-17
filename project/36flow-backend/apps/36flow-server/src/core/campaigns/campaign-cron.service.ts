import { Injectable, Logger, Optional } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'
import { AiClientService } from '@yikart/36flow-ai-client'
import { AccountType, setPostTimeInVietnam } from '@yikart/common'
import {
  AccountRepository,
  BrandRepository,
  CampaignMilestoneRepository,
  CampaignRepository,
  MilestoneStatus,
  PublishRecordRepository,
  PublishRecordSource,
  PublishStatus,
  PublishType,
  UserRepository,
} from '@yikart/mongodb'
import { cleanSocialPostText, isInvalidAgentContent } from '../common/social-content.util'
import { PublishRecordService } from '../publish-record/publish-record.service'

@Injectable()
export class CampaignCronScheduler {
  private readonly logger = new Logger(CampaignCronScheduler.name)

  constructor(
    private readonly campaignRepository: CampaignRepository,
    private readonly milestoneRepository: CampaignMilestoneRepository,
    private readonly accountRepository: AccountRepository,
    private readonly publishRecordRepository: PublishRecordRepository,
    @Optional() private readonly publishRecordService?: PublishRecordService,
    @Optional() private readonly aiClientService?: AiClientService,
    @Optional() private readonly brandRepository?: BrandRepository,
    @Optional() private readonly userRepository?: UserRepository,
  ) {}

  /** 从品牌信息生成品牌调性上下文 */
  private buildBrandContext(brand: any): { titleSuffix: string, descPrefix: string } {
    if (!brand?.name)
      return { titleSuffix: '', descPrefix: '' }
    const pieces: string[] = [`🎨 Theo nhận diện thương hiệu "${brand.name}"`]
    if (brand.tagline)
      pieces.push(`Slogan: ${brand.tagline}`)
    if (brand.toneOfVoice)
      pieces.push(`Tone of Voice: ${brand.toneOfVoice}`)
    if (brand.prohibitedWords?.length)
      pieces.push(`Tránh từ: ${brand.prohibitedWords.join(', ')}`)
    const descPrefix = pieces.join(' | ')
    return { titleSuffix: ` | ${brand.name}`, descPrefix }
  }

  /**
   * Generates AI-powered content via the 36flow-ai microservice.
   * Zero-fallback policy: either generates via AI or throws an error to avoid posting dummy fallback text.
   */
  private async generateAiContent(
    milestone: any,
    campaign: any,
    account: any,
    brand: any,
  ): Promise<{ title: string, desc: string, medias?: Array<{ url: string, type: string }> }> {
    const accountType = account?.type || AccountType.Facebook
    const platformKey = (accountType || '').toUpperCase()
    const override = milestone.platformOverrides?.[platformKey] || milestone.platformOverrides?.[accountType]

    const effectiveAssetType = override?.assetType || milestone.assetType
    let effectiveMediaModel = override?.mediaModel || milestone.mediaModel
    const isVideoAsset = String(effectiveAssetType || '').toUpperCase() === 'VIDEO'
    if (!isVideoAsset && (!effectiveMediaModel || effectiveMediaModel === 'gemini-3.1-flash-image' || effectiveMediaModel === 'image-auto')) {
      effectiveMediaModel = 'gpt-image-2'
    }
    const effectiveAspectRatio = override?.aspectRatio || milestone.aspectRatio
    const effectiveResolution = override?.resolution || milestone.resolution
    const effectiveDurationSeconds = override?.durationSeconds || milestone.durationSeconds
    let effectiveImageCount = override?.imageCount || milestone.imageCount
    const isTikTokPlatform = accountType === AccountType.TikTok || String(accountType).toLowerCase() === 'tiktok'
    if (isTikTokPlatform && effectiveAssetType !== 'VIDEO') {
      effectiveImageCount = Math.max(2, effectiveImageCount || 2)
    }

    const brandContext = this.buildBrandContext(brand)

    if (!this.aiClientService) {
      throw new Error(`AI client service is not initialized for milestone ${milestone.id}`)
    }

    try {
      const result = await this.aiClientService.ai.generateAgentPost({
        userId: milestone.userId,
        topic: milestone.topic,
        brief: milestone.brief,
        platform: accountType,
        assetType: effectiveAssetType,
        mediaModel: effectiveMediaModel,
        aspectRatio: effectiveAspectRatio,
        resolution: effectiveResolution,
        durationSeconds: effectiveDurationSeconds,
        imageCount: effectiveImageCount,
        brandName: brand?.name,
        brandTone: brand?.toneOfVoice,
        prohibitedWords: brand?.prohibitedWords,
        websiteUrl: campaign?.websiteUrl,
        productDetails: campaign?.productDetails,
        enableAgentReach: Boolean(milestone.isTrendReactive || campaign?.enableAgentReach),
        researchQuery: milestone.topic,
        language: campaign?.language || 'vi',
      })

      if (result && (result.description || result.desc)) {
        const rawDesc = result.description || result.desc || ''
        const cleanDesc = cleanSocialPostText(rawDesc)
        if (isInvalidAgentContent(cleanDesc)) {
          throw new Error(`AI Agent returned invalid post content (upstream error, raw JSON or too short): "${cleanDesc.slice(0, 120)}"`)
        }
        this.logger.log(`Campaign milestone ${milestone.id}: Agent post generated successfully for ${accountType}`)

        return {
          title: cleanSocialPostText(result.title) || `${milestone.topic}${brandContext.titleSuffix}`,
          desc: cleanDesc,
          medias: result.medias || [],
        }
      }

      throw new Error(`AI Agent returned empty content for milestone ${milestone.id}`)
    }
    catch (err: any) {
      this.logger.error(`AI Agent content generation failed for milestone ${milestone.id}: ${err.message}`)
      throw err
    }
  }

  /** 构建每个账号的发布记录；publishTime 使用 milestone.scheduledDate（G 时），status=WaitingForPublish 由 PublishScheduler 按时发布 */
  private async createScheduledPublishRecord(
    milestone: any,
    campaign: any,
    account: any,
    brand: any,
    precomputedContent?: { title: string, desc: string, medias?: Array<{ url: string, type: string }> },
  ) {
    if (!this.publishRecordService)
      return undefined
    const accountType = account?.type || AccountType.Facebook
    const platformKey = (accountType || '').toUpperCase()
    const override = milestone.platformOverrides?.[platformKey] || milestone.platformOverrides?.[accountType]
    const effectiveAssetType = override?.assetType || milestone.assetType
    const isVideo = effectiveAssetType === 'VIDEO'
    const isTikTok = accountType === AccountType.TikTok || String(accountType).toLowerCase() === 'tiktok'

    const tailored = precomputedContent || (await this.generateAiContent(milestone, campaign, account, brand))

    const imgUrlList: string[] = []
    let videoUrl: string | undefined

    if (tailored.medias && Array.isArray(tailored.medias)) {
      for (const m of tailored.medias) {
        if (m.type === 'video' || m.type === 'VIDEO') {
          if (!videoUrl)
            videoUrl = m.url
        }
        else if (m.url) {
          imgUrlList.push(m.url)
        }
      }
    }

    // Safety net: TikTok photo posts require at least 2 images by TikTok Open API
    if (isTikTok && !isVideo) {
      if (imgUrlList.length === 1) {
        this.logger.warn(`Milestone ${milestone.id}: TikTok photo post only has 1 image; duplicating image to meet TikTok API minimum of 2 images`)
        imgUrlList.push(imgUrlList[0])
      }
      else if (imgUrlList.length === 0) {
        this.logger.warn(`Milestone ${milestone.id}: TikTok photo post has 0 images; attempting fallback generation via gpt-image-2`)
        try {
          const fallbackRes = await this.aiClientService?.ai.generateAgentPost({
            userId: milestone.userId,
            topic: `${milestone.topic || campaign?.title} visual slide`,
            platform: 'tiktok',
            imageCount: 2,
            mediaModel: 'gpt-image-2',
            aspectRatio: '9:16',
          })
          if (fallbackRes?.medias && Array.isArray(fallbackRes.medias)) {
            for (const fm of fallbackRes.medias) {
              if (fm.url)
                imgUrlList.push(fm.url)
            }
          }
        }
        catch (fbErr: any) {
          this.logger.warn(`Fallback image generation for TikTok failed: ${fbErr.message}`)
        }
      }
    }

    if (isVideo && !videoUrl) {
      throw new Error(`VIDEO milestone ${milestone.id}: no video asset was generated, refusing to schedule an empty video post`)
    }
    if (!isVideo && imgUrlList.length === 0) {
      throw new Error(`Milestone ${milestone.id}: no image asset was generated, refusing to schedule a text-only post`)
    }

    const recordOption = {
      ...(override?.option || {}),
      ...(isTikTok ? { auto_add_music: override?.option?.auto_add_music ?? true } : {}),
    }

    let finalDesc = tailored.desc || ''
    if (isTikTok && finalDesc.length > 2000) {
      finalDesc = finalDesc.slice(0, 1990)
      const lastNl = finalDesc.lastIndexOf('\n')
      if (lastNl > 1800)
        finalDesc = finalDesc.slice(0, lastNl)
      finalDesc += '\n...'
    }

    const record = await this.publishRecordService.createPublishRecord({
      userId: milestone.userId,
      accountId: account?.id,
      title: tailored.title,
      desc: finalDesc,
      type: isVideo ? PublishType.VIDEO : PublishType.ARTICLE,
      accountType,
      videoUrl,
      imgUrlList: imgUrlList.length > 0 ? imgUrlList : undefined,
      coverUrl: imgUrlList[0] || undefined,
      publishTime: new Date(milestone.scheduledDate),
      status: PublishStatus.WaitingForPublish,
      inQueue: false,
      queued: false,
      source: PublishRecordSource.Mcp,
      option: Object.keys(recordOption).length > 0 ? recordOption : undefined,
      dataOption: {
        campaignId: String(campaign?.id || milestone.campaignId),
        milestoneId: String(milestone.id || milestone._id),
      },
    })
    this.logger.log(
      `Pre-scheduled PublishRecord ${record?.id} for ${accountType} (Account: ${account?.id}) at ${milestone.scheduledDate} (media: ${imgUrlList.length} imgs, video=${Boolean(videoUrl)})`,
    )
    return record?.id
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async handleMilestoneScheduler() {
    try {
      // 1. Auto-Resume Check: Find campaigns PAUSED due to credits, if user topped up credits, auto-resume
      try {
        if (this.userRepository) {
          const pausedCampaigns = await this.campaignRepository.findByStatus('PAUSED')
          for (const camp of (pausedCampaigns || [])) {
            const campId = String(camp.id || camp._id)
            const credits = await this.userRepository.getCredits(camp.userId)
            if (credits && credits >= 2000) {
              this.logger.log(`[AutoResume] User ${camp.userId} topped up credits (${credits}). Resuming campaign ${campId}`)
              await this.campaignRepository.updateById(campId, { status: 'RUNNING' } as any)
              const awaitingMilestones = await this.milestoneRepository.findByCampaignAndStatus(
                campId,
                MilestoneStatus.AWAITING_CREDITS,
              )
              for (const m of (awaitingMilestones || [])) {
                await this.milestoneRepository.updateById(m.id, {
                  status: MilestoneStatus.PENDING,
                  errorMsg: undefined,
                })
              }
            }
          }
        }
      }
      catch (resumeErr: any) {
        this.logger.warn(`Error during campaign auto-resume check: ${resumeErr.message}`)
      }

      // 2. Active campaigns processing
      const activeCampaigns = await this.campaignRepository.findActiveCampaigns()
      if (!activeCampaigns.length)
        return

      const now = new Date()
      // 查询 pre-schedule 窗口内的 PENDING milestone（提前 24h 内都捞取，再按每个 milestone 的 preScheduleHours 过滤）
      const maxLead = 24
      const candidates = await this.milestoneRepository.findPreSchedulableMilestones(now, maxLead)
      const dueMilestones = candidates.filter((m) => {
        const leadHours = m.preScheduleHours ?? 12
        // 到达提前准备时间：scheduledDate - leadHours <= now
        return now.getTime() >= new Date(m.scheduledDate).getTime() - leadHours * 3600000
      })

      if (dueMilestones.length > 0)
        this.logger.log(`Found ${dueMilestones.length} campaign milestones entering pre-schedule window`)

      for (const milestone of dueMilestones) {
        try {
          await this.milestoneRepository.updateById(milestone.id, {
            status: MilestoneStatus.GENERATING,
          })

          const campaign = await this.campaignRepository.getById(milestone.campaignId)
          const targetPageIds = campaign?.pages || []
          const brand = campaign?.brandId && this.brandRepository
            ? (await this.brandRepository.getById(campaign.brandId))
            : null

          let recordId: string | undefined
          let lastAccountError: unknown

          if (targetPageIds.length > 0) {
            const accounts = await this.accountRepository.listByIds(targetPageIds)
            if (accounts.length > 0) {
              const platformContentMap = new Map<string, { title: string, desc: string, medias?: Array<{ url: string, type: string }> }>()
              for (const account of accounts) {
                const accountType = account?.type || AccountType.Facebook
                try {
                  let tailored = platformContentMap.get(accountType)
                  if (!tailored) {
                    tailored = await this.generateAiContent(milestone, campaign, account, brand)
                    platformContentMap.set(accountType, tailored)
                  }
                  const rid = await this.createScheduledPublishRecord(milestone, campaign, account, brand, tailored)
                  if (rid && !recordId)
                    recordId = rid
                }
                catch (platErr: any) {
                  lastAccountError = platErr
                  this.logger.error(`Failed to generate/schedule for account ${account?.id} (${accountType}): ${platErr.message}`)
                }
              }
            }
            else {
              recordId = await this.createScheduledPublishRecord(milestone, campaign, null, brand)
            }
          }
          else {
            recordId = await this.createScheduledPublishRecord(milestone, campaign, null, brand)
          }

          if (!recordId) {
            throw lastAccountError instanceof Error
              ? lastAccountError
              : new Error(`No publish record was created for milestone ${milestone.id}`)
          }

          // Mark milestone as SCHEDULED (done creating scheduled publish records, awaiting publish time)
          await this.milestoneRepository.updateById(milestone.id, {
            status: MilestoneStatus.SCHEDULED,
            publishRecordId: recordId,
          })
        }
        catch (err: any) {
          this.logger.error(`Error processing milestone ${milestone.id}: ${err.message}`)
          const isCreditIssue = /credit|balance|insufficient|số dư/i.test(err.message || '')
          if (isCreditIssue) {
            await this.milestoneRepository.updateById(milestone.id, {
              status: MilestoneStatus.AWAITING_CREDITS,
              errorMsg: `Paused: Insufficient credit balance to generate media. Awaiting top-up. (${err.message})`,
            })
            await this.campaignRepository.updateById(milestone.campaignId, {
              status: 'PAUSED',
            } as any)
            this.logger.warn(
              `[Credit Depleted] Campaign ${milestone.campaignId} automatically PAUSED due to credit shortage at milestone ${milestone.id}`,
            )
          }
          else {
            await this.milestoneRepository.updateById(milestone.id, {
              status: MilestoneStatus.FAILED,
              errorMsg: err.message,
            })
          }
        }
      }

      // 3. Status sync check: Query scheduled milestones whose publish records have reached Published or Failed
      try {
        const scheduledMilestones = await this.milestoneRepository.findScheduledMilestonesWithRecords()
        for (const sm of (scheduledMilestones || [])) {
          if (!sm.publishRecordId)
            continue
          const record = await this.publishRecordRepository.getById(sm.publishRecordId)
          if (!record)
            continue
          const statusNum = Number(record.status)
          if (statusNum === PublishStatus.Published) {
            this.logger.log(
              `[SyncMilestone] PublishRecord ${sm.publishRecordId} has been published to platform. Updating milestone ${sm.id} to PUBLISHED.`,
            )
            await this.milestoneRepository.updateById(sm.id, {
              status: MilestoneStatus.PUBLISHED,
            })
            await this.campaignRepository.updateById(sm.campaignId, {
              $inc: { publishedPosts: 1 },
            } as any)
          }
          else if (statusNum === PublishStatus.Failed) {
            this.logger.warn(
              `[SyncMilestone] PublishRecord ${sm.publishRecordId} failed: ${record.errorMsg}. Updating milestone ${sm.id} to FAILED.`,
            )
            await this.milestoneRepository.updateById(sm.id, {
              status: MilestoneStatus.FAILED,
              errorMsg: record.errorMsg || 'Đăng bài lên nền tảng thất bại',
            })
          }
        }

        // 4. Auto-heal stuck GENERATING milestones (> 30 minutes)
        const threshold = new Date(Date.now() - 30 * 60 * 1000)
        const stuckList = await this.milestoneRepository.findStuckGeneratingMilestones(threshold)
        for (const stm of (stuckList || [])) {
          const isPast = stm.scheduledDate && new Date(stm.scheduledDate).getTime() < Date.now()
          if (isPast) {
            this.logger.warn(`Auto-healing expired stuck milestone ${stm.id} to FAILED`)
            await this.milestoneRepository.updateById(stm.id, {
              status: MilestoneStatus.FAILED,
              errorMsg: 'Quá hạn tạo bài đăng tự động',
            })
          }
          else {
            this.logger.warn(`Auto-healing stuck milestone ${stm.id} to PENDING for retry`)
            await this.milestoneRepository.updateById(stm.id, {
              status: MilestoneStatus.PENDING,
            })
          }
        }
      }
      catch (syncErr: any) {
        this.logger.warn(`Error during milestone publish sync check: ${syncErr.message}`)
      }
    }
    catch (err: any) {
      this.logger.error(`Error in handleMilestoneScheduler: ${err.message}`)
    }
  }

  /**
   * Automated Rolling Extension for Multi-Month Campaigns (e.g. 30, 60, 90, 180, 365 days):
   * When a campaign nears the end of its active 15-day batch (3 or fewer pending milestones left),
   * automatically generates and appends the next 15-day batch until the complete target duration is fulfilled.
   */
  @Cron(CronExpression.EVERY_HOUR)
  async handleRollingCampaignExtension() {
    try {
      const activeCampaigns = await this.campaignRepository.findActiveCampaigns()
      const runningCampaigns = (activeCampaigns || []).filter(c => c.status === 'RUNNING')
      if (!runningCampaigns.length)
        return

      for (const campaign of runningCampaigns) {
        try {
          const campaignId = String(campaign.id || campaign._id)
          const targetDurationDays = campaign.durationDays || 15
          if (targetDurationDays <= 15)
            continue

          const existingMilestones = await this.milestoneRepository.findByCampaignId(campaignId)
          if (!existingMilestones || existingMilestones.length === 0)
            continue

          const maxDay = Math.max(...existingMilestones.map((m: any) => m.dayNumber || 0))
          if (maxDay >= targetDurationDays) {
            continue
          }

          // Count future pending milestones
          const now = Date.now()
          const pendingFutureMilestones = existingMilestones.filter((m: any) => {
            const isPending = m.status === MilestoneStatus.PENDING
            const isFuture = m.scheduledDate && new Date(m.scheduledDate).getTime() > now
            return isPending && isFuture
          })

          // When 3 or fewer pending milestones remain, trigger extension
          if (pendingFutureMilestones.length <= 3) {
            const nextBatchStartDay = maxDay + 1
            const nextBatchEndDay = Math.min(targetDurationDays, maxDay + 15)
            const daysToGenerate = nextBatchEndDay - nextBatchStartDay + 1

            this.logger.log(
              `Rolling Extension: Campaign "${campaign.name}" (${campaignId}) nearing end of batch (maxDay=${maxDay}). Generating next batch: days ${nextBatchStartDay} to ${nextBatchEndDay} (${daysToGenerate} days).`,
            )

            const baseDate = campaign.createdAt ? new Date(campaign.createdAt) : new Date()
            const preScheduleHours = campaign.preScheduleHours ?? 12

            let newMilestonesData: any[] = []
            if (this.aiClientService) {
              try {
                const aiResult: any = await this.aiClientService.ai.planCampaign({
                  name: campaign.name,
                  websiteUrl: campaign.websiteUrl,
                  productDetails: campaign.productDetails,
                  durationDays: daysToGenerate,
                  postFrequency: campaign.postFrequency,
                  objective: campaign.objective,
                  pages: campaign.pages,
                  nurtureMode: campaign.nurtureMode,
                  useBrand: campaign.useBrand,
                  brandId: campaign.brandId,
                })
                if (aiResult?.dailyMilestones && Array.isArray(aiResult.dailyMilestones)) {
                  newMilestonesData = aiResult.dailyMilestones
                }
              }
              catch (aiErr: any) {
                this.logger.warn(`AI extension generation failed: ${aiErr.message}. Using strategic continuation.`)
              }
            }

            if (newMilestonesData.length === 0) {
              for (let i = 0; i < daysToGenerate; i++) {
                const sample = existingMilestones[i % existingMilestones.length]
                newMilestonesData.push({
                  dayNumber: nextBatchStartDay + i,
                  postTime: sample?.postTime || '19:00',
                  topic: sample?.topic ? `${sample.topic} (Giai đoạn ${Math.ceil(nextBatchStartDay / 15)})` : `Nội dung mở rộng ngày ${nextBatchStartDay + i}`,
                  brief: sample?.brief || 'Tiếp tục phát triển nội dung chuyên sâu theo định hướng chiến dịch',
                  contentType: sample?.contentType || 'SHORT_FORM',
                  assetType: sample?.assetType || 'SINGLE_IMAGE',
                  imageCount: sample?.imageCount ?? 1,
                  videoCount: sample?.videoCount ?? 0,
                  mediaModel: sample?.mediaModel || 'gpt-image-2',
                  aspectRatio: sample?.aspectRatio || '1:1',
                  resolution: sample?.resolution || '1K',
                  draftQuantity: sample?.draftQuantity || 1,
                  estimatedCredits: sample?.estimatedCredits || 1,
                })
              }
            }

            let createdCount = 0
            for (let idx = 0; idx < newMilestonesData.length; idx++) {
              const m = newMilestonesData[idx]
              const actualDayNumber = nextBatchStartDay + idx
              if (actualDayNumber > targetDurationDays)
                break

              const dayOffset = actualDayNumber - 1
              const scheduledDate = new Date(baseDate.getTime() + dayOffset * 86400000)
              if (m.postTime) {
                const [h, min] = m.postTime.split(':').map(Number)
                if (!isNaN(h))
                  setPostTimeInVietnam(scheduledDate, h, min || 0)
              }

              await this.milestoneRepository.create({
                campaignId,
                userId: campaign.userId,
                dayNumber: actualDayNumber,
                scheduledDate,
                postTime: m.postTime || '19:00',
                topic: m.topic,
                brief: m.brief || '',
                contentType: m.contentType || 'SHORT_FORM',
                assetType: m.assetType || 'SINGLE_IMAGE',
                imageCount: m.imageCount ?? (m.assetType === 'MULTI_IMAGE' ? 3 : 1),
                videoCount: m.videoCount ?? (m.assetType === 'VIDEO' ? 1 : 0),
                mediaModel: m.mediaModel || 'gpt-image-2',
                aspectRatio: m.aspectRatio || '1:1',
                resolution: m.resolution || '1K',
                durationSeconds: m.durationSeconds,
                draftQuantity: m.draftQuantity || 1,
                estimatedCredits: m.estimatedCredits || 1,
                platformOverrides: m.platformOverrides,
                preScheduleHours,
                status: MilestoneStatus.PENDING,
              })
              createdCount++
            }

            await this.campaignRepository.updateById(campaignId, {
              totalPosts: existingMilestones.length + createdCount,
            })

            this.logger.log(
              `Rolling Extension: Successfully extended campaign "${campaign.name}" with ${createdCount} new milestones (days ${nextBatchStartDay} to ${nextBatchStartDay + createdCount - 1}).`,
            )
          }
        }
        catch (err: any) {
          this.logger.error(`Error in handleRollingCampaignExtension for campaign ${campaign?.id}: ${err.message}`)
        }
      }
    }
    catch (err: any) {
      this.logger.error(`Error in handleRollingCampaignExtension: ${err.message}`)
    }
  }

}
