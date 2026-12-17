import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Put,
  UnauthorizedException,
} from '@nestjs/common'
import { GetToken, TokenInfo } from '@yikart/36flow-auth'
import { CreateBrandDto, UpdateBrandDto } from './brands.dto'
import { BrandsService } from './brands.service'

@Controller('v1/brands')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  private getRequiredUserId(token: TokenInfo): string {
    if (!token?.id) {
      throw new UnauthorizedException('Vui lòng đăng nhập để thao tác thương hiệu')
    }
    return token.id
  }

  @Post()
  async createBrand(
    @GetToken() token: TokenInfo,
    @Headers('x-business-id') businessId: string | undefined,
    @Body() dto: CreateBrandDto,
  ) {
    const userId = this.getRequiredUserId(token)
    return await this.brandsService.createBrand(userId, dto, businessId)
  }

  @Put(':id')
  async updateBrand(
    @GetToken() token: TokenInfo,
    @Headers('x-business-id') businessId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateBrandDto,
  ) {
    const userId = this.getRequiredUserId(token)
    return await this.brandsService.updateBrand(userId, id, dto, businessId)
  }

  @Get()
  async listBrands(
    @GetToken() token: TokenInfo,
    @Headers('x-business-id') businessId?: string,
  ) {
    const userId = this.getRequiredUserId(token)
    return await this.brandsService.listBrands(userId, businessId)
  }

  @Get('default')
  async getDefaultBrand(
    @GetToken() token: TokenInfo,
    @Headers('x-business-id') businessId?: string,
  ) {
    const userId = this.getRequiredUserId(token)
    return await this.brandsService.getDefaultBrand(userId, businessId)
  }

  @Get(':id')
  async getBrand(
    @GetToken() token: TokenInfo,
    @Headers('x-business-id') businessId: string | undefined,
    @Param('id') id: string,
  ) {
    const userId = this.getRequiredUserId(token)
    return await this.brandsService.getBrand(userId, id, businessId)
  }

  @Delete(':id')
  async deleteBrand(
    @GetToken() token: TokenInfo,
    @Headers('x-business-id') businessId: string | undefined,
    @Param('id') id: string,
  ) {
    const userId = this.getRequiredUserId(token)
    return await this.brandsService.deleteBrand(userId, id, businessId)
  }
}

