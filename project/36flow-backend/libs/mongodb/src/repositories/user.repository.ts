import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { UserType } from '../enums'
import { User, UserAiInfo } from '../schemas'
import { BaseRepository, LeanDoc } from './base.repository'

export class UserRepository extends BaseRepository<User> {
  constructor(
    @InjectModel(User.name)
    userModel: Model<User>,
  ) {
    super(userModel)
  }

  override async getById(id: string): Promise<LeanDoc<User> | null> {
    let userInfo
    try {
      userInfo = await this.model.findById(id).lean({ virtuals: true }).exec()
    }
    catch {
      return null
    }
    return userInfo as LeanDoc<User> | null
  }

  async updateAiConfigById(userId: string, aiConfig: Partial<UserAiInfo>): Promise<boolean> {
    const res = await this.model.updateOne(
      { _id: userId },
      { $set: { aiInfo: aiConfig } },
    )
    return res.modifiedCount > 0
  }

  async updateAiConfigItemById(userId: string, type: 'image' | 'edit' | 'video' | 'agent', value: {
    defaultModel: string
    option?: Record<string, any>
  }): Promise<boolean> {
    const res = await this.model.updateOne(
      { _id: userId },
      { $set: { [`aiInfo.${type}`]: { defaultModel: value.defaultModel, option: value.option } } },
    )
    return res.modifiedCount > 0
  }

  async updateUserTypeById(userId: string, userType: UserType): Promise<boolean> {
    const res = await this.model.updateOne(
      { _id: userId },
      { $set: { userType } },
    )
    return res.modifiedCount > 0
  }

  async findByMail(mail: string): Promise<LeanDoc<User> | null> {
    return await this.model
      .findOne({ mail, isDelete: false })
      .lean({ virtuals: true })
      .exec() as LeanDoc<User> | null
  }

  async getCredits(userId: string): Promise<number> {
    const user = await this.getById(userId)
    return user?.credits ?? 5000
  }

  async addCredits(userId: string, amount: number): Promise<{ success: boolean; newCredits: number }> {
    const user = await this.getById(userId)
    if (!user) return { success: false, newCredits: 0 }
    const currentCredits = user.credits ?? 5000
    const newBalance = currentCredits + amount
    await this.model.updateOne({ _id: userId }, { $set: { credits: newBalance } })
    return { success: true, newCredits: newBalance }
  }

  async deductCredits(userId: string, amount: number): Promise<{ success: boolean; remainingCredits: number }> {
    const user = await this.getById(userId)
    const currentCredits = user?.credits ?? 5000
    if (currentCredits < amount) {
      return { success: false, remainingCredits: currentCredits }
    }
    const newBalance = Math.max(0, currentCredits - amount)
    await this.model.updateOne({ _id: userId }, { $set: { credits: newBalance } })
    return { success: true, remainingCredits: newBalance }
  }

  async getMonthlyPostQuota(userId: string): Promise<number> {
    const user = await this.getById(userId)
    if ((user as any)?.hasToppedUp || ((user as any)?.monthlyPostQuota && (user as any).monthlyPostQuota >= 1000)) {
      return 1000
    }
    return 300
  }

  async setHasToppedUp(userId: string): Promise<void> {
    await this.model.updateOne(
      { _id: userId },
      { $set: { hasToppedUp: true, monthlyPostQuota: 1000 } },
    )
  }

  async getUserRelayApiKey(userId: string): Promise<string | undefined> {
    const user = await this.getById(userId)
    return (user as any)?.relayApiKey
  }

  async setUserRelayApiKey(userId: string, relayApiKey: string): Promise<void> {
    await this.model.updateOne({ _id: userId }, { $set: { relayApiKey } })
  }

  async findUserIdsByRelayApiKey(relayApiKey: string): Promise<string[]> {
    const users = await this.model
      .find({ relayApiKey }, { _id: 1 })
      .lean()
      .exec()
    return users.map(u => String(u._id))
  }

  async getAllUserRelayApiKeyMappings(): Promise<Array<{ userId: string; relayApiKey: string }>> {
    const users = await this.model
      .find({ relayApiKey: { $exists: true, $ne: null } }, { _id: 1, relayApiKey: 1 })
      .lean()
      .exec()
    return users.map(u => ({ userId: String(u._id), relayApiKey: (u as any).relayApiKey }))
  }
}
