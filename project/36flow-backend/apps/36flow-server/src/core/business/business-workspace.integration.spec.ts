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
import { BrandsService } from '../brands/brands.service'
import {
  BusinessRepository,
  BusinessMemberRepository,
  BusinessChannelRepository,
  BrandRepository,
} from '@yikart/mongodb'

describe('End-to-End Business Workspace Workflows', () => {
  let businessService: BusinessService
  let brandsService: BrandsService

  const db = {
    businesses: [] as any[],
    members: [] as any[],
    businessChannels: [] as any[],
    brands: [] as any[],
  }

  beforeEach(async () => {
    db.businesses.length = 0
    db.members.length = 0
    db.businessChannels.length = 0
    db.brands.length = 0

    const mockBusinessRepo = {
      create: vi.fn().mockImplementation((data) => {
        const item = { id: `biz_${Date.now()}_${Math.random()}`, ...data }
        db.businesses.push(item)
        return Promise.resolve(item)
      }),
      listByOwnerUserId: vi.fn().mockImplementation((userId) => {
        return Promise.resolve(db.businesses.filter(b => b.ownerUserId === userId && !b.deletedAt))
      }),
      findDefaultByOwnerUserId: vi.fn().mockImplementation((userId) => {
        return Promise.resolve(db.businesses.find(b => b.ownerUserId === userId && b.isDefault && !b.deletedAt) || null)
      }),
      getById: vi.fn().mockImplementation((id) => {
        return Promise.resolve(db.businesses.find(b => b.id === id && !b.deletedAt) || null)
      }),
      updateById: vi.fn().mockImplementation((id, patch) => {
        const item = db.businesses.find(b => b.id === id)
        if (item) Object.assign(item, patch)
        return Promise.resolve(item || null)
      }),
      clearDefaultByOwnerUserId: vi.fn().mockImplementation((ownerUserId) => {
        db.businesses.filter(b => b.ownerUserId === ownerUserId).forEach(b => { b.isDefault = false })
        return Promise.resolve()
      }),
    }

    const mockMemberRepo = {
      create: vi.fn().mockImplementation((data) => {
        const item = { id: `mem_${Date.now()}_${Math.random()}`, ...data }
        db.members.push(item)
        return Promise.resolve(item)
      }),
      listByUserId: vi.fn().mockImplementation((userId) => {
        return Promise.resolve(db.members.filter(m => m.userId === userId))
      }),
      findOneByBusinessIdAndUserId: vi.fn().mockImplementation((businessId, userId) => {
        return Promise.resolve(db.members.find(m => m.businessId === businessId && m.userId === userId) || null)
      }),
    }

    const mockBusinessChannelRepo = {
      create: vi.fn().mockImplementation((data) => {
        const item = { id: `bc_${Date.now()}_${Math.random()}`, ...data }
        db.businessChannels.push(item)
        return Promise.resolve(item)
      }),
      listAccountIdsByBusinessId: vi.fn().mockImplementation((businessId) => {
        return Promise.resolve(db.businessChannels.filter(c => c.businessId === businessId).map(c => c.accountId))
      }),
      findOneByBusinessIdAndAccountId: vi.fn().mockImplementation((businessId, accountId) => {
        return Promise.resolve(db.businessChannels.find(c => c.businessId === businessId && c.accountId === accountId) || null)
      }),
      deleteByBusinessIdAndAccountId: vi.fn().mockImplementation((businessId, accountId) => {
        const idx = db.businessChannels.findIndex(c => c.businessId === businessId && c.accountId === accountId)
        if (idx !== -1) db.businessChannels.splice(idx, 1)
        return Promise.resolve(true)
      }),
    }

    const mockBrandRepo = {
      create: vi.fn().mockImplementation((data) => {
        const item = { id: `brand_${Date.now()}_${Math.random()}`, ...data }
        db.brands.push(item)
        return Promise.resolve(item)
      }),
      listByUserId: vi.fn().mockImplementation((userId) => {
        return Promise.resolve(db.brands.filter(b => b.userId === userId))
      }),
      listByBusinessId: vi.fn().mockImplementation((businessId) => {
        return Promise.resolve(db.brands.filter(b => b.businessId === businessId))
      }),
      findDefaultByUserId: vi.fn().mockImplementation((userId) => {
        return Promise.resolve(db.brands.find(b => b.userId === userId && b.isDefault) || null)
      }),
      findDefaultByBusinessId: vi.fn().mockImplementation((businessId) => {
        return Promise.resolve(db.brands.find(b => b.businessId === businessId && b.isDefault) || null)
      }),
      clearDefaultByUserId: vi.fn().mockImplementation((userId) => {
        db.brands.filter(b => b.userId === userId).forEach(b => { b.isDefault = false })
        return Promise.resolve()
      }),
      clearDefaultByBusinessId: vi.fn().mockImplementation((businessId) => {
        db.brands.filter(b => b.businessId === businessId).forEach(b => { b.isDefault = false })
        return Promise.resolve()
      }),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessService,
        BrandsService,
        { provide: BusinessRepository, useValue: mockBusinessRepo },
        { provide: BusinessMemberRepository, useValue: mockMemberRepo },
        { provide: BusinessChannelRepository, useValue: mockBusinessChannelRepo },
        { provide: BrandRepository, useValue: mockBrandRepo },
      ],
    }).compile()

    businessService = module.get<BusinessService>(BusinessService)
    brandsService = module.get<BrandsService>(BrandsService)
  })

  it('Full Workflow: User Auto-Provisioning -> Multi Business Creation -> Shared Channels -> Isolated Brands', async () => {
    const userId = 'usr_alex_888'

    // 1. User signs in for the first time -> Auto-provision default business
    const defaultBiz = await businessService.ensureDefaultBusiness(userId, 'Alex - Default Workspace')
    expect(defaultBiz).toBeDefined()
    expect(defaultBiz.ownerUserId).toBe(userId)
    expect(defaultBiz.isDefault).toBe(true)

    // 2. User creates a 2nd Business workspace
    const secondBiz = await businessService.create(userId, { name: 'Alex - Agency Workspace' })
    expect(secondBiz.isDefault).toBe(false)

    // 3. User connects a TikTok channel ('acc_tiktok_alex_123') and binds to BOTH Businesses
    const tiktokAccountId = 'acc_tiktok_alex_123'
    const facebookAccountId = 'acc_fb_page_456'

    // Bind TikTok to Default Business & Agency Business
    await businessService.attachChannel(defaultBiz.id, tiktokAccountId, userId)
    await businessService.attachChannel(secondBiz.id, tiktokAccountId, userId)

    // Bind Facebook to Agency Business only
    await businessService.attachChannel(secondBiz.id, facebookAccountId, userId)

    // Verify channel list for Default Business
    const channelsInDefault = await businessService.listChannels(defaultBiz.id)
    expect(channelsInDefault).toEqual([tiktokAccountId])

    // Verify channel list for Agency Business
    const channelsInAgency = await businessService.listChannels(secondBiz.id)
    expect(channelsInAgency).toEqual([tiktokAccountId, facebookAccountId])

    // 4. Create Brand for Default Business vs Agency Business
    const brandDefault = await brandsService.createBrand(
      userId,
      { name: 'Alex Personal Brand', tagline: 'AI & Tech' },
      defaultBiz.id,
    )

    const brandAgency = await brandsService.createBrand(
      userId,
      { name: 'Solifyn Marketing Agency', tagline: 'Growth for Enterprise' },
      secondBiz.id,
    )

    // Verify Brand Scoping
    const defaultBrandsList = await brandsService.listBrands(userId, defaultBiz.id)
    expect(defaultBrandsList).toHaveLength(1)
    expect(defaultBrandsList[0].name).toBe('Alex Personal Brand')

    const agencyBrandsList = await brandsService.listBrands(userId, secondBiz.id)
    expect(agencyBrandsList).toHaveLength(1)
    expect(agencyBrandsList[0].name).toBe('Solifyn Marketing Agency')
  })
})
