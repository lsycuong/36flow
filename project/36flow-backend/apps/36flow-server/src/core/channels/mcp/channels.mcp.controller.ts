import type { z } from 'zod'
import { Injectable } from '@nestjs/common'
import { getUser, toTextResult, toYamlTextResult } from '@yikart/common'
import { Tool } from '@yikart/nest-mcp'
import { ChannelAccountAnalyticsVo, ChannelWorkAnalyticsVo } from '../analytics/analytics.vo'
import { ChannelCommentListVo, ChannelEngagementActionVo } from '../engagement/engagement.vo'
import { ChannelPublishRecordVo } from '../publish/records/publish-record.vo'
import { ChannelWorkDataVo, ChannelWorkListVo, ChannelWorkOwnershipVo } from '../works/works.vo'
import {
  CallChannelEngagementFunctionSchema,
  ChannelPlatformSchema,
  ChannelPublishTaskSchema,
  ChannelWorkSchema,
  CreateChannelPublishFlowSchema,
  DirectPublishSchema,
  GetChannelAccountAnalyticsSchema,
  GetChannelPublishRecordSchema,
  GetChannelWorkLinkInfoSchema,
  ListBilibiliChannelPlatformCategoriesSchema,
  ListChannelCandidatesSchema,
  ListChannelEngagementCommentsSchema,
  ListChannelPublishRecordsSchema,
  ListChannelWorksSchema,
  ListYoutubeChannelPlatformCategoriesSchema,
  RequestChannelPublishUpdateSchema,
  SubmitChannelEngagementCommentSchema,
  UpdateChannelPublishAtSchema,
  VerifyChannelWorkOwnershipSchema,
} from './channels-mcp.schema'
import { ChannelsMcpService } from './channels.mcp.service'

@Injectable()
export class ChannelsMcpController {
  constructor(private readonly channelsMcpService: ChannelsMcpService) {}

  @Tool({
    name: 'createChannelPublishFlow',
    description: 'Create a channels publish flow with the v2 channels input shape. Side Effect: yes.',
    parameters: CreateChannelPublishFlowSchema,
  })
  async createChannelPublishFlow(params: z.infer<typeof CreateChannelPublishFlowSchema>) {
    const user = getUser()
    return toYamlTextResult(await this.channelsMcpService.createChannelPublishFlow(user.id, params))
  }

  @Tool({
    name: 'listChannelPublishRecords',
    description: 'List historical publication records (logs/status of past published posts) for the authenticated user.',
    parameters: ListChannelPublishRecordsSchema,
  })
  async listChannelPublishRecords(params: z.infer<typeof ListChannelPublishRecordsSchema>) {
    const user = getUser()
    const records = await this.channelsMcpService.listChannelPublishRecords(user.id, params)
    return toYamlTextResult(
      records.map(record => ChannelPublishRecordVo.create(record)),
    )
  }

  @Tool({
    name: 'getChannelPublishRecord',
    description: 'Get one channels publish record by recordId, taskId, or flowId.',
    parameters: GetChannelPublishRecordSchema,
  })
  async getChannelPublishRecord(params: z.infer<typeof GetChannelPublishRecordSchema>) {
    const user = getUser()
    const record = await this.channelsMcpService.getChannelPublishRecord(user.id, params)
    return toYamlTextResult(record ? ChannelPublishRecordVo.create(record) : null)
  }

  @Tool({
    name: 'publishChannelTaskNow',
    description: 'Publish a channels task immediately. Side Effect: yes.',
    parameters: ChannelPublishTaskSchema,
  })
  async publishChannelTaskNow(params: z.infer<typeof ChannelPublishTaskSchema>) {
    const user = getUser()
    return toYamlTextResult(await this.channelsMcpService.publishChannelTaskNow(user.id, params))
  }

  @Tool({
    name: 'cancelChannelPublishTask',
    description: 'Cancel a channels publish task. Side Effect: yes.',
    parameters: ChannelPublishTaskSchema,
  })
  async cancelChannelPublishTask(params: z.infer<typeof ChannelPublishTaskSchema>) {
    const user = getUser()
    return toYamlTextResult(await this.channelsMcpService.cancelChannelPublishTask(user.id, params))
  }

  @Tool({
    name: 'updateChannelPublishAt',
    description: 'Update a channels publish task publish time. Side Effect: yes.',
    parameters: UpdateChannelPublishAtSchema,
  })
  async updateChannelPublishAt(params: z.infer<typeof UpdateChannelPublishAtSchema>) {
    const user = getUser()
    return toYamlTextResult(await this.channelsMcpService.updateChannelPublishAt(user.id, params))
  }

  @Tool({
    name: 'requestChannelPublishUpdate',
    description: 'Request an update for a published channels task using the v2 update data shape. Side Effect: yes.',
    parameters: RequestChannelPublishUpdateSchema,
  })
  async requestChannelPublishUpdate(params: z.infer<typeof RequestChannelPublishUpdateSchema>) {
    const user = getUser()
    return toYamlTextResult(await this.channelsMcpService.requestChannelPublishUpdate(user.id, params))
  }

  @Tool({
    name: 'listChannelPlatforms',
    description: 'List channels platform metadata, capabilities, publish limits, and option schemas.',
    parameters: undefined,
  })
  async listChannelPlatforms() {
    return toYamlTextResult(await this.channelsMcpService.listChannelPlatforms())
  }

  @Tool({
    name: 'getChannelPlatform',
    description: 'Get one channels platform metadata entry.',
    parameters: ChannelPlatformSchema,
  })
  async getChannelPlatform(params: z.infer<typeof ChannelPlatformSchema>) {
    return toYamlTextResult(await this.channelsMcpService.getChannelPlatform(params))
  }

  @Tool({
    name: 'listBilibiliChannelPlatformCategories',
    description: 'List Bilibili content categories currently supported by channels MCP.',
    parameters: ListBilibiliChannelPlatformCategoriesSchema,
  })
  async listBilibiliChannelPlatformCategories(params: z.infer<typeof ListBilibiliChannelPlatformCategoriesSchema>) {
    const user = getUser()
    return toYamlTextResult(await this.channelsMcpService.listBilibiliChannelPlatformCategories(user.id, params))
  }

  @Tool({
    name: 'listYoutubeChannelPlatformCategories',
    description: 'List YouTube content categories currently supported by channels MCP.',
    parameters: ListYoutubeChannelPlatformCategoriesSchema,
  })
  async listYoutubeChannelPlatformCategories(params: z.infer<typeof ListYoutubeChannelPlatformCategoriesSchema>) {
    const user = getUser()
    return toYamlTextResult(await this.channelsMcpService.listYoutubeChannelPlatformCategories(user.id, params))
  }

  @Tool({
    name: 'getChannelWorkLinkInfo',
    description: 'Resolve a work link through the channels work provider.',
    parameters: GetChannelWorkLinkInfoSchema,
  })
  async getChannelWorkLinkInfo(params: z.infer<typeof GetChannelWorkLinkInfoSchema>) {
    const user = getUser()
    return toYamlTextResult(
      ChannelWorkDataVo.create(await this.channelsMcpService.getChannelWorkLinkInfo(user.id, params)),
    )
  }

  @Tool({
    name: 'listChannelWorks',
    description: 'List works for a platform account through the channels work provider.',
    parameters: ListChannelWorksSchema,
  })
  async listChannelWorks(params: z.infer<typeof ListChannelWorksSchema>) {
    const user = getUser()
    return toYamlTextResult(
      ChannelWorkListVo.create(await this.channelsMcpService.listChannelWorks(user.id, params)),
    )
  }

  @Tool({
    name: 'getChannelWorkDetail',
    description: 'Get a platform work detail through the channels work provider.',
    parameters: ChannelWorkSchema,
  })
  async getChannelWorkDetail(params: z.infer<typeof ChannelWorkSchema>) {
    const user = getUser()
    return toYamlTextResult(
      ChannelWorkDataVo.create(await this.channelsMcpService.getChannelWorkDetail(user.id, params)),
    )
  }

  @Tool({
    name: 'verifyChannelWorkOwnership',
    description: 'Verify whether a platform work belongs to a candidate channels account.',
    parameters: VerifyChannelWorkOwnershipSchema,
  })
  async verifyChannelWorkOwnership(params: z.infer<typeof VerifyChannelWorkOwnershipSchema>) {
    const user = getUser()
    return toYamlTextResult(
      ChannelWorkOwnershipVo.create(await this.channelsMcpService.verifyChannelWorkOwnership(user.id, params)),
    )
  }

  @Tool({
    name: 'getChannelAccountAnalytics',
    description: 'Get channels account analytics through the platform analytics provider.',
    parameters: GetChannelAccountAnalyticsSchema,
  })
  async getChannelAccountAnalytics(params: z.infer<typeof GetChannelAccountAnalyticsSchema>) {
    const user = getUser()
    return toYamlTextResult(
      ChannelAccountAnalyticsVo.create(await this.channelsMcpService.getChannelAccountAnalytics(user.id, params)),
    )
  }

  @Tool({
    name: 'getChannelWorkAnalytics',
    description: 'Get channels work analytics through the platform analytics provider.',
    parameters: ChannelWorkSchema,
  })
  async getChannelWorkAnalytics(params: z.infer<typeof ChannelWorkSchema>) {
    const user = getUser()
    return toYamlTextResult(
      ChannelWorkAnalyticsVo.create(await this.channelsMcpService.getChannelWorkAnalytics(user.id, params)),
    )
  }

  @Tool({
    name: 'listChannelEngagementComments',
    description: 'List comments for a platform work through the channels engagement provider.',
    parameters: ListChannelEngagementCommentsSchema,
  })
  async listChannelEngagementComments(params: z.infer<typeof ListChannelEngagementCommentsSchema>) {
    const user = getUser()
    return toYamlTextResult(
      ChannelCommentListVo.create(await this.channelsMcpService.listChannelEngagementComments(user.id, params)),
    )
  }

  @Tool({
    name: 'submitChannelEngagementComment',
    description: 'Create a comment for a platform work through the channels engagement provider. Side Effect: yes.',
    parameters: SubmitChannelEngagementCommentSchema,
  })
  async submitChannelEngagementComment(params: z.infer<typeof SubmitChannelEngagementCommentSchema>) {
    const user = getUser()
    return toYamlTextResult(
      ChannelEngagementActionVo.create(await this.channelsMcpService.submitChannelEngagementComment(user.id, params)),
    )
  }

  @Tool({
    name: 'callChannelEngagementFunction',
    description: 'Call a channels engagement function. Side Effect: yes. data fields: delete_comment/hide_reply/unhide_reply use commentId; like/unlike/repost/undo_repost/bookmark/remove_bookmark use platformWorkId; quote uses platformWorkId and content; follow/unfollow use targetPlatformUid.',
    parameters: CallChannelEngagementFunctionSchema,
  })
  async callChannelEngagementFunction(params: z.infer<typeof CallChannelEngagementFunctionSchema>) {
    const user = getUser()
    return toYamlTextResult(
      ChannelEngagementActionVo.create(await this.channelsMcpService.callChannelEngagementFunction(user.id, params)),
    )
  }

  @Tool({
    name: 'directPublish',
    description: 'Publish social media content directly to one or more channel accounts now. Handles the full publish lifecycle and returns a result list per account. Use this when the user explicitly requests immediate publishing — do NOT use navigateToPublish in that case. After calling this tool, call outputTaskResult with action: "showPublishRecords" and include the returned records array so the UI can render the publish result card.',
    parameters: DirectPublishSchema,
  })
  async directPublish(params: z.infer<typeof DirectPublishSchema>) {
    const user = getUser()
    return toYamlTextResult(await this.channelsMcpService.directPublish(user.id, params))
  }

  @Tool({
    name: 'listChannelCandidates',
    description: 'List the authenticated user\'s connected channel accounts (Facebook, YouTube, TikTok, Douyin, XHS, etc.). Always use this tool whenever you need to discover the user\'s connected accounts across all platforms for content creation, publishing, or campaign planning.',
    parameters: ListChannelCandidatesSchema,
  })
  async listChannelCandidates() {
    const user = getUser()
    const candidates = await this.channelsMcpService.listChannelCandidates(user.id)
    if (!candidates || candidates.length === 0) {
      return toTextResult('No connected channels found. Ask the user to connect a channel first.', true)
    }
    return toTextResult(
      'Connected channels you can publish to or promote campaigns on (use the id as the accountId / page id):\n' +
      candidates
        .map(c => `- id: ${c.id} | name: ${c.title} | platform: ${c.platform}`)
        .join('\n')
    )
  }
}

