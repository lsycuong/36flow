import { Injectable } from '@nestjs/common'
import { AppException, ResponseCode } from '@yikart/common'
import {
  BusinessChannelRepository,
  BusinessMemberRepository,
  BusinessRepository,
  type Business,
  type PermissionMatrix,
} from '@yikart/mongodb'
import { BusinessRole } from '@yikart/mongodb'
import { BusinessCreateDto, BusinessUpdateDto } from './business.dto'

const OWNER_PERMISSIONS: PermissionMatrix = {
  read: true,
  edit: true,
  delete: true,
  publish: true,
  connectChannel: true,
  manageMembers: true,
}

@Injectable()
export class BusinessService {
  constructor(
    private readonly businessRepository: BusinessRepository,
    private readonly businessMemberRepository: BusinessMemberRepository,
    private readonly businessChannelRepository: BusinessChannelRepository,
  ) {}

  async create(userId: string, data: BusinessCreateDto): Promise<Business> {
    const hasAny = await this.businessRepository.listByOwnerUserId(userId)
    const business = await this.businessRepository.create({
      ownerUserId: userId,
      name: data.name,
      avatarUrl: data.avatarUrl,
      isDefault: hasAny.length === 0,
    })
    if (!business) {
      throw new AppException(ResponseCode.BusinessCreateFailed)
    }
    const member = await this.businessMemberRepository.create({
      businessId: business.id,
      userId,
      role: BusinessRole.Owner,
      permissions: OWNER_PERMISSIONS,
      joinedAt: new Date(),
    })
    if (!member) {
      throw new AppException(ResponseCode.BusinessCreateFailed)
    }
    return business
  }

  async ensureDefaultBusiness(userId: string, name: string): Promise<Business> {
    const existing = await this.businessRepository.findDefaultByOwnerUserId(userId)
    if (existing) {
      return existing
    }
    const hasAny = await this.businessRepository.listByOwnerUserId(userId)
    if (hasAny.length === 0) {
      return this.create(userId, { name, })
    }
    const first = hasAny[0]
    await this.businessRepository.updateById(first.id, { isDefault: true })
    return { ...first, isDefault: true }
  }

  async list(userId: string): Promise<Business[]> {
    const members = await this.businessMemberRepository.listByUserId(userId)
    const owned = await this.businessRepository.listByOwnerUserId(userId)
    const ownerIds = new Set(owned.map(business => business.id))
    const ownedMap = new Map(owned.map(business => [business.id, business]))
    for (const member of members) {
      if (!ownerIds.has(member.businessId)) {
        const business = await this.businessRepository.getById(member.businessId)
        if (business) {
          ownedMap.set(business.id, business)
        }
      }
    }
    return [...ownedMap.values()]
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
  }

  async get(userId: string, businessId: string): Promise<Business> {
    const [business, member] = await Promise.all([
      this.businessRepository.getById(businessId),
      this.businessMemberRepository.findOneByBusinessIdAndUserId(businessId, userId),
    ])
    if (!business || !member) {
      throw new AppException(ResponseCode.BusinessNotFound)
    }
    return business
  }

  async update(userId: string, businessId: string, data: BusinessUpdateDto): Promise<Business> {
    const member = await this.requireOwner(userId, businessId)
    if (member.role !== BusinessRole.Owner && member.role !== BusinessRole.Admin) {
      throw new AppException(ResponseCode.BusinessMemberNotOwner)
    }
    const patch: { name?: string, avatarUrl?: string } = {}
    if (data.name !== undefined) {
      patch.name = data.name
    }
    if (data.avatarUrl !== undefined) {
      patch.avatarUrl = data.avatarUrl
    }
    const updated = await this.businessRepository.updateById(businessId, patch)
    if (!updated) {
      throw new AppException(ResponseCode.BusinessNotFound)
    }
    return updated
  }

  async setDefault(userId: string, businessId: string): Promise<Business> {
    const business = await this.get(userId, businessId)
    await this.businessRepository.clearDefaultByOwnerUserId(business.ownerUserId)
    await this.businessRepository.updateById(businessId, { isDefault: true })
    return { ...business, isDefault: true }
  }

  async listChannels(businessId: string): Promise<string[]> {
    return this.businessChannelRepository.listAccountIdsByBusinessId(businessId)
  }

  async attachChannel(businessId: string, accountId: string, addedBy: string): Promise<boolean> {
    const existing = await this.businessChannelRepository
      .findOneByBusinessIdAndAccountId(businessId, accountId)
    if (existing) {
      return true
    }
    const row = await this.businessChannelRepository.create({
      businessId,
      accountId,
      addedBy,
    })
    return Boolean(row)
  }

  async detachChannel(businessId: string, accountId: string): Promise<boolean> {
    await this.businessChannelRepository.deleteByBusinessIdAndAccountId(businessId, accountId)
    return true
  }

  async transferOwner(businessId: string, currentUserId: string, targetUserId: string): Promise<boolean> {
    const [business, currentMember] = await Promise.all([
      this.businessRepository.getById(businessId),
      this.businessMemberRepository.findOneByBusinessIdAndUserId(businessId, currentUserId),
    ])
    if (!business || !currentMember) {
      throw new AppException(ResponseCode.BusinessNotFound)
    }
    if (currentMember.role !== BusinessRole.Owner) {
      throw new AppException(ResponseCode.BusinessMemberNotOwner)
    }
    const targetMember = await this.businessMemberRepository
      .findOneByBusinessIdAndUserId(businessId, targetUserId)
    if (!targetMember || targetMember.role !== BusinessRole.Admin) {
      throw new AppException(ResponseCode.BusinessMemberNotFound)
    }
    await this.businessMemberRepository.updateByBusinessIdAndUserId(businessId, currentUserId, {
      role: BusinessRole.Admin,
    })
    await this.businessMemberRepository.updateByBusinessIdAndUserId(businessId, targetUserId, {
      role: BusinessRole.Owner,
    })
    await this.businessRepository.updateById(businessId, { ownerUserId: targetUserId })
    return true
  }

  async listMembers(businessId: string) {
    return this.businessMemberRepository.listByBusinessId(businessId)
  }

  async requireOwnerAccess(userId: string, businessId: string): Promise<void> {
    const member = await this.businessMemberRepository
      .findOneByBusinessIdAndUserId(businessId, userId)
    if (!member) {
      throw new AppException(ResponseCode.BusinessMemberNotFound)
    }
  }

  async updateMemberPermissions(
    businessId: string,
    currentUserId: string,
    targetUserId: string,
    permissions: PermissionMatrix,
  ): Promise<boolean> {
    const [currentMember, targetMember] = await Promise.all([
      this.businessMemberRepository.findOneByBusinessIdAndUserId(businessId, currentUserId),
      this.businessMemberRepository.findOneByBusinessIdAndUserId(businessId, targetUserId),
    ])
    if (!currentMember || !targetMember) {
      throw new AppException(ResponseCode.BusinessMemberNotFound)
    }
    if (currentMember.role !== BusinessRole.Owner && currentMember.role !== BusinessRole.Admin) {
      throw new AppException(ResponseCode.BusinessMemberNotOwner)
    }
    if (targetMember.role === BusinessRole.Owner) {
      throw new AppException(ResponseCode.BusinessMemberNotOwner)
    }
    const updated = await this.businessMemberRepository.updateByBusinessIdAndUserId(
      businessId,
      targetUserId,
      { permissions },
    )
    return Boolean(updated)
  }

  async removeMember(businessId: string, currentUserId: string, targetUserId: string): Promise<boolean> {
    const [currentMember, targetMember] = await Promise.all([
      this.businessMemberRepository.findOneByBusinessIdAndUserId(businessId, currentUserId),
      this.businessMemberRepository.findOneByBusinessIdAndUserId(businessId, targetUserId),
    ])
    if (!currentMember || !targetMember) {
      throw new AppException(ResponseCode.BusinessMemberNotFound)
    }
    if (currentMember.role !== BusinessRole.Owner && currentMember.role !== BusinessRole.Admin) {
      throw new AppException(ResponseCode.BusinessMemberNotOwner)
    }
    if (targetMember.role === BusinessRole.Owner) {
      throw new AppException(ResponseCode.BusinessMemberNotOwner)
    }
    const removed = await this.businessMemberRepository
      .softDeleteByBusinessIdAndUserId(businessId, targetUserId)
    return Boolean(removed)
  }

  async softDelete(userId: string, businessId: string): Promise<boolean> {
    const [business, member] = await Promise.all([
      this.businessRepository.getById(businessId),
      this.businessMemberRepository.findOneByBusinessIdAndUserId(businessId, userId),
    ])
    if (!business || !member) {
      throw new AppException(ResponseCode.BusinessNotFound)
    }
    if (member.role !== BusinessRole.Owner) {
      throw new AppException(ResponseCode.BusinessMemberNotOwner)
    }
    if (business.isDefault) {
      throw new AppException(ResponseCode.DefaultBusinessDeleteNotAllowed)
    }
    await this.businessRepository.softDeleteById(businessId)
    await this.businessMemberRepository.softDeleteByBusinessId(businessId)
    return true
  }

  private async requireOwner(userId: string, businessId: string) {
    const member = await this.businessMemberRepository.findOneByBusinessIdAndUserId(businessId, userId)
    if (!member) {
      throw new AppException(ResponseCode.BusinessMemberNotFound)
    }
    return member
  }
}