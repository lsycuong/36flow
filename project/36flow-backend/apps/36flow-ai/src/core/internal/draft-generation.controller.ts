import { BadRequestException, Body, Controller, Optional, Post, Res } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { Internal, Public } from '@yikart/36flow-auth'
import { ApiDoc } from '@yikart/common'
import { UserType } from '@yikart/common'
import { AgentService } from '../agent/agent.service'
import { CampaignService } from '../campaign/campaign.service'
import { DraftGenerationService } from '../draft-generation/draft-generation.service'
import {
  CreateDraftGenerationVo,
  DraftGenerationTaskVo,
} from '../draft-generation/draft-generation.vo'
import {
  InternalCreateDraftV2Dto,
  InternalCreateImageTextDraftDto,
  InternalGetDraftTaskDto,
} from './draft-generation.dto'

@ApiTags('Internal/DraftGeneration')
@Controller('internal')
@Internal()
export class DraftGenerationInternalController {
  constructor(
    private readonly draftGenerationService: DraftGenerationService,
    @Optional() private readonly campaignService?: CampaignService,
    @Optional() private readonly agentService?: AgentService,
  ) {}

  @ApiDoc({
    summary: '生成品牌内容草稿 (V2)',
    body: InternalCreateDraftV2Dto.schema,
    response: CreateDraftGenerationVo,
  })
  @Post('ai/draft-generation/v2')
  async createDraftsV2(@Body() body: InternalCreateDraftV2Dto): Promise<CreateDraftGenerationVo> {
    const taskIds = await this.draftGenerationService.createDraftsV2(body.userId, body.userType, body)
    return CreateDraftGenerationVo.create({ taskIds })
  }

  @ApiDoc({
    summary: '生成图文内容草稿',
    body: InternalCreateImageTextDraftDto.schema,
    response: CreateDraftGenerationVo,
  })
  @Post('ai/draft-generation/image-text')
  async createImageTextDrafts(@Body() body: InternalCreateImageTextDraftDto): Promise<CreateDraftGenerationVo> {
    const taskIds = await this.draftGenerationService.createImageTextDrafts(body.userId, body.userType, body)
    return CreateDraftGenerationVo.create({ taskIds })
  }

  @ApiDoc({
    summary: '查询单个草稿生成任务',
    body: InternalGetDraftTaskDto.schema,
    response: DraftGenerationTaskVo,
  })
  @Post('ai/draft-generation/task')
  async getTask(@Body() body: InternalGetDraftTaskDto): Promise<DraftGenerationTaskVo> {
    const task = await this.draftGenerationService.getTask(body.taskId, body.userId, body.userType)
    return DraftGenerationTaskVo.create(task)
  }

  @Public()
  @Post('ai/campaign/plan')
  async planCampaign(@Body() body: any): Promise<any> {
    if (this.campaignService) {
      return await this.campaignService.planCampaign(body)
    }
    return { error: 'CampaignService unavailable' }
  }

  @Public()
  @Post('ai/campaign/plan/stream')
  planCampaignStream(@Body() body: any, @Res() res: any): any {
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache, no-transform')
    res.setHeader('Connection', 'keep-alive')
    res.setHeader('X-Accel-Buffering', 'no')
    if (typeof res.flushHeaders === 'function') {
      res.flushHeaders()
    }

    if (this.campaignService) {
      const subscription = this.campaignService.planCampaignStream(body).subscribe({
        next: (data) => {
          res.write(`data: ${JSON.stringify(data)}\n\n`)
          if (typeof res.flush === 'function') res.flush()
        },
        error: (err) => {
          res.write(`data: ${JSON.stringify({ type: 'error', error: err?.message || 'Stream error' })}\n\n`)
          res.end()
        },
        complete: () => {
          res.end()
        },
      })
      res.on('close', () => subscription.unsubscribe())
    }
    else {
      res.write(`data: ${JSON.stringify({ type: 'error', error: 'CampaignService unavailable' })}\n\n`)
      res.end()
    }
  }

  @Public()
  @ApiDoc({
    summary: 'Agent Post Generation',
    description: 'Internal endpoint for generating social media posts using Agent System and agent.constants.ts rules',
  })
  @Post('ai/agent/generate-post')
  async generateAgentPost(@Body() body: any): Promise<any> {
    if (!body?.userId) {
      throw new BadRequestException('userId is required')
    }
    if (this.agentService) {
      return await this.agentService.executeAgentPost({
        userId: body.userId,
        userType: body.userType || UserType.User,
        topic: body.topic,
        brief: body.brief,
        platform: body.platform,
        assetType: body.assetType,
        brandName: body.brandName,
        brandTone: body.brandTone,
        prohibitedWords: body.prohibitedWords,
        websiteUrl: body.websiteUrl,
        productDetails: body.productDetails,
        prompt: body.prompt,
        model: body.model,
        enableAgentReach: body.enableAgentReach,
        researchQuery: body.researchQuery,
        language: body.language,
        mediaModel: body.mediaModel,
        aspectRatio: body.aspectRatio,
        resolution: body.resolution,
        durationSeconds: body.durationSeconds,
        imageCount: body.imageCount,
      })
    }
    return { error: 'AgentService unavailable' }
  }
}
