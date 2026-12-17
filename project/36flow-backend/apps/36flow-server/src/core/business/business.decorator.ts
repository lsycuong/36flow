import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common'
import type { BusinessAction } from './business-permission.util'

export const BUSINESS_SCOPED_KEY = 'business_scoped'
export const BUSINESS_PERMISSION_KEY = 'business_permission'
export const BUSINESS_PLATFORM_KEY = 'business_platform'

export const BusinessScoped = () => SetMetadata(BUSINESS_SCOPED_KEY, true)

export const RequireBusinessPermission = (action: BusinessAction) =>
  SetMetadata(BUSINESS_PERMISSION_KEY, action)

export const BusinessPlatform = (platform: string) =>
  SetMetadata(BUSINESS_PLATFORM_KEY, platform)

/**
 * Đọc businessId do BusinessAccessGuard đã set lên request.business.
 * Chỉ dùng trên endpoint có @BusinessScoped().
 */
export const GetBusinessId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{ business?: { id: string } }>()
    return request.business?.id
  },
)