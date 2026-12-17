import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { RelayApiKey, RelayApiKeyStatus } from '../schemas/relay-api-key.schema'
import { BaseRepository, LeanDoc } from './base.repository'

export class RelayApiKeyRepository extends BaseRepository<RelayApiKey> {
  constructor(
    @InjectModel(RelayApiKey.name)
    model: Model<RelayApiKey>,
  ) {
    super(model)
  }

  async findAll(): Promise<LeanDoc<RelayApiKey>[]> {
    return (await this.model
      .find()
      .lean({ virtuals: true })
      .exec()) as LeanDoc<RelayApiKey>[]
  }

  async findActiveKeys(): Promise<LeanDoc<RelayApiKey>[]> {
    return (await this.model
      .find({ status: { $in: ['active', 'ACTIVE', RelayApiKeyStatus.ACTIVE] } })
      .lean({ virtuals: true })
      .exec()) as LeanDoc<RelayApiKey>[]
  }

  async findByKey(key: string): Promise<LeanDoc<RelayApiKey> | null> {
    return (await this.model
      .findOne({ $or: [{ key }, { apiKey: key }] })
      .lean({ virtuals: true })
      .exec()) as LeanDoc<RelayApiKey> | null
  }

  async existsByKey(key: string): Promise<boolean> {
    const doc = await this.model.exists({ $or: [{ key }, { apiKey: key }] })
    return !!doc
  }

  async createKey(key: string, note?: string): Promise<LeanDoc<RelayApiKey>> {
    const existing = await this.findByKey(key)
    if (existing) {
      return existing
    }
    return (await this.model.create({
      key,
      apiKey: key,
      status: RelayApiKeyStatus.ACTIVE,
      assignedCount: 0,
      assignedUsersCount: 0,
      note: note || '',
    })) as unknown as LeanDoc<RelayApiKey>
  }

  async incrementAssignedCount(key: string): Promise<void> {
    await this.model.updateOne(
      { $or: [{ key }, { apiKey: key }] },
      {
        $inc: { assignedCount: 1, assignedUsersCount: 1 },
        $set: { lastAssignedAt: new Date() },
      },
    )
  }

  async decrementAssignedCount(key: string): Promise<void> {
    await this.model.updateOne(
      { $or: [{ key }, { apiKey: key }] },
      { $inc: { assignedCount: -1, assignedUsersCount: -1 } },
    )
  }

  async updateKeyStatus(key: string, status: RelayApiKeyStatus): Promise<void> {
    await this.model.updateOne({ $or: [{ key }, { apiKey: key }] }, { $set: { status } })
  }

  async syncAssignedCount(key: string, actualCount: number): Promise<void> {
    await this.model.updateOne(
      { $or: [{ key }, { apiKey: key }] },
      { $set: { assignedCount: actualCount, assignedUsersCount: actualCount } },
    )
  }
}
