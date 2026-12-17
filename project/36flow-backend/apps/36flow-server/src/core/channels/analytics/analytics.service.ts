import type {
  AnalyticsAccountInput,
  AnalyticsWorkInput,
  ChannelAccountDataSnapshotPayload,
  ChannelAccountMetricsSnapshot,
  ChannelWorkAnalyticsResult,
  ChannelWorkDataSnapshotPayload,
} from '../platforms/platforms.interface'
import { Injectable, Logger, Optional } from '@nestjs/common'
import { ChannelAccountDataSnapshotRepository, ChannelWorkDataSnapshotRepository } from '@yikart/channel-db'
import { AccountType, AppException, ResponseCode } from '@yikart/common'
import { AccountRepository, PublishRecordRepository, PublishStatus } from '@yikart/mongodb'
import { PublishRecordReadService } from '../publish/records/publish-record-read.service'
import { AuthService } from '../auth/auth.service'
import { ChannelPlatformException, PlatformErrorCategory } from '../platforms/platforms.exception'
import { PlatformIntegrationRegistry } from '../platforms/platforms.registry'
import { RelayAccountException } from '../relay/relay-account.exception'

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name)

  constructor(
    private readonly registry: PlatformIntegrationRegistry,
    private readonly authService: AuthService,
    private readonly accountRepository: AccountRepository,
    private readonly accountSnapshotRepository: ChannelAccountDataSnapshotRepository,
    private readonly workSnapshotRepository: ChannelWorkDataSnapshotRepository,
    private readonly publishRecordRepository: PublishRecordRepository,
    @Optional() private readonly publishRecordReadService?: PublishRecordReadService,
  ) {}

  async fetchAccountAnalytics(
    userId: string,
    accountId: string,
    params?: { since?: Date, until?: Date },
  ) {
    const account = await this.accountRepository.getByIdAndUserId(accountId, userId)
    if (!account) {
      throw new AppException(ResponseCode.AccountNotFound)
    }
    const platform = account.type
    if (account.relayAccountRef) {
      throw new RelayAccountException(account.relayAccountRef, accountId)
    }
    const provider = this.registry.getAnalytics(platform)
    if (!provider) {
      return { platform, accountId, snapshots: [], message: 'Analytics not supported' }
    }

    const credential = await this.authService.getValidCredential(accountId, userId)

    const input: AnalyticsAccountInput = {
      accountId,
      platform,
      credential: {
        accessToken: credential.accessToken,
        refreshToken: credential.refreshToken,
        expiresAt: credential.expiresAt,
        scope: credential.scope,
        platformUid: account.uid,
        account: account.account,
      },
      since: params?.since,
      until: params?.until,
    }

    let result: Awaited<ReturnType<typeof provider.fetchAccountAnalytics>>
    try {
      result = await provider.fetchAccountAnalytics(input)
    }
    catch (error) {
      if (!(
        platform === AccountType.YouTube
        && error instanceof ChannelPlatformException
        && error.category === PlatformErrorCategory.Auth
      )) {
        await this.authService.markAccountOfflineForCredentialFailure(accountId, error, 'platform_auth_failed')
        throw error
      }

      const refreshedCredential = await this.authService.refreshCredential(accountId, userId)
      try {
        result = await provider.fetchAccountAnalytics({
          ...input,
          credential: {
            ...input.credential,
            accessToken: refreshedCredential.accessToken,
            refreshToken: refreshedCredential.refreshToken,
            expiresAt: refreshedCredential.expiresAt,
            scope: refreshedCredential.scope,
          },
        })
      }
      catch (retryError) {
        await this.authService.markAccountOfflineForCredentialFailure(accountId, retryError, 'platform_auth_failed')
        throw retryError
      }
    }
    const savedSnapshots = await this.saveAccountSnapshots(
      userId,
      platform,
      accountId,
      result.snapshots,
      result.rawResponse,
    )
    const latestSnapshot = savedSnapshots[savedSnapshots.length - 1]

    if (latestSnapshot?.metrics) {
      await this.syncAccountMetrics(accountId, latestSnapshot.metrics, latestSnapshot.fetchedAt)
    }

    return {
      platform,
      accountId,
      profile: latestSnapshot?.profile ?? result.profile,
      metrics: latestSnapshot?.metrics ?? result.metrics,
      snapshots: savedSnapshots,
      extra: latestSnapshot?.extra ?? result.extra,
      snapshotId: latestSnapshot?.id,
      fetchedAt: latestSnapshot?.fetchedAt,
    }
  }

  async fetchWorkAnalytics(
    userId: string,
    platform: AccountType,
    platformWorkId: string,
    accountId?: string,
    params?: { since?: Date, until?: Date },
  ) {
    if (!accountId) {
      return { platform, accountId, platformWorkId, snapshots: [], message: 'Account required' }
    }

    const account = await this.getPlatformAccount(userId, accountId, platform)
    const provider = this.registry.getAnalytics(platform)
    let platformResult: ChannelWorkAnalyticsResult | undefined
    let platformError: unknown

    if (provider?.fetchWorkAnalytics) {
      try {
        const credential = await this.getCredentialContext(accountId, userId, account)
        const input: AnalyticsWorkInput = {
          accountId,
          platformWorkId,
          platform,
          credential,
          since: params?.since,
          until: params?.until,
        }
        platformResult = await this.callPlatformProvider(accountId, () => provider.fetchWorkAnalytics!(input))
        if (this.hasWorkAnalyticsData(platformResult)) {
          return this.toWorkAnalyticsResponse(
            userId,
            platform,
            platformWorkId,
            accountId,
            platformResult,
          )
        }
      }
      catch (error) {
        platformError = error
        this.logger.error(
          error,
          `Fetch channel work analytics from platform failed: platform=${platform}, accountId=${accountId}, platformWorkId=${platformWorkId}`,
        )
      }
    }

    if (platformError) {
      throw platformError
    }
    if (platformResult) {
      return this.toWorkAnalyticsResponse(userId, platform, platformWorkId, accountId, platformResult)
    }

    return { platform, accountId, platformWorkId, snapshots: [], message: 'Work analytics not supported' }
  }

  private async toWorkAnalyticsResponse(
    userId: string,
    platform: AccountType,
    platformWorkId: string,
    accountId: string | undefined,
    result: ChannelWorkAnalyticsResult,
  ) {
    const savedSnapshots = await this.saveWorkSnapshots(
      userId,
      platform,
      platformWorkId,
      accountId,
      result.snapshots,
      result.rawResponse,
    )
    const latestSnapshot = savedSnapshots[savedSnapshots.length - 1]

    return {
      platform,
      accountId,
      platformWorkId,
      work: latestSnapshot?.work ?? result.work,
      metrics: latestSnapshot?.metrics ?? result.metrics,
      snapshots: savedSnapshots,
      extra: latestSnapshot?.extra ?? result.extra,
      snapshotId: latestSnapshot?.id,
      fetchedAt: latestSnapshot?.fetchedAt,
    }
  }

  private hasWorkAnalyticsData(result: ChannelWorkAnalyticsResult) {
    return result.snapshots.length > 0 || Boolean(result.metrics)
  }

  private async getPlatformAccount(userId: string, accountId: string, platform: AccountType) {
    const account = await this.accountRepository.getByIdAndUserId(accountId, userId)
    if (!account) {
      throw new AppException(ResponseCode.AccountNotFound)
    }
    if (account.type !== platform) {
      throw new AppException(ResponseCode.ChannelAuthPlatformMismatch)
    }
    if (account.relayAccountRef) {
      throw new RelayAccountException(account.relayAccountRef, accountId)
    }
    return account
  }

  private async getCredentialContext(
    accountId: string,
    userId: string,
    account: { uid?: string, account?: string },
  ) {
    const credential = await this.authService.getValidCredential(accountId, userId)
    return {
      accessToken: credential.accessToken,
      refreshToken: credential.refreshToken,
      expiresAt: credential.expiresAt,
      scope: credential.scope,
      platformUid: account.uid,
      account: account.account,
    }
  }

  private async callPlatformProvider<T>(accountId: string, action: () => Promise<T>): Promise<T> {
    try {
      return await action()
    }
    catch (error) {
      await this.authService.markAccountOfflineForCredentialFailure(accountId, error, 'platform_auth_failed')
      throw error
    }
  }

  private async saveAccountSnapshots(
    userId: string,
    platform: AccountType,
    accountId: string,
    snapshots: ChannelAccountDataSnapshotPayload[],
    rawResponse?: unknown,
  ) {
    if (snapshots.length === 0) {
      return []
    }
    return this.accountSnapshotRepository.createMany(
      snapshots.map(snapshot => ({
        userId,
        platform,
        accountId,
        platformUid: snapshot.platformUid,
        snapshotAt: snapshot.snapshotAt,
        fetchedAt: snapshot.fetchedAt ?? new Date(),
        periodStartAt: snapshot.periodStartAt,
        periodEndAt: snapshot.periodEndAt,
        profile: snapshot.profile,
        metrics: snapshot.metrics,
        extra: snapshot.extra,
        rawResponse: snapshot.rawResponse ?? rawResponse,
      })),
    )
  }

  private async saveWorkSnapshots(
    userId: string,
    platform: AccountType,
    platformWorkId: string,
    accountId: string | undefined,
    snapshots: ChannelWorkDataSnapshotPayload[],
    rawResponse?: unknown,
  ) {
    if (snapshots.length === 0) {
      return []
    }
    return this.workSnapshotRepository.createMany(
      snapshots.map(snapshot => ({
        userId,
        platform,
        accountId,
        platformWorkId: snapshot.platformWorkId ?? platformWorkId,
        snapshotAt: snapshot.snapshotAt,
        fetchedAt: snapshot.fetchedAt ?? new Date(),
        periodStartAt: snapshot.periodStartAt,
        periodEndAt: snapshot.periodEndAt,
        work: snapshot.work,
        metrics: snapshot.metrics,
        extra: snapshot.extra,
        rawResponse: snapshot.rawResponse ?? rawResponse,
      })),
    )
  }

  private async syncAccountMetrics(accountId: string, metrics: ChannelAccountMetricsSnapshot, fetchedAt: Date) {
    const update: {
      fansCount?: number
      followingCount?: number
      workCount?: number
      readCount?: number
      likeCount?: number
      collectCount?: number
      forwardCount?: number
      commentCount?: number
      lastStatsTime: Date
    } = {
      lastStatsTime: fetchedAt,
    }
    if (metrics.fansCount !== undefined) {
      update.fansCount = metrics.fansCount
    }
    if (metrics.followingCount !== undefined) {
      update.followingCount = metrics.followingCount
    }
    if (metrics.workCount !== undefined) {
      update.workCount = metrics.workCount
    }
    if (metrics.readCount !== undefined) {
      update.readCount = metrics.readCount
    }
    if (metrics.likeCount !== undefined) {
      update.likeCount = metrics.likeCount
    }
    if (metrics.collectCount !== undefined) {
      update.collectCount = metrics.collectCount
    }
    if (metrics.forwardCount !== undefined) {
      update.forwardCount = metrics.forwardCount
    }
    if (metrics.commentCount !== undefined) {
      update.commentCount = metrics.commentCount
    }
    await this.accountRepository.updateById(accountId, update)
  }

  async getContentAnalyticsOverview(
    userId: string,
    query: {
      businessId?: string
      platform?: string
      startDate?: string
      endDate?: string
    },
  ) {
    const now = new Date()
    let start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    let end = now

    if (query.startDate) {
      start = new Date(query.startDate)
    }
    if (query.endDate) {
      end = new Date(`${query.endDate}T23:59:59.999Z`)
    }

    let accountIds: string[] | undefined
    if (query.businessId) {
      const userAccounts = await this.accountRepository.getUserAccounts(userId)
      if (Array.isArray(userAccounts)) {
        accountIds = userAccounts
          .filter((a: any) => !a.businessId || a.businessId === query.businessId || a.groupId === query.businessId)
          .map((a: any) => a.id || a._id?.toString())
          .filter(Boolean)
      }
    }

    const filterConditions: any = {
      userId,
      ...(query.platform && query.platform !== 'all' ? { accountType: query.platform as any } : {}),
      status: { $in: [PublishStatus.Published, PublishStatus.Publishing] },
      $or: [
        { publishTime: { $gte: start, $lte: end } },
        { createdAt: { $gte: start, $lte: end } },
      ],
    }

    let rawRecords: any[] = []
    try {
      rawRecords = await (this.publishRecordRepository as any).publishRecordModel
        .find(filterConditions)
        .sort({ createdAt: -1 })
        .lean({ virtuals: true })
        .exec()
    } catch {
      rawRecords = await this.publishRecordRepository.listByFilter({
        userId,
        ...(query.platform && query.platform !== 'all' ? { accountType: query.platform as any } : {}),
        time: [start, end],
        status: PublishStatus.Published,
      })
    }

    if (this.publishRecordReadService) {
      try {
        const relayQuery: any = {
          accountType: query.platform && query.platform !== 'all' ? query.platform as any : undefined,
          time: [start, end],
        }
        const relayRecords = await (this.publishRecordReadService as any).listRelayRecords(userId, '/v2/channels/publish/records', relayQuery)
        if (Array.isArray(relayRecords) && relayRecords.length > 0) {
          const existingIds = new Set(rawRecords.map(r => r.id || r._id?.toString()))
          for (const rr of relayRecords) {
            const rId = rr.id || rr._id?.toString()
            if (!existingIds.has(rId)) {
              rawRecords.push(rr)
              existingIds.add(rId)
            }
          }
        }
      } catch (relayErr: any) {
        this.logger.warn(`Failed to fetch relay records for analytics: ${relayErr.message}`)
      }
    }

    const records = accountIds && accountIds.length > 0
      ? rawRecords.filter(r => !r.accountId || accountIds?.includes(r.accountId))
      : rawRecords

    const publishWork = records.length
    let views = 0
    let like = 0
    let comment = 0
    let share = 0
    let favorite = 0

    const platformStats: Record<string, { publishWork: number, views: number, like: number, comment: number, share: number, favorite: number }> = {}
    const dailyMap: Record<string, { views: number, like: number, comment: number, share: number, favorite: number }> = {}

    // Pre-fill dates in range
    const curr = new Date(start)
    while (curr <= end) {
      const dateKey = curr.toISOString().split('T')[0]
      dailyMap[dateKey] = { views: 0, like: 0, comment: 0, share: 0, favorite: 0 }
      curr.setDate(curr.getDate() + 1)
    }

    const worksWithMetrics = records.map((r) => {
      const option: any = (r as any).dataOption || (r as any).option || {}
      const meta: any = (r as any).linkMeta || {}
      const rViews = Number(option['views'] || meta['views'] || 0)
      const rLike = Number(option['like'] || meta['like'] || 0)
      const rComment = Number(option['comment'] || meta['comment'] || 0)
      const rShare = Number(option['share'] || meta['share'] || 0)
      const rFavorite = Number(option['favorite'] || meta['favorite'] || 0)

      views += rViews
      like += rLike
      comment += rComment
      share += rShare
      favorite += rFavorite

      const plat = (r.accountType || 'other').toString()
      if (!platformStats[plat]) {
        platformStats[plat] = { publishWork: 0, views: 0, like: 0, comment: 0, share: 0, favorite: 0 }
      }
      platformStats[plat].publishWork += 1
      platformStats[plat].views += rViews
      platformStats[plat].like += rLike
      platformStats[plat].comment += rComment
      platformStats[plat].share += rShare
      platformStats[plat].favorite += rFavorite

      const dayKey = r.publishTime
        ? new Date(r.publishTime).toISOString().split('T')[0]
        : (r.createdAt ? new Date(r.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0])
      if (dailyMap[dayKey]) {
        dailyMap[dayKey].views += rViews
        dailyMap[dayKey].like += rLike
        dailyMap[dayKey].comment += rComment
        dailyMap[dayKey].share += rShare
        dailyMap[dayKey].favorite += rFavorite
      }

      return {
        id: r.id || r._id?.toString(),
        title: r.title || 'Bài viết tự động',
        desc: r.desc,
        accountType: r.accountType,
        coverUrl: r.coverUrl || (r.imgUrlList && r.imgUrlList[0]) || '',
        videoUrl: r.videoUrl,
        workLink: r.workLink,
        publishTime: r.publishTime || r.createdAt,
        views: rViews,
        like: rLike,
        comment: rComment,
        share: rShare,
        favorite: rFavorite,
      }
    })

    const dailyTrend = Object.keys(dailyMap).sort().map(date => ({
      date,
      ...dailyMap[date],
    }))

    const topGrowingWorks = worksWithMetrics.sort((a, b) => {
      if (b.views !== a.views) return b.views - a.views
      const timeA = a.publishTime ? new Date(a.publishTime).getTime() : 0
      const timeB = b.publishTime ? new Date(b.publishTime).getTime() : 0
      return timeB - timeA
    }).slice(0, 15)

    const platformContribution = Object.keys(platformStats).map((p) => {
      const stats = platformStats[p]
      return {
        platform: p,
        publishWork: stats.publishWork,
        views: stats.views,
        like: stats.like,
        comment: stats.comment,
        share: stats.share,
        favorite: stats.favorite,
        percent: views > 0 ? Math.round((stats.views / views) * 100) : 0,
      }
    })

    const averageGrowthPerPost = Object.keys(platformStats).map((p) => {
      const stats = platformStats[p]
      const count = Math.max(1, stats.publishWork)
      return {
        platform: p,
        avgViews: Math.round(stats.views / count),
        avgLike: Math.round(stats.like / count),
        avgComment: Math.round(stats.comment / count),
        avgShare: Math.round(stats.share / count),
      }
    })

    const totalDays = Math.max(1, dailyTrend.length)
    const dailyAverage = Math.round(views / totalDays)
    let highestGrowthDate = '--'
    let maxDayViews = 0
    dailyTrend.forEach((d) => {
      if (d.views > maxDayViews) {
        maxDayViews = d.views
        highestGrowthDate = d.date
      }
    })

    return {
      coreOverview: {
        publishWork,
        views,
        like,
        comment,
        share,
        favorite,
      },
      dailyTrend,
      dailyTrendStats: {
        totalGrowth: views,
        dailyAverage,
        highestGrowthDate,
      },
      platformContribution,
      averageGrowthPerPost,
      topGrowingWorks,
      updatedAt: new Date().toISOString(),
    }
  }
}
