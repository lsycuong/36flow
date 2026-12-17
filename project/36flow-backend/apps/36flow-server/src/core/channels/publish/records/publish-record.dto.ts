import { AccountType, createZodDto } from '@yikart/common'
import { PublishRecordLinkStatus, PublishStatus } from '@yikart/mongodb'
import { z } from 'zod'

const PublishRecordTimeRangeSchema = z.preprocess(
  (value) => {
    if (!value) return undefined
    if (typeof value === 'string') {
      const parts = value.split(',')
      return parts.length >= 2 ? [parts[0], parts[1]] : value
    }
    if (Array.isArray(value)) {
      return value
    }
    if (typeof value === 'object') {
      const vals = Object.values(value)
      if (vals.length >= 2) {
        return [vals[0], vals[1]]
      }
    }
    return value
  },
  z.tuple([
    z.coerce.date().describe('开始时间'),
    z.coerce.date().describe('结束时间'),
  ]),
).optional().describe('发布时间范围')

export const PublishRecordAccountQuerySchema = z.object({
  accountId: z.preprocess(v => (v === '' || v === null ? undefined : v), z.string().optional()).describe('账号 ID'),
  accountType: z.preprocess(
    v => (v === '' || v === null || v === 'undefined' ? undefined : v),
    z.enum(AccountType).optional(),
  ).describe('账号平台'),
  time: PublishRecordTimeRangeSchema,
})

export class PublishRecordAccountQueryDto extends createZodDto(PublishRecordAccountQuerySchema) {}

export const PublishRecordListQuerySchema = PublishRecordAccountQuerySchema.extend({
  status: z.preprocess(
    v => (v === '' || v === null || v === undefined || v === 'undefined' || Number.isNaN(Number(v)) ? undefined : Number(v)),
    z.enum(PublishStatus).optional(),
  ).describe('发布状态'),
})

export class PublishRecordListQueryDto extends createZodDto(PublishRecordListQuerySchema) {}

export const PublishRecordWorkLinkUpdateSchema = z.object({
  workLink: z.string().min(1).optional().describe('作品链接'),
  dataId: z.string().min(1).optional().describe('作品数据 ID'),
  platformWorkId: z.string().min(1).optional().describe('平台作品 ID'),
  linkStatus: z.enum(PublishRecordLinkStatus).default(PublishRecordLinkStatus.READY).describe('作品链接状态'),
  linkError: z.string().optional().describe('作品链接获取错误'),
  linkMeta: z.record(z.string(), z.any()).optional().describe('作品链接扩展信息'),
})

export class PublishRecordWorkLinkUpdateDto extends createZodDto(PublishRecordWorkLinkUpdateSchema) {}
