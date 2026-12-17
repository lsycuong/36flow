import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { BusinessChannel } from '../schemas/business-channel.schema'
import { BaseRepository } from './base.repository'

export class BusinessChannelRepository extends BaseRepository<BusinessChannel> {
  constructor(
    @InjectModel(BusinessChannel.name)
    private readonly businessChannelModel: Model<BusinessChannel>,
  ) { super(businessChannelModel) }

  async listByBusinessId(businessId: string): Promise<BusinessChannel[]> {
    return await this.businessChannelModel
      .find({ businessId })
      .lean({ virtuals: true })
      .exec()
  }

  async listAccountIdsByBusinessId(businessId: string): Promise<string[]> {
    const rows = await this.businessChannelModel
      .find({ businessId }, { accountId: 1, _id: 0 })
      .lean({ virtuals: true })
      .exec()
    return rows.map(row => row.accountId)
  }

  async findOneByBusinessIdAndAccountId(businessId: string, accountId: string): Promise<BusinessChannel | null> {
    return await this.businessChannelModel
      .findOne({ businessId, accountId })
      .lean({ virtuals: true })
      .exec()
  }

  async deleteByBusinessIdAndAccountId(businessId: string, accountId: string): Promise<void> {
    await this.businessChannelModel.deleteOne({ businessId, accountId }).exec()
  }

  async softDeleteByBusinessId(businessId: string): Promise<void> {
    await this.businessChannelModel.deleteMany({ businessId }).exec()
  }
}