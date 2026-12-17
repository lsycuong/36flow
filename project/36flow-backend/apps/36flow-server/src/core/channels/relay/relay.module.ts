import { Global, Module } from '@nestjs/common'
import { APP_FILTER } from '@nestjs/core'
import { config } from '../../../config'
import { ChannelsModule } from '../channels.module'
import { RelayClientService } from './relay-client.service'
import { RelayExceptionFilter } from './relay-exception.filter'
import { RelayKeyService } from './relay-key.service'

@Global()
@Module({
  imports: [ChannelsModule],
  providers: [
    RelayKeyService,
    {
      provide: APP_FILTER,
      useFactory: (relayClientService: RelayClientService, relayKeyService: RelayKeyService) =>
        new RelayExceptionFilter(config.relay, config.assets, relayClientService, relayKeyService),
      inject: [RelayClientService, RelayKeyService],
    },
  ],
  exports: [RelayKeyService],
})
export class RelayModule {}
