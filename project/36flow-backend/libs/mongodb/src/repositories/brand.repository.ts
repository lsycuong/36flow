import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { Brand } from '../schemas/brand.schema'
import { BaseRepository } from './base.repository'

export class BrandRepository extends BaseRepository<Brand> {
  constructor(
    @InjectModel(Brand.name) brandModel: Model<Brand>,
  ) {
    super(brandModel)
  }

  async listByUserId(userId: string) {
    return await this.model.find({ userId }).sort({ isDefault: -1, createdAt: -1 }).exec()
  }

  async listByBusinessId(businessId: string) {
    return await this.model.find({ businessId }).sort({ isDefault: -1, createdAt: -1 }).exec()
  }

  async findDefaultByUserId(userId: string) {
    return await this.model.findOne({ userId, isDefault: true }).exec()
  }

  async findDefaultByBusinessId(businessId: string) {
    return await this.model.findOne({ businessId, isDefault: true }).exec()
  }

  async findOneByIdAndUserId(id: string, userId: string) {
    return await this.model.findOne({ _id: id, userId }).exec()
  }

  async findOneByIdAndBusinessId(id: string, businessId: string) {
    return await this.model.findOne({ _id: id, businessId }).exec()
  }

  async clearDefaultByUserId(userId: string) {
    return await this.model.updateMany({ userId }, { $set: { isDefault: false } }).exec()
  }

  async clearDefaultByBusinessId(businessId: string) {
    return await this.model.updateMany({ businessId }, { $set: { isDefault: false } }).exec()
  }

  async countByUserId(userId: string) {
    return await this.model.countDocuments({ userId }).exec()
  }
}