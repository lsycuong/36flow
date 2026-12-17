import { Injectable } from '@nestjs/common'
import { AuditLogRepository, AuditAction, type AuditLog } from '@yikart/mongodb'

@Injectable()
export class AuditLogService {
  constructor(private readonly auditLogRepository: AuditLogRepository) {}

  async record(input: {
    businessId: string
    action: AuditAction
    entity: string
    entityId: string
    actorId: string
    actorName?: string
  }): Promise<AuditLog> {
    return this.auditLogRepository.create({
      businessId: input.businessId,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      actorId: input.actorId,
      actorName: input.actorName,
    })
  }

  async list(businessId: string): Promise<AuditLog[]> {
    return this.auditLogRepository.listByBusinessId(businessId)
  }
}