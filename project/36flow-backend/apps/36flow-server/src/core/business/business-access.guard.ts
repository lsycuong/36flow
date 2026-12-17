import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import {
  BusinessMemberRepository,
  type BusinessMember,
} from '@yikart/mongodb'
import {
  BUSINESS_HEADER,
  resolvePermission,
  type BusinessAction,
} from './business-permission.util'
import {
  BUSINESS_PERMISSION_KEY,
  BUSINESS_PLATFORM_KEY,
  BUSINESS_SCOPED_KEY,
} from './business.decorator'

export interface BusinessRequest {
  user?: { id: string }
  headers: Record<string, string | string[] | undefined>
  business?: {
    id: string
    member: BusinessMember
  }
}

/**
 * Kiểm tra header X-Business-Id + membership, scoped toàn bộ truy vấn theo businessId.
 * Tự skips nếu không có @BusinessScoped().
 */
@Injectable()
export class BusinessAccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly businessMemberRepository: BusinessMemberRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const scoped = this.reflector.getAllAndOverride<boolean>(BUSINESS_SCOPED_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (!scoped) {
      return true
    }

    const request = context.switchToHttp().getRequest<BusinessRequest>()
    const userId = request.user?.id
    if (!userId) {
      throw new ForbiddenException()
    }

    const businessId = this.extractBusinessId(request)
    if (!businessId) {
      throw new ForbiddenException('Missing X-Business-Id header')
    }

    const member = await this.businessMemberRepository
      .findOneByBusinessIdAndUserId(businessId, userId)
    if (!member) {
      throw new ForbiddenException('Not a member of this business')
    }

    const action = this.reflector.getAllAndOverride<BusinessAction>(BUSINESS_PERMISSION_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (action) {
      const platform = this.reflector.getAllAndOverride<string>(BUSINESS_PLATFORM_KEY, [
        context.getHandler(),
        context.getClass(),
      ])
      if (!resolvePermission(member, action, platform)) {
        throw new ForbiddenException(`Missing permission: ${action}`)
      }
    }

    request.business = { id: businessId, member }
    return true
  }

  private extractBusinessId(request: BusinessRequest): string | undefined {
    const value = request.headers[BUSINESS_HEADER]
    if (Array.isArray(value)) {
      return value[0]
    }
    return value
  }
}