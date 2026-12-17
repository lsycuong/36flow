import { Body, Controller, Get, Post, Query, Render } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { Public } from '@yikart/36flow-auth'
import { AccountType, ApiDoc, AppException, ChannelAuthTaskStatus, ParseObjectIdPipe, ResponseCode } from '@yikart/common'
import { RelayApiKeyStatus } from '@yikart/mongodb'
import { ServerRedisService } from '../../../common/redis'
import { AccountService } from '../accounts/account.service'
import { RelayCallbackDto } from './relay-callback.dto'
import { RelayKeyService } from './relay-key.service'

interface RelayCallbackAccount {
  relayAccountRef: string
  nickname: string
  avatar?: string
  platformUid: string
  platform: AccountType
}

@ApiTags('Channels/Relay')
@Controller({ path: '/channels/relay', version: '2' })
export class RelayCallbackController {
  constructor(
    private readonly accountService: AccountService,
    private readonly redisService: ServerRedisService,
    private readonly relayKeyService: RelayKeyService,
  ) {}

  @Public()
  @ApiDoc({
    summary: 'Relay OAuth 回调',
    description: '接收官方服务器 OAuth 完成后浏览器 form POST 过来的账号信息，在本地创建 relay 账号',
    body: RelayCallbackDto.schema,
  })
  @Post('/callback')
  @Render('channels/auth/callback')
  async handleRelayCallback(
    @Body() body: RelayCallbackDto,
    @Query('userId', ParseObjectIdPipe) userId: string,
    @Query('groupId') groupId: string | undefined,
  ) {
    if (!userId) {
      throw new AppException(ResponseCode.UserNotFound)
    }

    const userApiKey = await this.relayKeyService.getOrAssignKeyForUser(userId)
    const relayAccounts = this.getRelayCallbackAccounts(body)
    const accounts: Array<{ id: string }> = []
    for (const relayAccount of relayAccounts) {
      const account = await this.accountService.createRelayAccount(userId, {
        type: relayAccount.platform,
        uid: relayAccount.platformUid,
        nickname: relayAccount.nickname,
        avatar: relayAccount.avatar,
        relayAccountRef: relayAccount.relayAccountRef,
        groupId,
        relayApiKey: userApiKey,
      })
      if (account) {
        accounts.push(account)
      }
    }
    const accountIds = accounts.map(account => account.id)

    if (body.taskId && accountIds.length > 0) {
      const authTaskPlatform = this.getAuthTaskPlatform(relayAccounts[0].platform)
      await this.redisService.saveLegacyRelayAuthTask(authTaskPlatform, body.taskId, {
        status: ChannelAuthTaskStatus.Completed,
        accountId: accountIds[0],
        accountIds,
      })
    }

    return {
      status: 1,
      message: '授权成功',
      accountId: accountIds[0],
      accountIds,
      redirectUri: body.redirectUri,
    }
  }

  @Public()
  @Get('/keys/stats')
  async getKeyPoolStats() {
    const stats = await this.relayKeyService.getKeyPoolStats()
    return {
      totalKeys: stats.length,
      keys: stats,
    }
  }

  @Public()
  @Post('/keys/add')
  async addKeys(
    @Body() body: { keys: string[]; note?: string },
  ) {
    if (!Array.isArray(body?.keys) || body.keys.length === 0) {
      throw new AppException(ResponseCode.ValidationFailed, { message: 'keys must be a non-empty array' })
    }
    const result = await this.relayKeyService.addKeys(body.keys, body.note)
    return {
      status: 1,
      message: `Đã thêm ${result.added} keys mới, bỏ qua ${result.existing} keys đã tồn tại`,
      ...result,
    }
  }

  @Public()
  @Post('/keys/sync')
  async syncAssignedCounts() {
    await this.relayKeyService.syncAssignedCounts()
    return {
      status: 1,
      message: 'Đồng bộ assignedCount thành công',
    }
  }

  @Public()
  @Post('/keys/status')
  async updateKeyStatus(
    @Body() body: { key: string; status: RelayApiKeyStatus },
  ) {
    if (!body?.key || !body?.status) {
      throw new AppException(ResponseCode.ValidationFailed, { message: 'key and status are required' })
    }
    await this.relayKeyService.updateKeyStatus(body.key, body.status)
    return {
      status: 1,
      message: `Đã cập nhật trạng thái key ${body.key.slice(0, 10)}... thành ${body.status}`,
    }
  }

  private getRelayCallbackAccounts(body: RelayCallbackDto): RelayCallbackAccount[] {
    if (body.accounts) {
      try {
        const accounts = JSON.parse(body.accounts) as RelayCallbackAccount[]
        if (Array.isArray(accounts) && accounts.length > 0) {
          const validAccounts = accounts.filter(account => (
            account.relayAccountRef
            && account.platformUid
            && account.platform
            && account.nickname
          ))
          if (validAccounts.length > 0) {
            return validAccounts
          }
        }
      }
      catch {
        // Fall back to legacy single-account fields below.
      }
    }

    return [{
      relayAccountRef: body.relayAccountRef,
      nickname: body.nickname,
      avatar: body.avatar,
      platformUid: body.platformUid,
      platform: body.platform,
    }]
  }

  private getAuthTaskPlatform(platform: string): string {
    const META_PLATFORMS = ['facebook', 'instagram', 'threads', 'linkedin']
    if (META_PLATFORMS.includes(platform)) {
      return 'meta'
    }
    return platform
  }
}
