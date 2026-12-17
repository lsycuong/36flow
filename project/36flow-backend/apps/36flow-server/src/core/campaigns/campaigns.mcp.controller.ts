import { Injectable } from '@nestjs/common'
import { getUser, toYamlTextResult } from '@yikart/common'
import { Tool } from '@yikart/nest-mcp'
import { z } from 'zod'
import { CreateCampaignDraftSchema } from './campaigns-mcp.schema'
import { CampaignsService } from './campaigns.service'

@Injectable()
export class CampaignsMcpController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Tool({
    name: 'createCampaignDraft',
    description: 'Create a draft marketing campaign for the authenticated user. The campaign is created as a DRAFT and must be reviewed and launched by the user later. Always call listChannelCandidates first to choose which channels to target.',
    parameters: CreateCampaignDraftSchema,
  })
  async createCampaignDraft(params: z.infer<typeof CreateCampaignDraftSchema>) {
    const user = getUser()
    const campaign: any = await this.campaignsService.createCampaign(user.id, {
      name: params.name,
      websiteUrl: params.websiteUrl,
      productDetails: params.productDetails,
      durationDays: params.durationDays,
      postFrequency: params.postFrequency,
      objective: params.objective,
      pages: params.pages,
      autoPublish: params.autoPublish ?? false,
      nurtureMode: params.nurtureMode,
      dailyMilestones: params.dailyMilestones as any,
    })
    if (!campaign) {
      return toYamlTextResult({ ok: false })
    }
    return toYamlTextResult({
      ok: true,
      campaignId: campaign.id,
      name: campaign.name,
      status: campaign.status,
    })
  }
}