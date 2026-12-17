import { Module } from '@nestjs/common'
import { AcbCronService } from './acb-cron.service'
import { PaymentController } from './payment.controller'

@Module({
  controllers: [PaymentController],
  providers: [AcbCronService],
  exports: [AcbCronService],
})
export class PaymentModule {}
