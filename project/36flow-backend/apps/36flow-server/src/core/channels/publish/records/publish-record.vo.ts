import { AccountType, createZodDto } from '@yikart/common'
import { PublishRecordLinkStatus, PublishRecordSource, PublishStatus, PublishType } from '@yikart/mongodb'
import { z } from 'zod'

export const ChannelPublishRecordVoSchema = z.object({
  id: z.string().describe('发布记录 ID'),
  flowId: z.string().nullish().describe('发布 Flow ID'),
  taskId: z.string().nullish().describe('外部任务 ID'),
  accountId: z.string().nullish().describe('账号 ID'),
  accountType: z.union([z.nativeEnum(AccountType), z.string()]).describe('账号平台'),
  type: z.preprocess(
    val => (val === 1 || val === '1' ? PublishType.ARTICLE : val === 2 || val === '2' ? PublishType.VIDEO : val),
    z.union([z.nativeEnum(PublishType), z.string(), z.number()]),
  ).describe('发布类型'),
  status: z.union([z.nativeEnum(PublishStatus), z.string(), z.number()]).describe('发布状态'),
  title: z.string().nullish().describe('标题'),
  desc: z.string().nullish().describe('正文'),
  publishTime: z.coerce.date().nullish().describe('发布时间'),
  platformWorkId: z.string().nullish().describe('平台作品 ID'),
  workLink: z.string().nullish().describe('作品链接'),
  linkStatus: z.union([z.nativeEnum(PublishRecordLinkStatus), z.string()]).nullish().describe('作品链接状态'),
  linkError: z.string().nullish().describe('作品链接获取错误'),
  linkMeta: z.record(z.string(), z.any()).nullish().describe('作品链接扩展信息'),
  videoUrl: z.string().nullish().describe('视频 URL'),
  coverUrl: z.string().nullish().describe('封面 URL'),
  imgUrlList: z.array(z.string()).nullish().describe('图片 URL 列表'),
  source: z.union([z.nativeEnum(PublishRecordSource), z.string()]).nullish().describe('发布来源'),
  errorMsg: z.string().nullish().describe('错误信息'),
  failReason: z.string().nullish().describe('失败原因'),
  errorData: z.object({
    type: z.string().describe('错误类型'),
    code: z.string().describe('错误码'),
    message: z.string().describe('错误消息'),
  }).nullish().describe('发布错误详情'),
  createdAt: z.coerce.date().nullish().describe('创建时间'),
  updatedAt: z.coerce.date().nullish().describe('更新时间'),
  dataOption: z.record(z.string(), z.any()).nullish(),
  option: z.record(z.string(), z.any()).nullish(),
})

export class ChannelPublishRecordVo extends createZodDto(
  ChannelPublishRecordVoSchema,
  'ChannelPublishRecordVo',
) {}

export const ChannelPublicPublishRecordVoSchema = z.object({
  id: z.string().describe('发布记录 ID'),
  accountType: z.union([z.nativeEnum(AccountType), z.string()]).describe('账号平台'),
  type: z.preprocess(
    val => (val === 1 || val === '1' ? PublishType.ARTICLE : val === 2 || val === '2' ? PublishType.VIDEO : val),
    z.union([z.nativeEnum(PublishType), z.string(), z.number()]),
  ).describe('发布类型'),
  status: z.union([z.nativeEnum(PublishStatus), z.string(), z.number()]).describe('发布状态'),
  publishTime: z.coerce.date().nullish().describe('发布时间'),
  platformWorkId: z.string().nullish().describe('平台作品 ID'),
  workLink: z.string().nullish().describe('作品链接'),
  linkStatus: z.union([z.nativeEnum(PublishRecordLinkStatus), z.string()]).nullish().describe('作品链接状态'),
  createdAt: z.coerce.date().nullish().describe('创建时间'),
  updatedAt: z.coerce.date().nullish().describe('更新时间'),
})

export class ChannelPublicPublishRecordVo extends createZodDto(
  ChannelPublicPublishRecordVoSchema,
  'ChannelPublicPublishRecordVo',
) {}

export const ChannelPublishUserActionVoSchema = z.object({
  recordId: z.string().describe('发布记录 ID'),
  platform: z.literal(AccountType.Douyin).describe('平台'),
  shareId: z.string().describe('抖音分享 ID'),
  schemeUrl: z.string().describe('抖音 App Scheme URL'),
  shortLink: z.string().describe('短链接'),
  expiresAt: z.coerce.date().optional().describe('过期时间'),
})

export class ChannelPublishUserActionVo extends createZodDto(
  ChannelPublishUserActionVoSchema,
  'ChannelPublishUserActionVo',
) {}
