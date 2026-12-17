import { BadRequestException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common'
import { BrandRepository } from '@yikart/mongodb'
import { CreateBrandDto, UpdateBrandDto } from './brands.dto'

@Injectable()
export class BrandsService {
  private readonly logger = new Logger(BrandsService.name)

  constructor(
    @Optional() private readonly brandRepository?: BrandRepository,
  ) {}

  async createBrand(userId: string, dto: CreateBrandDto, businessId?: string) {
    const name = dto.name?.trim()
    if (!name) {
      throw new BadRequestException('Brand name cannot be empty.')
    }

    const isDefault = dto.isDefault === true || dto.isDefault === undefined
    if (isDefault && this.brandRepository) {
      if (businessId) {
        await this.brandRepository.clearDefaultByBusinessId(businessId)
      }
      else {
        await this.brandRepository.clearDefaultByUserId(userId)
      }
    }

    const brand = await this.brandRepository?.create({
      userId,
      businessId,
      name,
      tagline: dto.tagline || '',
      description: dto.description || '',
      websiteUrl: dto.websiteUrl || '',
      logoUrl: dto.logoUrl || '',
      toneOfVoice: dto.toneOfVoice || '',
      copyStyle: dto.copyStyle || '',
      targetAudience: dto.targetAudience || '',
      colors: dto.colors || [],
      allowedWords: dto.allowedWords || [],
      prohibitedWords: dto.prohibitedWords || [],
      brandDna: dto.brandDna,
      visualIdentity: dto.visualIdentity,
      isDefault,
      isActive: true,
    })

    if (!brand && !this.brandRepository) {
      throw new BadRequestException('Database is not ready.')
    }

    return brand
  }

  async updateBrand(userId: string, brandId: string, dto: UpdateBrandDto, businessId?: string) {
    if (!this.brandRepository) {
      throw new BadRequestException('Database is not ready.')
    }

    const brand = businessId
      ? await this.brandRepository.findOneByIdAndBusinessId(brandId, businessId)
      : await this.brandRepository.findOneByIdAndUserId(brandId, userId)

    if (!brand) {
      throw new NotFoundException('Brand not found.')
    }

    if (dto.isDefault === true && !brand.isDefault) {
      if (businessId) {
        await this.brandRepository.clearDefaultByBusinessId(businessId)
      }
      else {
        await this.brandRepository.clearDefaultByUserId(userId)
      }
    }

    const updateData: any = {}
    if (dto.name !== undefined) updateData.name = dto.name
    if (dto.tagline !== undefined) updateData.tagline = dto.tagline
    if (dto.description !== undefined) updateData.description = dto.description
    if (dto.websiteUrl !== undefined) updateData.websiteUrl = dto.websiteUrl
    if (dto.logoUrl !== undefined) updateData.logoUrl = dto.logoUrl
    if (dto.toneOfVoice !== undefined) updateData.toneOfVoice = dto.toneOfVoice
    if (dto.copyStyle !== undefined) updateData.copyStyle = dto.copyStyle
    if (dto.targetAudience !== undefined) updateData.targetAudience = dto.targetAudience
    if (dto.colors !== undefined) updateData.colors = dto.colors
    if (dto.allowedWords !== undefined) updateData.allowedWords = dto.allowedWords
    if (dto.prohibitedWords !== undefined) updateData.prohibitedWords = dto.prohibitedWords
    if (dto.brandDna !== undefined) updateData.brandDna = dto.brandDna
    if (dto.visualIdentity !== undefined) updateData.visualIdentity = dto.visualIdentity
    if (dto.isDefault !== undefined) updateData.isDefault = dto.isDefault

    return await this.brandRepository.updateById(brandId, updateData)
  }

  async listBrands(userId: string, businessId?: string) {
    if (!this.brandRepository) return []
    if (businessId) {
      const list = await this.brandRepository.listByBusinessId(businessId)
      if (list.length > 0) return list
    }
    return await this.brandRepository.listByUserId(userId)
  }

  async getDefaultBrand(userId: string, businessId?: string) {
    if (!this.brandRepository) return null
    if (businessId) {
      const brand = await this.brandRepository.findDefaultByBusinessId(businessId)
      if (brand) return brand
    }
    return await this.brandRepository.findDefaultByUserId(userId)
  }

  async getBrand(userId: string, brandId: string, businessId?: string) {
    if (!this.brandRepository) return null
    if (businessId) {
      const brand = await this.brandRepository.findOneByIdAndBusinessId(brandId, businessId)
      if (brand) return brand
    }
    return await this.brandRepository.findOneByIdAndUserId(brandId, userId)
  }

  async deleteBrand(userId: string, brandId: string, businessId?: string) {
    if (!this.brandRepository) return true
    const brand = businessId
      ? await this.brandRepository.findOneByIdAndBusinessId(brandId, businessId)
      : await this.brandRepository.findOneByIdAndUserId(brandId, userId)

    if (!brand) {
      throw new NotFoundException('Brand not found.')
    }
    await this.brandRepository.deleteById(brandId)

    // 删除的是默认品牌时，提升剩余第一个为默认品牌
    if (brand.isDefault) {
      const remaining = businessId
        ? await this.brandRepository.listByBusinessId(businessId)
        : await this.brandRepository.listByUserId(userId)
      const candidate = remaining[0]
      if (candidate) {
        if (businessId) {
          await this.brandRepository.clearDefaultByBusinessId(businessId)
        }
        else {
          await this.brandRepository.clearDefaultByUserId(userId)
        }
        await this.brandRepository.updateById(candidate.id, { isDefault: true })
      }
    }
    return true
  }
}
