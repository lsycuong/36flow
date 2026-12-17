import { Controller, Get, Headers, Query } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { GetToken, TokenInfo } from '@yikart/36flow-auth'
import { AnalyticsService } from './analytics.service'

@ApiTags('Channels/Analytics')
@Controller({ path: '/channels/analytics', version: '2' })
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('/overview')
  async getAnalyticsOverview(
    @GetToken() token: TokenInfo,
    @Headers('x-business-id') headerBusinessId?: string,
    @Query('businessId') queryBusinessId?: string,
    @Query('platform') platform?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const businessId = queryBusinessId || headerBusinessId
    return this.analyticsService.getContentAnalyticsOverview(token.id, {
      businessId,
      platform,
      startDate,
      endDate,
    })
  }
}
