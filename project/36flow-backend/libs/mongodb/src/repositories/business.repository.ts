import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { Business } from '../schemas/business.schema'
import { BaseRepository } from './base.repository'

export class BusinessRepository extends BaseRepository<Business> {
  constructor(
    @InjectModel(Business.name)
    private readonly businessModel: Model<Business>,
  ) { super(businessModel) }

  async listByOwnerUserId(ownerUserId: string): Promise<Business[]> {
    return await this.businessModel
      .find({ ownerUserId, deletedAt: null })
      .sort({ isDefault: -1, createdAt: -1 })
      .lean({ virtuals: true })
      .exec()
  }

  async findDefaultByOwnerUserId(ownerUserId: string): Promise<Business | null> {
    return await this.businessModel
      .findOne({ ownerUserId, isDefault: true, deletedAt: null })
      .lean({ virtuals: true })
      .exec()
  }

  async findOneByIdAndOwnerUserId(id: string, ownerUserId: string): Promise<Business | null> {
    return await this.businessModel
      .findOne({ _id: id, ownerUserId, deletedAt: null })
      .lean({ virtuals: true })
      .exec()
  }

  async clearDefaultByOwnerUserId(ownerUserId: string): Promise<void> {
    await this.businessModel
      .updateMany({ ownerUserId }, { $set: { isDefault: false } })
      .exec()
  }

  async softDeleteById(id: string): Promise<Business | null> {
    return await this.businessModel
      .findByIdAndUpdate(id, { $set: { deletedAt: new Date(), isDefault: false } }, { new: true })
      .lean({ virtuals: true })
      .exec()
  }
}