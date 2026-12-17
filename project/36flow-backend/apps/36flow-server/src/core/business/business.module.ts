import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { BusinessAccessGuard } from './business-access.guard'
import { BusinessAuditController } from './business-audit.controller'
import { AuditLogService } from './business-audit.service'
import { BusinessController } from './business.controller'
import { BusinessInviteController } from './business-invite.controller'
import { BusinessInviteService } from './business-invite.service'
import { BusinessService } from './business.service'
import { BusinessMigrationService } from './business-migration.service'

@Module({
  controllers: [BusinessController, BusinessInviteController, BusinessAuditController],
  providers: [
    BusinessService,
    BusinessInviteService,
    AuditLogService,
    BusinessMigrationService,
    {
      provide: APP_GUARD,
      useClass: BusinessAccessGuard,
    },
  ],
  exports: [BusinessService, BusinessInviteService, AuditLogService, BusinessMigrationService],
})
export class BusinessModule {}