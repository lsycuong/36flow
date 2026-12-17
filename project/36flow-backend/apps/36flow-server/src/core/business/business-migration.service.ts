import { Injectable } from '@nestjs/common'
import { BusinessRepository } from '@yikart/mongodb'

export interface UserToMigrate {
  id: string
  name: string
  accountIds: string[]
}

export interface MigratedUser {
  userId: string
  businessId: string
}

export interface MigrationBatchPlan {
  user: UserToMigrate
  businessId: string
  isDefault: boolean
  ownerMemberUserId: string
}

/**
 * Thuần logic (không I/O): sinh kế hoạch migration cho từng user.
 * - User đã có business default → không tạo mới (idempotent).
 * - Chưa có → tạo business default + member OWNER.
 */
export function buildUserMigrationPlan(
  user: UserToMigrate,
  existingBusinessId: string | undefined,
  nextBusinessId: () => string,
): MigrationBatchPlan | null {
  const businessId = existingBusinessId ?? nextBusinessId()
  return {
    user,
    businessId,
    isDefault: true,
    ownerMemberUserId: user.id,
  }
}

@Injectable()
export class BusinessMigrationService {
  constructor(private readonly businessRepository: BusinessRepository) {}

  /**
   * Đánh dấu user đã migrate bằng cách tạo một business default duy nhất.
   * Nếu user chưa có business nào, tạo mới (đại diện cho việc đã migrate).
   */
  async resolveOrCreateDefault(userId: string, name: string): Promise<MigratedUser> {
    const existing = await this.businessRepository.findDefaultByOwnerUserId(userId)
    if (existing) {
      return { userId, businessId: existing.id }
    }
    const hasAny = await this.businessRepository.listByOwnerUserId(userId)
    if (hasAny.length > 0) {
      const first = hasAny[0]
      await this.businessRepository.updateById(first.id, { isDefault: true })
      return { userId, businessId: first.id }
    }
    const created = await this.businessRepository.create({
      ownerUserId: userId,
      name,
      isDefault: true,
    })
    return { userId, businessId: created.id }
  }
}