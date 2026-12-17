import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { BankTransaction } from '../schemas'
import { BaseRepository, LeanDoc } from './base.repository'

export class BankTransactionRepository extends BaseRepository<BankTransaction> {
  constructor(
    @InjectModel(BankTransaction.name)
    model: Model<BankTransaction>,
  ) {
    super(model)
  }

  async existsByTransactionID(transactionID: string): Promise<boolean> {
    const doc = await this.model.exists({ transactionID })
    return !!doc
  }

  async findByTransactionID(transactionID: string): Promise<LeanDoc<BankTransaction> | null> {
    return (await this.model
      .findOne({ transactionID })
      .lean({ virtuals: true })
      .exec()) as LeanDoc<BankTransaction> | null
  }
}
