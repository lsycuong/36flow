import { Module } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { McpModule } from '@yikart/nest-mcp'
import { BrandsModule } from './brands.module'
import { BrandsMcpController } from './brands.mcp.controller'

@Module({
  imports: [
    BrandsModule,
    McpModule.forRoot({
      name: 'brands',
      version: '1.0.0',
      apiPrefix: 'brands',
      decorators: [ApiTags('MCP/Brands')],
    }),
  ],
  providers: [BrandsMcpController],
})
export class BrandsMcpModule {}
