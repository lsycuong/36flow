import { Module } from '@nestjs/common'
import { ChannelsModule } from '../channels/channels.module'
import { CampaignCronScheduler } from './campaign-cron.service'
import { CampaignsController } from './campaigns.controller'
import { CampaignsService } from './campaigns.service'

@Module({
  imports: [ChannelsModule],
  controllers: [CampaignsController],
  providers: [CampaignsService, CampaignCronScheduler],
  exports: [CampaignsService],
})
export class CampaignsModule {}

