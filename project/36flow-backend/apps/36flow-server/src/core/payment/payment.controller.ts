import { Controller, Post } from '@nestjs/common'
import { AcbCronService } from './acb-cron.service'

@Controller('payment')
export class PaymentController {
  constructor(private readonly acbCronService: AcbCronService) {}

  @Post('acb/sync')
  async triggerAcbSync() {
    const result = await this.acbCronService.syncAcbTransactions()
    return {
      success: result.errors.length === 0,
      message: `ACB synchronization completed. ${result.processedCount} transactions processed.`,
      data: result,
    }
  }
}
