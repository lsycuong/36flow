import type {
  CallChannelEngagementFunctionParams,
  ChannelPlatformParams,
  ChannelPublishTaskParams,
  ChannelWorkParams,
  CreateChannelPublishFlowParams,
  DirectPublishParams,
  GetChannelAccountAnalyticsParams,
  GetChannelPublishRecordParams,
  GetChannelPublishRecordByFlowIdParams,
  GetChannelPublishRecordByRecordIdParams,
  GetChannelPublishRecordByTaskIdParams,
  GetChannelWorkLinkInfoParams,
  ListBilibiliChannelPlatformCategoriesParams,
  ListChannelEngagementCommentsParams,
  ListChannelPublishRecordsParams,
  ListChannelWorksParams,
  ListYoutubeChannelPlatformCategoriesParams,
  RequestChannelPublishUpdateParams,
  SubmitChannelEngagementCommentParams,
  UpdateChannelPublishAtParams,
  VerifyChannelWorkOwnershipParams,
} from './channels-mcp.schema'
import { Injectable, Logger, Optional } from '@nestjs/common'
import { config } from '../../../config'
import { RelayAccountException } from '../relay/relay-account.exception'
import { RelayClientService, resolvePlatformMediaDimensionRules } from '../relay/relay-client.service'
import { AccountService } from '../accounts/account.service'
import { AccountType, AppException, ResponseCode } from '@yikart/common'
import { PublishRecordSource, PublishStatus, UserRepository } from '@yikart/mongodb'
import { AnalyticsService } from '../analytics/analytics.service'
import { EngagementService } from '../engagement/engagement.service'
import { PlatformIntegrationRegistry } from '../platforms/platforms.registry'
import { PlatformsService } from '../platforms/platforms.service'
import { PublishFlowService } from '../publish/flows/publish-flow.service'
import { PublishRecordReadService } from '../publish/records/publish-record-read.service'
import { PublishTaskService } from '../publish/tasks/publish-task.service'
import { WorkService } from '../works/work.service'

@Injectable()
export class ChannelsMcpService {
  private readonly logger = new Logger(ChannelsMcpService.name)

  constructor(
    private readonly publishFlowService: PublishFlowService,
    private readonly publishTaskService: PublishTaskService,
    private readonly recordReadService: PublishRecordReadService,
    private readonly analyticsService: AnalyticsService,
    private readonly engagementService: EngagementService,
    private readonly workService: WorkService,
    private readonly registry: PlatformIntegrationRegistry,
    private readonly platformsService: PlatformsService,
    @Optional() private readonly relayClientService?: RelayClientService,
    @Optional() private readonly accountService?: AccountService,
    @Optional() private readonly userRepository?: UserRepository,
  ) {}

  async createChannelPublishFlow(userId: string, params: CreateChannelPublishFlowParams) {
    return this.publishFlowService.createFlow(userId, {
      ...params,
      context: {
        ...params.context,
        source: PublishRecordSource.Mcp,
      },
    })
  }

  async listChannelPublishRecords(userId: string, params: ListChannelPublishRecordsParams) {
    return this.recordReadService.listByUserId(userId, params)
  }

  async listPublishHistory(userId: string, params: ListChannelPublishRecordsParams) {
    return this.listChannelPublishRecords(userId, params)
  }

  async getChannelPublishRecord(userId: string, params: GetChannelPublishRecordParams) {
    if (params.recordId) {
      return this.recordReadService.getDetail(params.recordId, userId)
    }
    if (params.taskId) {
      return this.recordReadService.getByTaskId(userId, params.taskId)
    }
    if (params.flowId) {
      return this.recordReadService.getByFlowId(userId, params.flowId)
    }
    return null
  }

  async getChannelPublishRecordByRecordId(userId: string, params: GetChannelPublishRecordByRecordIdParams) {
    const record = await this.recordReadService.getDetail(params.recordId, userId)
    if (!record) {
      throw new AppException(ResponseCode.PublishRecordNotFound)
    }
    return record
  }

  async getChannelPublishRecordByTaskId(userId: string, params: GetChannelPublishRecordByTaskIdParams) {
    return this.recordReadService.getByTaskId(userId, params.taskId)
  }

  async getChannelPublishRecordByFlowId(userId: string, params: GetChannelPublishRecordByFlowIdParams) {
    return this.recordReadService.getByFlowId(userId, params.flowId)
  }

  async publishChannelTaskNow(userId: string, params: ChannelPublishTaskParams) {
    await this.publishTaskService.publishNow(userId, params.taskId)
    return { taskId: params.taskId }
  }

  async cancelChannelPublishTask(userId: string, params: ChannelPublishTaskParams) {
    await this.publishTaskService.cancelTask(userId, params.taskId)
    return { taskId: params.taskId }
  }

  async updateChannelPublishAt(userId: string, params: UpdateChannelPublishAtParams) {
    await this.publishTaskService.updatePublishAt(userId, params.taskId, params.publishAt)
    return { taskId: params.taskId, publishAt: params.publishAt }
  }

  async requestChannelPublishUpdate(userId: string, params: RequestChannelPublishUpdateParams) {
    await this.publishTaskService.requestUpdate(userId, params.taskId, params.data)
    return { taskId: params.taskId }
  }

  async listChannelPlatforms() {
    return this.registry.listMetadata().map(item => ({
      platform: item.platform,
      displayName: item.displayName,
      authType: item.authType,
      status: item.status,
      capabilities: {
        auth: item.capabilities.auth,
        publish: item.capabilities.publish,
      },
    }))
  }

  async getChannelPlatform(params: ChannelPlatformParams) {
    const platform = this.registry.listMetadata()
      .find(item => item.platform === params.platform)
    if (!platform) {
      throw new AppException(ResponseCode.PlatformNotSupported, { platform: params.platform })
    }
    return platform
  }

  async listBilibiliChannelPlatformCategories(userId: string, params: ListBilibiliChannelPlatformCategoriesParams) {
    return this.platformsService.getAccountValues(
      userId,
      params.accountId,
      'tid',
    )
  }

  async listYoutubeChannelPlatformCategories(userId: string, params: ListYoutubeChannelPlatformCategoriesParams) {
    return this.platformsService.getAccountValues(
      userId,
      params.accountId,
      'categoryId',
      {
        id: params.id,
        regionCode: params.regionCode,
      },
    )
  }

  async getChannelWorkLinkInfo(userId: string, params: GetChannelWorkLinkInfoParams) {
    return this.workService.getLinkInfo(userId, params.platform, params.link, params.accountId)
  }

  async listChannelWorks(userId: string, params: ListChannelWorksParams) {
    return this.workService.listWorks(userId, params.platform, params.accountId, params.pagination)
  }

  async getChannelWorkDetail(userId: string, params: ChannelWorkParams) {
    return this.workService.getDetail(userId, params.platform, params.platformWorkId, params.accountId)
  }

  async verifyChannelWorkOwnership(userId: string, params: VerifyChannelWorkOwnershipParams) {
    return this.workService.verifyOwnership(userId, params.platform, params.platformWorkId, params.candidateAccountId)
  }

  async getChannelAccountAnalytics(userId: string, params: GetChannelAccountAnalyticsParams) {
    return this.analyticsService.fetchAccountAnalytics(userId, params.accountId, {
      since: params.since,
      until: params.until,
    })
  }

  async getChannelWorkAnalytics(userId: string, params: ChannelWorkParams) {
    return this.analyticsService.fetchWorkAnalytics(userId, params.platform, params.platformWorkId, params.accountId)
  }

  async listChannelEngagementComments(userId: string, params: ListChannelEngagementCommentsParams) {
    return this.engagementService.listComments(userId, params.platform, params.platformWorkId, params.accountId, params.pagination)
  }

  async submitChannelEngagementComment(userId: string, params: SubmitChannelEngagementCommentParams) {
    return this.engagementService.createComment(
      userId,
      params.accountId,
      params.platform,
      params.platformWorkId,
      params.content,
      params.parentCommentId,
    )
  }

  async callChannelEngagementFunction(userId: string, params: CallChannelEngagementFunctionParams) {
    return this.engagementService.callFunction(userId, params.accountId, {
      platform: params.platform,
      name: params.name,
      data: params.data,
    })
  }

  /**
   * Directly publish content to one or more social channel accounts.
   * Builds a publish flow, fires it, and optionally polls for per-task results.
   * Returns a list of PublishRecordResult objects (one per accountId).
   */
  async directPublish(userId: string, params: DirectPublishParams) {
    const accountIdList = params.accountIds
      .split(',')
      .map(id => id.trim())
      .filter(Boolean)

    if (accountIdList.length === 0) {
      throw new AppException(ResponseCode.ValidationFailed, { message: 'accountIds must not be empty' })
    }

    // Build media array for the publish flow content
    const media = (params.mediaUrls || []).map(url => ({ url }))
    const cover = params.coverUrl ? { url: params.coverUrl } : undefined

    // Create one flow item per accountId
    const items = accountIdList.map(accountId => ({
      accountId,
      platform: params.platform,
    }))

    let flowId: string
    let isRelay = false
    let relayAccountMap: Map<string, string> | undefined
    let userApiKey: string | undefined

    try {
      const flow = await this.publishFlowService.createFlow(userId, {
        content: {
          title: params.title,
          body: params.body,
          media,
          cover,
        },
        publishAt: new Date(),
        items,
        context: { source: PublishRecordSource.Mcp },
      })
      flowId = flow.flowId
      this.logger.log(`directPublish: created flowId=${flowId} for userId=${userId} accounts=${accountIdList.join(',')}`)
    }
    catch (err: any) {
      if (err instanceof RelayAccountException && config.relay && this.relayClientService?.enabled) {
        this.logger.log('directPublish: account requires relay, proxying flow to relay server...')
        try {
          isRelay = true
          relayAccountMap = err.accountIdMap
          userApiKey = this.userRepository ? await this.userRepository.getUserRelayApiKey(userId) : undefined

          const platform = String(params.platform || '').toLowerCase()
          const isTikTok = platform === 'tiktok'
          const dimensionRules = resolvePlatformMediaDimensionRules(platform)

          // Upload any media to relay CDN (with platform-specific dimensions)
          const relayMedia: Array<{ url: string }> = []
          for (const m of media) {
            try {
              const cdnUrl = await this.relayClientService.uploadFileFromLocalUrl(m.url, dimensionRules, userApiKey || undefined)
              relayMedia.push({ url: cdnUrl })
            } catch (upErr: any) {
              this.logger.warn(`Failed to upload media ${m.url} to relay CDN: ${upErr.message}`)
              relayMedia.push(m)
            }
          }

          let relayCover = cover
          if (cover?.url) {
            try {
              const cdnUrl = await this.relayClientService.uploadFileFromLocalUrl(cover.url, dimensionRules, userApiKey || undefined)
              relayCover = { url: cdnUrl }
            } catch (upErr: any) {
              this.logger.warn(`Failed to upload cover ${cover.url} to relay CDN: ${upErr.message}`)
            }
          }

          if (isTikTok && relayMedia.length === 1) {
            relayMedia.push(relayMedia[0])
          }

          const relayItems = items.map(it => ({
            ...it,
            accountId: err.accountIdMap.get(it.accountId) || it.accountId,
            ...(isTikTok ? { option: { auto_add_music: true } } : {}),
          }))

          const relayRes = await this.relayClientService.post<{ flowId?: string, flow?: { flowId: string } }>(
            '/v2/channels/publish/flows',
            {
              content: {
                title: params.title || '',
                body: params.body,
                media: relayMedia,
                cover: relayCover,
              },
              publishAt: new Date().toISOString(),
              items: relayItems,
              context: { source: PublishRecordSource.Mcp },
            },
            userApiKey || undefined,
          )
          flowId = relayRes?.flowId || relayRes?.flow?.flowId || ''
          this.logger.log(`directPublish: relay flow created with flowId=${flowId}`)
        }
        catch (relayErr: any) {
          this.logger.error(`directPublish: relay proxy failed: ${relayErr.message}`)
          return accountIdList.map(accountId => ({
            accountId,
            platform: params.platform,
            status: 'failed',
            errorMsg: `Relay publishing failed: ${relayErr.message}`,
            title: params.title,
            workLink: null,
            publishTime: null,
          }))
        }
      }
      else {
        this.logger.error(`directPublish: createFlow failed: ${err.message}`)
        // Return failure results for all accounts
        return accountIdList.map(accountId => ({
          accountId,
          platform: params.platform,
          status: 'failed',
          errorMsg: err.message || 'Failed to create publish flow',
          title: params.title,
          workLink: null,
          publishTime: null,
        }))
      }
    }

    // If waitForResult is false, return immediately with pending status
    if (!params.waitForResult) {
      return accountIdList.map(accountId => ({
        accountId,
        platform: params.platform,
        status: 'pending',
        errorMsg: null,
        title: params.title,
        workLink: null,
        publishTime: null,
        flowId,
      }))
    }

    // Poll for publish results — up to 120s for relay/video, 60s for standard text/image
    const hasVideo = (params.mediaUrls || []).length > 0 && params.coverUrl != null
    const maxWaitMs = isRelay ? 120_000 : (hasVideo ? 120_000 : 60_000)
    const pollIntervalMs = 5_000
    const startTime = Date.now()

    const terminalStatuses = new Set([
      PublishStatus.Published,
      PublishStatus.Failed,
      PublishStatus.Canceled,
    ])

    while (Date.now() - startTime < maxWaitMs) {
      await new Promise(resolve => setTimeout(resolve, pollIntervalMs))
      try {
        const records = await this.recordReadService.listByUserId(userId, { flowId })
        let rawList = Array.isArray(records) ? records : ((records as any)?.list || (records as any)?.records || [])

        if (isRelay && rawList.length === 0 && this.relayClientService?.enabled) {
          try {
            const relayRecords = await this.relayClientService.get<any>('/v2/channels/publish/records', { flowId }, userApiKey || undefined)
            rawList = Array.isArray(relayRecords) ? relayRecords : (relayRecords?.data || relayRecords?.list || relayRecords?.records || [])
          }
          catch (e: any) {
            this.logger.warn(`directPublish relay poll error: ${e.message}`)
          }
        }

        // Strictly filter by flowId to avoid false matches from other flows
        const recordList = flowId ? rawList.filter((r: any) => r.flowId === flowId) : rawList

        // Check if all accountIds have a terminal record for THIS flow
        const allDone = recordList.length > 0 && accountIdList.every(aid => {
          const relayRef = relayAccountMap?.get(aid)
          return recordList.some((r: any) => (!flowId || r.flowId === flowId) && (r.accountId === aid || (relayRef && r.accountId === relayRef)) && terminalStatuses.has(r.status))
        })

        if (allDone) {
          return accountIdList.map((accountId) => {
            const relayRef = relayAccountMap?.get(accountId)
            const rec = recordList.find((r: any) => (!flowId || r.flowId === flowId) && (r.accountId === accountId || (relayRef && r.accountId === relayRef)))
            const isSuccess = rec?.status === PublishStatus.Published
            return {
              accountId,
              platform: params.platform,
              status: isSuccess ? 'success' : 'failed',
              errorMsg: rec?.errorMsg || null,
              title: rec?.title || params.title,
              workLink: rec?.workLink || null,
              publishTime: rec?.publishTime || null,
              flowId,
            }
          })
        }
      }
      catch (err: any) {
        this.logger.warn(`directPublish poll error: ${err.message}`)
      }
    }

    // Timed out — return whatever we have so far
    this.logger.warn(`directPublish: polling timed out for flowId=${flowId}`)
    try {
      const records = await this.recordReadService.listByUserId(userId, { flowId })
      let rawList = Array.isArray(records) ? records : ((records as any)?.list || (records as any)?.records || [])

      if (isRelay && rawList.length === 0 && this.relayClientService?.enabled) {
        try {
          const relayRecords = await this.relayClientService.get<any>('/v2/channels/publish/records', { flowId }, userApiKey || undefined)
          rawList = Array.isArray(relayRecords) ? relayRecords : (relayRecords?.data || relayRecords?.list || relayRecords?.records || [])
        }
        catch (e: any) {
          this.logger.warn(`directPublish relay poll timeout error: ${e.message}`)
        }
      }

      const recordList = flowId ? rawList.filter((r: any) => r.flowId === flowId) : rawList

      return accountIdList.map((accountId) => {
        const relayRef = relayAccountMap?.get(accountId)
        const rec = recordList.find((r: any) => (!flowId || r.flowId === flowId) && (r.accountId === accountId || (relayRef && r.accountId === relayRef)))
        const isSuccess = rec?.status === PublishStatus.Published
        const isFailed = rec?.status === PublishStatus.Failed || rec?.status === PublishStatus.Canceled
        return {
          accountId,
          platform: params.platform,
          status: isSuccess ? 'success' : isFailed ? 'failed' : 'pending',
          errorMsg: isFailed ? (rec?.errorMsg || 'Publish failed') : isSuccess ? null : (rec?.errorMsg || 'Publish is still in progress on relay server. Check publish history or channel page shortly.'),
          title: rec?.title || params.title,
          workLink: rec?.workLink || null,
          publishTime: rec?.publishTime || null,
          flowId,
        }
      })
    }
    catch {
      return accountIdList.map(accountId => ({
        accountId,
        platform: params.platform,
        status: 'pending',
        errorMsg: 'Timed out waiting for publish result. Check publish history.',
        title: params.title,
        workLink: null,
        publishTime: null,
        flowId,
      }))
    }
  }

  async listChannelCandidates(userId: string) {
    if (!this.accountService) return []
    return this.accountService.listChannelCandidates(userId)
  }
}

