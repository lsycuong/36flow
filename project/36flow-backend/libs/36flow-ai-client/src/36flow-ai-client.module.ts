import { DynamicModule, Module } from '@nestjs/common'
import { Flow36AiClientConfig } from './36flow-ai-client.config'
import { AiClientService } from './36flow-ai-client.service'
import { AiService } from './clients/ai.service'

@Module({})
export class Flow36AiClientModule {
  static forRoot(options: Flow36AiClientConfig): DynamicModule {
    return {
      global: true,
      module: Flow36AiClientModule,
      providers: [
        {
          provide: Flow36AiClientConfig,
          useValue: options,
        },
        AiService,
        AiClientService,
      ],
      exports: [AiClientService, AiService],
    }
  }
}
