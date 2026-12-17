import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { BusinessInvite, BusinessInviteStatus } from '../schemas/business-invite.schema'
import { BaseRepository } from './base.repository'

export class BusinessInviteRepository extends BaseRepository<BusinessInvite> {
  constructor(
    @InjectModel(BusinessInvite.name)
    private readonly businessInviteModel: Model<BusinessInvite>,
  ) { super(businessInviteModel) }

  async findByToken(token: string): Promise<BusinessInvite | null> {
    return await this.businessInviteModel
      .findOne({ token, status: BusinessInviteStatus.Pending })
      .lean({ virtuals: true })
      .exec()
  }

  async findPendingByBusinessIdAndEmail(businessId: string, email: string): Promise<BusinessInvite | null> {
    return await this.businessInviteModel
      .findOne({ businessId, email, status: BusinessInviteStatus.Pending })
      .lean({ virtuals: true })
      .exec()
  }

  async listByBusinessId(businessId: string): Promise<BusinessInvite[]> {
    return await this.businessInviteModel
      .find({ businessId })
      .lean({ virtuals: true })
      .exec()
  }

  async markAccepted(id: string, acceptedBy: string): Promise<BusinessInvite | null> {
    return await this.businessInviteModel
      .findByIdAndUpdate(
        id,
        { $set: { status: BusinessInviteStatus.Accepted, acceptedBy } },
        { new: true },
      )
      .lean({ virtuals: true })
      .exec()
  }

  async markRevoked(id: string): Promise<BusinessInvite | null> {
    return await this.businessInviteModel
      .findByIdAndUpdate(id, { $set: { status: BusinessInviteStatus.Revoked } }, { new: true })
      .lean({ virtuals: true })
      .exec()
  }

  async markExpired(id: string): Promise<BusinessInvite | null> {
    return await this.businessInviteModel
      .findByIdAndUpdate(id, { $set: { status: BusinessInviteStatus.Expired } }, { new: true })
      .lean({ virtuals: true })
      .exec()
  }
}