import type { TokenPayload } from '@yikart/36flow-auth'
import { createHash } from 'node:crypto'
import { Module, UnauthorizedException } from '@nestjs/common'
import { ScheduleModule } from '@nestjs/schedule'
import { Flow36AuthModule } from '@yikart/36flow-auth'
import { Flow36QueueModule } from '@yikart/36flow-queue'
import { AssetsModule } from '@yikart/assets'
import { ConfigEditorModule } from '@yikart/config-editor'
import { ApiKeyRepository, MongodbModule, UserRepository, UserStatus } from '@yikart/mongodb'
import { RedlockModule } from '@yikart/redlock'
import { AppConfig, config } from './config'
import { AgentModule } from './core/agent/agent.module'
import { AiAvailabilityModule } from './core/ai-availability'
import { AiModule } from './core/ai/ai.module'
import { CampaignModule } from './core/campaign/campaign.module'
import { CommentReplyModule } from './core/comment-reply/comment-reply.module'
import { DraftGenerationModule } from './core/draft-generation'
import { InternalModule } from './core/internal'

@Module({
  imports: [
    AiAvailabilityModule.forRoot(),
    ScheduleModule.forRoot(),
    ConfigEditorModule.forRoot({
      schema: AppConfig,
      config,
      routePrefix: 'ai/config',
    }),
    MongodbModule.forRoot(config.mongodb),
    Flow36QueueModule.forRoot({
      redis: config.redis,
      prefix: '{bull}',
    }),
    RedlockModule.forRoot(config.redlock),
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
    AssetsModule.forRoot(config.assets),
    AiModule,
    AgentModule,
    CampaignModule,
    CommentReplyModule,
    InternalModule,
    DraftGenerationModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule { }
