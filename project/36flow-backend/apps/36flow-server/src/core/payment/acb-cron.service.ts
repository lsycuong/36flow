import { Injectable, Logger } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'
import { BankTransactionRepository, UserRepository } from '@yikart/mongodb'

export interface AcbTransaction {
  transactionID: string
  amount: number
  description: string
  transactionDate?: string
  type: string
}

export interface AcbApiResponse {
  status: string
  msg: string
  transactions?: AcbTransaction[]
}

@Injectable()
export class AcbCronService {
  private readonly logger = new Logger(AcbCronService.name)

  constructor(
    private readonly bankTxRepository: BankTransactionRepository,
    private readonly userRepository: UserRepository,
  ) {}

  /**
   * Cron job sync ACB transactions every minute (Disabled by default unless ENABLE_ACB_CRON === 'true')
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async syncAcbTransactionsCron() {
    if (process.env['ENABLE_ACB_CRON'] !== 'true') {
      return
    }
    await this.syncAcbTransactions()
  }

  /**
   * Main reconciliation execution logic
   */
  async syncAcbTransactions(): Promise<{ processedCount: number; errors: string[] }> {
    const apiUrl = process.env['ACB_API_URL'] || 'https://dichvuapi.com/historyACB/'
    const password = process.env['ACB_PASSWORD'] || ''
    const username = process.env['ACB_TENDANGNHAP'] || process.env['ACB_USERNAME'] || ''
    const token = process.env['ACB_TOKEN'] || ''

    if (!password || !username || !token) {
      this.logger.warn('[ACB Sync] Missing ACB API credentials in environment variables.')
      return { processedCount: 0, errors: ['Missing ACB credentials (ACB_PASSWORD, ACB_TENDANGNHAP, ACB_TOKEN)'] }
    }

    const errors: string[] = []
    let processedCount = 0

    try {
      const url = new URL(apiUrl)
      url.searchParams.set('Password', password)
      url.searchParams.set('Tendangnhap', username)
      url.searchParams.set('Token', token)

      this.logger.log('[ACB Sync] Fetching transaction history from ACB API...')
      const res = await fetch(url.toString(), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      })

      if (!res.ok) {
        throw new Error(`ACB API HTTP error ${res.status}: ${res.statusText}`)
      }

      const data = (await res.json()) as AcbApiResponse
      if (!data || data.status !== 'success' || !Array.isArray(data.transactions)) {
        this.logger.warn(`[ACB Sync] Unexpected response: ${JSON.stringify(data)}`)
        return { processedCount: 0, errors: [data?.msg || 'Invalid API response format'] }
      }

      for (const tx of data.transactions) {
        if (String(tx.type).toUpperCase() !== 'IN') {
          continue
        }

        const isAlreadyProcessed = await this.bankTxRepository.existsByTransactionID(tx.transactionID)
        if (isAlreadyProcessed) {
          continue
        }

        // Match user ID pattern: 36flow-{userId} or 36flow{userId}
        const match = tx.description.match(/36flow-?([a-zA-Z0-9_-]+)/i)
        const userId = match ? match[1] : undefined

        if (!userId) {
          await this.bankTxRepository.create({
            transactionID: tx.transactionID,
            amount: tx.amount,
            description: tx.description,
            transactionDate: tx.transactionDate,
            type: tx.type,
            status: 'IGNORED_NO_USER_MATCH',
            creditsAdded: 0,
          })
          continue
        }

        const user = await this.userRepository.getById(userId)
        if (!user) {
          await this.bankTxRepository.create({
            transactionID: tx.transactionID,
            amount: tx.amount,
            description: tx.description,
            transactionDate: tx.transactionDate,
            type: tx.type,
            userId,
            status: 'USER_NOT_FOUND',
            creditsAdded: 0,
          })
          this.logger.warn(`[ACB Sync] User ${userId} not found for transaction ${tx.transactionID}`)
          continue
        }

        // Tiered bonus: 5%, 10%, 15%, 20%, 25%
        let bonusPercent = 0
        if (tx.amount >= 2000000) bonusPercent = 25
        else if (tx.amount >= 1000000) bonusPercent = 20
        else if (tx.amount >= 500000) bonusPercent = 15
        else if (tx.amount >= 200000) bonusPercent = 10
        else if (tx.amount >= 100000) bonusPercent = 5

        const credits = Math.round(tx.amount * (1 + bonusPercent / 100))
        await this.userRepository.addCredits(userId, credits)

        // Automatically unlock 1.000 free posts/month when depositing >= 50.000 VNĐ
        if (tx.amount >= 50000) {
          await this.userRepository.setHasToppedUp(userId)
          this.logger.log(`[ACB Sync] User #${userId} topped up >= 50.000 VNĐ. Unlocked 1.000 free posts/month quota!`)
        }

        await this.bankTxRepository.create({
          transactionID: tx.transactionID,
          amount: tx.amount,
          description: tx.description,
          transactionDate: tx.transactionDate,
          type: tx.type,
          userId,
          status: 'PROCESSED',
          creditsAdded: credits,
        })

        processedCount++
        this.logger.log(`[ACB Sync] Successfully added ${credits} credits (+${bonusPercent}% bonus) to User #${userId} (Tx: ${tx.transactionID})`)
      }

      return { processedCount, errors }
    } catch (err: any) {
      this.logger.error(`[ACB Sync Failure] ${err?.message}`)
      errors.push(err?.message || 'Unknown reconciliation error')
      return { processedCount, errors }
    }
  }
}
