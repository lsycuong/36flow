import type { TokenPayload } from '@yikart/36flow-auth'
import { createHash } from 'node:crypto'
import { Module, UnauthorizedException } from '@nestjs/common'
import { ScheduleModule } from '@nestjs/schedule'
import { Flow36AiClientModule } from '@yikart/36flow-ai-client'
import { Flow36AuthModule } from '@yikart/36flow-auth'
import { Flow36QueueModule } from '@yikart/36flow-queue'
import { ChannelDbModule } from '@yikart/channel-db'
import { ConfigEditorModule } from '@yikart/config-editor'
import { ApiKeyRepository, MongodbModule, UserRepository, UserStatus } from '@yikart/mongodb'
import { RedlockModule } from '@yikart/redlock'
import { ServerRedisModule } from './common/redis/server-redis.module'
import { AppConfig, config } from './config'
import { ApiKeyModule } from './core/api-key/api-key.module'
import { AssetsModule } from './core/assets/assets.module'
import { ChannelsModule } from './core/channels/channels.module'
import { ChannelsMcpModule } from './core/channels/mcp/channels.mcp.module'
import { RelayModule } from './core/channels/relay/relay.module'
import { BrandsModule } from './core/brands/brands.module'
import { BusinessModule } from './core/business/business.module'
import { BrandsMcpModule } from './core/brands/brands.mcp.module'
import { CampaignsModule } from './core/campaigns/campaigns.module'
import { CampaignsMcpModule } from './core/campaigns/campaigns.mcp.module'
import { ContentMcpModule } from './core/content/content-mcp.module'
import { ContentModule } from './core/content/content.module'
import { PublishModule } from './core/publish-record/publish-record.module'
import { ShortLinkModule } from './core/short-link/short-link.module'
import { UnifiedMcpModule } from './core/unified-mcp/unified-mcp.module'
import { UserModule } from './core/user/user.module'

import { PaymentModule } from './core/payment/payment.module'

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigEditorModule.forRoot({
      schema: AppConfig,
      config,
      routePrefix: 'config',
    }),
    MongodbModule.forRoot(config.mongodb),
    ChannelDbModule.forRoot(config.channel.channelDb),
    Flow36QueueModule.forRoot({
      redis: config.redis,
      prefix: '{bull}',
    }),
    ServerRedisModule,
    Flow36AuthModule.forRootAsync({
      inject: [UserRepository, ApiKeyRepository],
      useFactory: (userRepository: UserRepository, apiKeyRepository: ApiKeyRepository) => {
        const getOpenUser = async (userId: string) => {
          const user = await userRepository.getById(userId)
          if (!user || user.isDelete || Number(user.status) !== Number(UserStatus.OPEN)) {
            throw new UnauthorizedException()
          }
          return { ...user, id: String(user._id || userId) }
        }
        return {
          ...config.auth,
          getTokenInfo: (payload: TokenPayload) => getOpenUser(payload.id),
          getTokenInfoByApiKey: async (apiKey: string) => {
            const keyHash = createHash('sha1').update(apiKey).digest('hex')
            const record = await apiKeyRepository.getByKeyHash(keyHash)
            if (!record) {
              throw new UnauthorizedException()
            }
            await apiKeyRepository.updateLastUsedAt(record.id)
            return getOpenUser(record.userId)
          },
        }
      },
    }),
    RedlockModule.forRoot(config.redlock),
    Flow36AiClientModule.forRoot(config.aiClient),
    AssetsModule,
    UserModule,
    ContentModule,
    ChannelsModule,
    PublishModule,
    CampaignsModule,
    BrandsModule,
    BusinessModule,
    ShortLinkModule,
    ApiKeyModule,
    RelayModule,
    PaymentModule,
    // MCP modules (after business modules to ensure @Global services are available)
    ChannelsMcpModule,
    ContentMcpModule,
    BrandsMcpModule,
    CampaignsMcpModule,
    UnifiedMcpModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule { }
