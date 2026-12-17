import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { DEFAULT_SCHEMA_OPTIONS } from '../mongodb.constants'
import { WithTimestampSchema } from './timestamp.schema'

@Schema({ ...DEFAULT_SCHEMA_OPTIONS, collection: 'bank_transaction' })
export class BankTransaction extends WithTimestampSchema {
  id: string

  @Prop({ required: true, type: String, index: true, unique: true })
  transactionID: string

  @Prop({ required: true, type: Number })
  amount: number

  @Prop({ required: true, type: String })
  description: string

  @Prop({ required: false, type: String })
  transactionDate?: string

  @Prop({ required: true, type: String, index: true })
  type: string

  @Prop({ required: false, type: String, index: true })
  userId?: string

  @Prop({ required: false, type: Number, default: 0 })
  creditsAdded?: number

  @Prop({ required: true, type: String, default: 'PROCESSED', index: true })
  status: string
}

export const BankTransactionSchema = SchemaFactory.createForClass(BankTransaction)
BankTransactionSchema.index({ transactionID: 1 }, { unique: true })
