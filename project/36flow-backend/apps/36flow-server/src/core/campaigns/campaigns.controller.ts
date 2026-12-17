import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Res,
  UnauthorizedException,
} from '@nestjs/common'
import { GetToken, TokenInfo } from '@yikart/36flow-auth'
import { CreateCampaignDto, PlanCampaignDto, UpdateCampaignDto } from './campaigns.dto'
import { CampaignsService } from './campaigns.service'

@Controller({ path: '/campaigns', version: '2' })
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  private getRequiredUserId(token: TokenInfo): string {
    if (!token?.id) {
      throw new UnauthorizedException('Vui lòng đăng nhập để sử dụng tính năng chiến dịch')
    }
    return token.id
  }

  @Get('channels/candidates')
  async listChannelCandidates(
    @GetToken() token: TokenInfo,
    @Query('excludeCampaignId') excludeCampaignId?: string,
  ) {
    const userId = this.getRequiredUserId(token)
    return await this.campaignsService.listChannelCandidates(userId, excludeCampaignId)
  }

  @Post('plan')
  async planCampaign(
    @GetToken() token: TokenInfo,
    @Body() dto: PlanCampaignDto,
  ) {
    const userId = this.getRequiredUserId(token)
    return await this.campaignsService.planCampaign(userId, dto)
  }

  @Post('plan/stream')
  async planCampaignStream(
    @GetToken() token: TokenInfo,
    @Body() dto: PlanCampaignDto,
    @Res() res: any,
  ) {
    const userId = this.getRequiredUserId(token)
    return await this.campaignsService.planCampaignStream(userId, dto, res)
  }

  @Post()
  async createCampaign(
    @GetToken() token: TokenInfo,
    @Body() dto: CreateCampaignDto,
  ) {
    const userId = this.getRequiredUserId(token)
    return await this.campaignsService.createCampaign(userId, dto)
  }

  @Put(':id')
  async updateCampaign(
    @GetToken() token: TokenInfo,
    @Param('id') id: string,
    @Body() dto: UpdateCampaignDto,
  ) {
    const userId = this.getRequiredUserId(token)
    return await this.campaignsService.updateCampaign(userId, id, dto)
  }

  @Get()
  async getUserCampaigns(@GetToken() token: TokenInfo) {
    const userId = this.getRequiredUserId(token)
    return await this.campaignsService.getUserCampaigns(userId)
  }

  @Get(':id')
  async getCampaignById(
    @GetToken() token: TokenInfo,
    @Param('id') id: string,
  ) {
    const userId = this.getRequiredUserId(token)
    return await this.campaignsService.getCampaignById(userId, id)
  }

  @Post(':id/launch')
  async launchCampaign(
    @GetToken() token: TokenInfo,
    @Param('id') id: string,
  ) {
    const userId = this.getRequiredUserId(token)
    return await this.campaignsService.launchCampaign(userId, id)
  }

  @Post(':id/toggle')
  async toggleCampaign(
    @GetToken() token: TokenInfo,
    @Param('id') id: string,
  ) {
    const userId = this.getRequiredUserId(token)
    return await this.campaignsService.toggleCampaign(userId, id)
  }

  @Delete(':id')
  async deleteCampaign(
    @GetToken() token: TokenInfo,
    @Param('id') id: string,
  ) {
    const userId = this.getRequiredUserId(token)
    return await this.campaignsService.deleteCampaign(userId, id)
  }
}

