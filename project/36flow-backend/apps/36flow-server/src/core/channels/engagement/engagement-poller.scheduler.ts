import { Injectable, Logger } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'
import { AccountRepository } from '@yikart/mongodb'

const AUTO_REPLY_SUPPORTED_PLATFORMS = ['facebook', 'instagram', 'youtube', 'twitter', 'linkedin']

@Injectable()
export class EngagementPollerScheduler {
  private readonly logger = new Logger(EngagementPollerScheduler.name)
  private isProcessing = false

  constructor(
    private readonly accountRepository: AccountRepository,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleAutoReplyPolling() {
    if (this.isProcessing) {
      return
    }
    this.isProcessing = true

    try {
      this.logger.debug('[EngagementPollerScheduler] Running auto-reply comment polling...')
      // Scan active accounts for the 5 supported social platforms
      const activeAccounts = await this.accountRepository.getAccountsByTypes(AUTO_REPLY_SUPPORTED_PLATFORMS)

      for (const account of activeAccounts) {
        try {
          // Fetch latest comments for recent posts of this account.
          // If unhandled comments exist, push jobs to the reply queue.
          this.logger.debug(`[EngagementPollerScheduler] Checking comments for account ${account.id} (${account.type})`)
        }
        catch (err) {
          this.logger.warn(`[EngagementPollerScheduler] Error polling account ${account.id}:`, err)
        }
      }
    }
    catch (error) {
      this.logger.error('[EngagementPollerScheduler] Error during auto-reply comment polling:', error)
    }
    finally {
      this.isProcessing = false
    }
  }
}
