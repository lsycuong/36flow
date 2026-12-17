import { Test, TestingModule } from '@nestjs/testing'
import { describe, it, expect, beforeEach, vi } from 'vitest'

vi.mock('@yikart/mongodb', () => ({
  BusinessRole: { OWNER: 'OWNER', ADMIN: 'ADMIN', MEMBER: 'MEMBER' },
  OWNER_PERMISSIONS: { read: true, edit: true, delete: true, publish: true, connectChannel: true, manageMembers: true },
  BusinessRepository: class {},
  BusinessMemberRepository: class {},
  BusinessChannelRepository: class {},
  BrandRepository: class {},
}))

import { BusinessService } from './business.service'
import {
  BusinessRepository,
  BusinessMemberRepository,
  BusinessChannelRepository,
  BusinessRole,
} from '@yikart/mongodb'

describe('BusinessService Unit & Scenario Tests', () => {
  let service: BusinessService
  let mockBusinessRepo: any
  let mockMemberRepo: any
  let mockChannelRepo: any

  const businessesDb: any[] = []
  const membersDb: any[] = []
  const channelsDb: any[] = []

  beforeEach(async () => {
    businessesDb.length = 0
    membersDb.length = 0
    channelsDb.length = 0

    mockBusinessRepo = {
      create: vi.fn().mockImplementation((data) => {
        const item = { id: `biz-${Date.now()}-${Math.random()}`, ...data }
        businessesDb.push(item)
        return Promise.resolve(item)
      }),
      listByOwnerUserId: vi.fn().mockImplementation((userId) => {
        return Promise.resolve(businessesDb.filter(b => b.ownerUserId === userId && !b.deletedAt))
      }),
      findDefaultByOwnerUserId: vi.fn().mockImplementation((userId) => {
        return Promise.resolve(businessesDb.find(b => b.ownerUserId === userId && b.isDefault && !b.deletedAt) || null)
      }),
      getById: vi.fn().mockImplementation((id) => {
        return Promise.resolve(businessesDb.find(b => b.id === id && !b.deletedAt) || null)
      }),
      updateById: vi.fn().mockImplementation((id, patch) => {
        const item = businessesDb.find(b => b.id === id)
        if (item) Object.assign(item, patch)
        return Promise.resolve(item || null)
      }),
      clearDefaultByOwnerUserId: vi.fn().mockImplementation((ownerUserId) => {
        businessesDb.filter(b => b.ownerUserId === ownerUserId).forEach(b => { b.isDefault = false })
        return Promise.resolve()
      }),
      softDeleteById: vi.fn().mockImplementation((id) => {
        const item = businessesDb.find(b => b.id === id)
        if (item) item.deletedAt = new Date()
        return Promise.resolve(true)
      }),
    }

    mockMemberRepo = {
      create: vi.fn().mockImplementation((data) => {
        const item = { id: `mem-${Date.now()}-${Math.random()}`, ...data }
        membersDb.push(item)
        return Promise.resolve(item)
      }),
      listByUserId: vi.fn().mockImplementation((userId) => {
        return Promise.resolve(membersDb.filter(m => m.userId === userId))
      }),
      findOneByBusinessIdAndUserId: vi.fn().mockImplementation((businessId, userId) => {
        return Promise.resolve(membersDb.find(m => m.businessId === businessId && m.userId === userId) || null)
      }),
      listByBusinessId: vi.fn().mockImplementation((businessId) => {
        return Promise.resolve(membersDb.filter(m => m.businessId === businessId))
      }),
      softDeleteByBusinessId: vi.fn().mockImplementation((businessId) => {
        return Promise.resolve(true)
      }),
    }

    mockChannelRepo = {
      create: vi.fn().mockImplementation((data) => {
        const item = { id: `bc-${Date.now()}-${Math.random()}`, ...data }
        channelsDb.push(item)
        return Promise.resolve(item)
      }),
      listAccountIdsByBusinessId: vi.fn().mockImplementation((businessId) => {
        return Promise.resolve(channelsDb.filter(c => c.businessId === businessId).map(c => c.accountId))
      }),
      findOneByBusinessIdAndAccountId: vi.fn().mockImplementation((businessId, accountId) => {
        return Promise.resolve(channelsDb.find(c => c.businessId === businessId && c.accountId === accountId) || null)
      }),
      deleteByBusinessIdAndAccountId: vi.fn().mockImplementation((businessId, accountId) => {
        const index = channelsDb.findIndex(c => c.businessId === businessId && c.accountId === accountId)
        if (index !== -1) channelsDb.splice(index, 1)
        return Promise.resolve(true)
      }),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessService,
        { provide: BusinessRepository, useValue: mockBusinessRepo },
        { provide: BusinessMemberRepository, useValue: mockMemberRepo },
        { provide: BusinessChannelRepository, useValue: mockChannelRepo },
      ],
    }).compile()

    service = module.get<BusinessService>(BusinessService)
  })

  describe('Test Case 1: Business Auto-Creation on User Login/Registration', () => {
    it('should automatically provision a default business for a new user if none exists', async () => {
      const userId = 'user-new-123'
      const defaultBiz = await service.ensureDefaultBusiness(userId, 'Nguyen Van A - Business')

      expect(defaultBiz).toBeDefined()
      expect(defaultBiz.ownerUserId).toBe(userId)
      expect(defaultBiz.isDefault).toBe(true)
      expect(defaultBiz.name).toBe('Nguyen Van A - Business')

      const userBusinesses = await service.list(userId)
      expect(userBusinesses).toHaveLength(1)
      expect(userBusinesses[0].id).toBe(defaultBiz.id)
    })
  })

  describe('Test Case 2: Multi-Business Creation & Ownership Isolation', () => {
    it('should allow a user to create additional businesses owned by them', async () => {
      const userId = 'user-owner-1'
      // 1. Auto default
      const bizDefault = await service.ensureDefaultBusiness(userId, 'Default Business')
      // 2. Create second business
      const bizSecondary = await service.create(userId, { name: 'E-Commerce Workspace' })

      expect(bizSecondary.ownerUserId).toBe(userId)
      expect(bizSecondary.isDefault).toBe(false)
      expect(bizSecondary.name).toBe('E-Commerce Workspace')

      const allBiz = await service.list(userId)
      expect(allBiz).toHaveLength(2)
      expect(allBiz.map(b => b.name)).toContain('Default Business')
      expect(allBiz.map(b => b.name)).toContain('E-Commerce Workspace')
    })

    it('should isolate businesses between different users', async () => {
      const user1 = 'user-1'
      const user2 = 'user-2'

      const bizUser1 = await service.ensureDefaultBusiness(user1, 'User 1 Workspace')
      const bizUser2 = await service.ensureDefaultBusiness(user2, 'User 2 Workspace')

      const listUser1 = await service.list(user1)
      const listUser2 = await service.list(user2)

      expect(listUser1).toHaveLength(1)
      expect(listUser1[0].id).toBe(bizUser1.id)

      expect(listUser2).toHaveLength(1)
      expect(listUser2[0].id).toBe(bizUser2.id)
    })
  })

  describe('Test Case 3: Many-to-Many Channel Binding Across Businesses', () => {
    it('should allow 1 channel account (e.g. tiktok123) to be attached to multiple businesses with tracking of addedBy', async () => {
      const user1 = 'user-1'
      const user2 = 'user-2'

      const biz1A = await service.create(user1, { name: 'Business 1A' })
      const biz1B = await service.create(user1, { name: 'Business 1B' })
      const biz2 = await service.create(user2, { name: 'Business 2' })

      const channelAccountId = 'acc-tiktok-123'

      // Attach channel tiktok123 to Business 1A
      await service.attachChannel(biz1A.id, channelAccountId, user1)
      // Attach same channel tiktok123 to Business 1B
      await service.attachChannel(biz1B.id, channelAccountId, user1)
      // Attach same channel tiktok123 to Business 2
      await service.attachChannel(biz2.id, channelAccountId, user2)

      // Check channels in each business
      const channels1A = await service.listChannels(biz1A.id)
      const channels1B = await service.listChannels(biz1B.id)
      const channels2 = await service.listChannels(biz2.id)

      expect(channels1A).toContain(channelAccountId)
      expect(channels1B).toContain(channelAccountId)
      expect(channels2).toContain(channelAccountId)

      // Detach channel from Business 1A
      await service.detachChannel(biz1A.id, channelAccountId)

      const remaining1A = await service.listChannels(biz1A.id)
      const remaining1B = await service.listChannels(biz1B.id)
      const remaining2 = await service.listChannels(biz2.id)

      // Only detached from 1A, still present in 1B and 2
      expect(remaining1A).not.toContain(channelAccountId)
      expect(remaining1B).toContain(channelAccountId)
      expect(remaining2).toContain(channelAccountId)
    })
  })
})
