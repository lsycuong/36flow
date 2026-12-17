import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { CampaignMilestone, MilestoneStatus } from '../schemas/campaign-milestone.schema'
import { BaseRepository } from './base.repository'

export class CampaignMilestoneRepository extends BaseRepository<CampaignMilestone> {
  constructor(
    @InjectModel(CampaignMilestone.name) milestoneModel: Model<CampaignMilestone>,
  ) {
    super(milestoneModel)
  }

  async findByCampaignId(campaignId: string) {
    return await this.model.find({ campaignId }).sort({ dayNumber: 1 }).exec()
  }

  async findByCampaignAndStatus(campaignId: string, status: MilestoneStatus | string) {
    return await this.model.find({ campaignId, status }).exec()
  }

  async findDueMilestones(now: Date = new Date()) {
    return await this.model.find({
      status: MilestoneStatus.PENDING,
      scheduledDate: { $lte: now },
    }).exec()
  }

  async findPreSchedulableMilestones(now: Date = new Date(), maxLeadHours = 24) {
    const windowStart = new Date(now.getTime() - maxLeadHours * 3600000)
    return await this.model.find({
      status: MilestoneStatus.PENDING,
      scheduledDate: { $gte: windowStart },
    }).exec()
  }

  /** Tìm các milestone đã lên lịch đang có publishRecord cần đồng bộ trạng thái thực tế */
  async findScheduledMilestonesWithRecords() {
    return await this.model.find({
      status: { $in: [MilestoneStatus.SCHEDULED, MilestoneStatus.PENDING, MilestoneStatus.GENERATING, 'SCHEDULED', 'PENDING', 'GENERATING'] },
      publishRecordId: { $exists: true, $ne: '' },
    }).exec()
  }

  /** Tìm các milestone bị kẹt ở GENERATING quá 30 phút */
  async findStuckGeneratingMilestones(thresholdDate: Date) {
    return await this.model.find({
      status: { $in: [MilestoneStatus.GENERATING, 'GENERATING'] },
      updatedAt: { $lte: thresholdDate },
    }).exec()
  }

  async deleteByCampaignId(campaignId: string) {
    return await this.model.deleteMany({ campaignId }).exec()
  }

  async deleteByIds(ids: string[]) {
    return await this.model.deleteMany({ _id: { $in: ids } }).exec()
  }
}
