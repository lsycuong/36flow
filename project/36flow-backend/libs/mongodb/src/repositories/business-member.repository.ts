import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { BusinessMember, BusinessRole } from '../schemas/business-member.schema'
import { BaseRepository } from './base.repository'

export class BusinessMemberRepository extends BaseRepository<BusinessMember> {
  constructor(
    @InjectModel(BusinessMember.name)
    private readonly businessMemberModel: Model<BusinessMember>,
  ) { super(businessMemberModel) }

  async listByBusinessId(businessId: string): Promise<BusinessMember[]> {
    return await this.businessMemberModel
      .find({ businessId, deletedAt: null })
      .lean({ virtuals: true })
      .exec()
  }

  async listByUserId(userId: string): Promise<BusinessMember[]> {
    return await this.businessMemberModel
      .find({ userId, deletedAt: null })
      .lean({ virtuals: true })
      .exec()
  }

  async findOneByBusinessIdAndUserId(businessId: string, userId: string): Promise<BusinessMember | null> {
    return await this.businessMemberModel
      .findOne({ businessId, userId, deletedAt: null })
      .lean({ virtuals: true })
      .exec()
  }

  async findOwnerByBusinessId(businessId: string): Promise<BusinessMember | null> {
    return await this.businessMemberModel
      .findOne({ businessId, role: BusinessRole.Owner, deletedAt: null })
      .lean({ virtuals: true })
      .exec()
  }

  async countByBusinessId(businessId: string): Promise<number> {
    return await this.businessMemberModel
      .countDocuments({ businessId, deletedAt: null })
      .exec()
  }

  async softDeleteByBusinessIdAndUserId(businessId: string, userId: string): Promise<BusinessMember | null> {
    return await this.businessMemberModel
      .findOneAndUpdate(
        { businessId, userId, deletedAt: null },
        { $set: { deletedAt: new Date() } },
        { new: true },
      )
      .lean({ virtuals: true })
      .exec()
  }

  async softDeleteByBusinessId(businessId: string): Promise<void> {
    await this.businessMemberModel
      .updateMany({ businessId, deletedAt: null }, { $set: { deletedAt: new Date() } })
      .exec()
  }

  async updateByBusinessIdAndUserId(businessId: string, userId: string, update: Record<string, unknown>): Promise<BusinessMember | null> {
    return await this.businessMemberModel
      .findOneAndUpdate(
        { businessId, userId, deletedAt: null },
        { $set: update },
        { new: true },
      )
      .lean({ virtuals: true })
      .exec()
  }
}