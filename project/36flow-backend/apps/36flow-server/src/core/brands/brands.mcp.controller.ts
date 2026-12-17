import { Injectable } from '@nestjs/common'
import { getUser, toTextResult, toYamlTextResult } from '@yikart/common'
import { Tool } from '@yikart/nest-mcp'
import { z } from 'zod'
import { BrandsService } from './brands.service'
import { GetBrandByIdSchema, GetBrandByNameSchema } from './brands-mcp.schema'

@Injectable()
export class BrandsMcpController {
  constructor(private readonly brandsService: BrandsService) {}

  @Tool({
    name: 'listBrands',
    description: 'List the authenticated user\'s brands. Use this at the start of a brand-related task to see whether the user has a default brand.',
    parameters: undefined,
  })
  async listBrands() {
    const user = getUser()
    return toYamlTextResult(await this.brandsService.listBrands(user.id))
  }

  @Tool({
    name: 'getDefaultBrand',
    description: 'Get the authenticated user\'s default brand (if any). Use this to automatically apply brand guidelines when the user does not name a specific brand.',
    parameters: undefined,
  })
  async getDefaultBrand() {
    const user = getUser()
    const brand = await this.brandsService.getDefaultBrand(user.id)
    if (brand) {
      return toYamlTextResult(brand)
    }
    return toTextResult('No default brand found for this user.', true)
  }

  @Tool({
    name: 'getBrandById',
    description: 'Get a single brand by its ID. Use this when the user names a specific brand in chat and you have its ID.',
    parameters: GetBrandByIdSchema,
  })
  async getBrandById(params: z.infer<typeof GetBrandByIdSchema>) {
    const user = getUser()
    const brand = await this.brandsService.getBrand(user.id, params.brandId)
    if (brand) {
      return toYamlTextResult(brand)
    }
    return toTextResult('Brand not found.', true)
  }

  @Tool({
    name: 'getBrandByName',
    description: 'Get a single brand by its name. Use this when the user names a specific brand in chat by name, not by ID.',
    parameters: GetBrandByNameSchema,
  })
  async getBrandByName(params: z.infer<typeof GetBrandByNameSchema>) {
    const user = getUser()
    const brands = await this.brandsService.listBrands(user.id)
    const query = params.name.trim().toLowerCase()
    const match = brands.find(brand => brand.name.toLowerCase() === query)
    if (match) {
      return toYamlTextResult(match)
    }
    return toTextResult('Brand not found.', true)
  }
}