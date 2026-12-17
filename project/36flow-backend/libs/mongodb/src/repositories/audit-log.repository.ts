import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { AuditLog, AuditAction } from '../schemas/audit-log.schema'
import { BaseRepository } from './base.repository'

export class AuditLogRepository extends BaseRepository<AuditLog> {
  constructor(
    @InjectModel(AuditLog.name)
    private readonly auditLogModel: Model<AuditLog>,
  ) { super(auditLogModel) }

  async listByBusinessId(businessId: string): Promise<AuditLog[]> {
    return await this.auditLogModel
      .find({ businessId })
      .sort({ createdAt: -1 })
      .lean({ virtuals: true })
      .exec()
  }
}

export { AuditAction }