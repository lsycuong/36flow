import { Module } from '@nestjs/common'
import { AgentReachService } from './agent-reach.service'

@Module({
  providers: [AgentReachService],
  exports: [AgentReachService],
})
export class AgentReachModule {}
