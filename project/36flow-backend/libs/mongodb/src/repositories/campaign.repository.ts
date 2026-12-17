import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { Campaign, CampaignStatus } from '../schemas/campaign.schema'
import { BaseRepository } from './base.repository'

export class CampaignRepository extends BaseRepository<Campaign> {
  constructor(
    @InjectModel(Campaign.name) campaignModel: Model<Campaign>,
  ) {
    super(campaignModel)
  }

  async findByUserId(userId: string) {
    return await this.model.find({ userId }).sort({ createdAt: -1 }).exec()
  }

  async findByIdAndUserId(id: string, userId: string) {
    return await this.model.findOne({ _id: id, userId }).exec()
  }

  async findActiveCampaigns() {
    return await this.model.find({ status: CampaignStatus.RUNNING }).exec()
  }

  async findByStatus(status: CampaignStatus | string) {
    return await this.model.find({ status }).exec()
  }
}
