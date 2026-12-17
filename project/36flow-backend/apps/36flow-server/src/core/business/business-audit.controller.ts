import { Controller, Get } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { ApiDoc } from '@yikart/common'
import { AuditLogService } from './business-audit.service'
import { BusinessScoped, GetBusinessId, RequireBusinessPermission } from './business.decorator'

@ApiTags('Businesses/Audit')
@Controller({ path: '/businesses/audit', version: '1' })
export class BusinessAuditController {
  constructor(private readonly auditLogService: AuditLogService) {}

  @BusinessScoped()
  @RequireBusinessPermission('read')
  @ApiDoc({
    summary: '商家审计日志',
  })
  @Get('/')
  async list(@GetBusinessId() businessId: string) {
    return this.auditLogService.list(businessId)
  }
}