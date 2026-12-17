import { Module } from '@nestjs/common'
import { AgentModule } from '../agent/agent.module'
import { ChatModule } from '../ai/chat/chat.module'
import { CampaignModule } from '../campaign/campaign.module'
import { DraftGenerationModule } from '../draft-generation/draft-generation.module'
import { DraftGenerationInternalController } from './draft-generation.controller'

@Module({
  imports: [
    DraftGenerationModule,
    ChatModule,
    CampaignModule,
    AgentModule,
  ],
  providers: [],
  controllers: [
    DraftGenerationInternalController,
  ],
})
export class InternalModule {}
