import { Module } from '@nestjs/common'
import { ChatModule } from '../ai/chat/chat.module'
import { AgentReachModule } from '../agent-reach/agent-reach.module'
import { CampaignService } from './campaign.service'

@Module({
  imports: [ChatModule, AgentReachModule],
  providers: [CampaignService],
  exports: [CampaignService],
})
export class CampaignModule {}
