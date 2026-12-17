import { Module } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { McpModule } from '@yikart/nest-mcp'
import { CampaignsModule } from './campaigns.module'
import { CampaignsMcpController } from './campaigns.mcp.controller'

@Module({
  imports: [
    McpModule.forRoot({
      name: 'campaigns',
      version: '1.0.0',
      apiPrefix: 'campaigns',
      decorators: [ApiTags('MCP/Campaigns')],
    }),
    CampaignsModule,
  ],
  providers: [CampaignsMcpController],
})
export class CampaignsMcpModule {}