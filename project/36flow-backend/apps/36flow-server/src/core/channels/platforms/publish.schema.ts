import type { Locale } from '@yikart/common'
import { AccountType } from '@yikart/common'
import { z } from 'zod'
import { BilibiliOptionSchema } from './bilibili/bilibili.schema'
import { DouyinOptionSchema } from './douyin/douyin.schema'
import { FacebookOptionSchema } from './facebook/facebook.schema'
import { InstagramOptionSchema } from './instagram/instagram.schema'
import { KwaiOptionSchema } from './kwai/kwai.schema'
import { LinkedInOptionSchema } from './linkedin/linkedin.schema'
import { PinterestOptionSchema } from './pinterest/pinterest.schema'
import { PublishContentMode } from './platforms.interface'
import { RedNoteOptionSchema } from './rednote/rednote.schema'
import { ThreadsOptionSchema } from './threads/threads.schema'
import { TiktokOptionSchema } from './tiktok/tiktok.schema'
import { TwitterOptionSchema } from './twitter/twitter.schema'
import { WeChatChannelsOptionSchema } from './wechat/wechat-channels/wechat-channels.schema'
import { WeChatOfficialOptionSchema } from './wechat/wechat-official/wechat-official.schema'
import { YoutubeOptionSchema } from './youtube/youtube.schema'

export enum PublishValidationIssueCode {
  Required = 'required',
  TooBig = 'too_big',
  TooSmall = 'too_small',
  InvalidCombination = 'invalid_combination',
  UnsupportedFormat = 'unsupported_format',
  UnsupportedContentMode = 'unsupported_content_mode',
  InvalidDuration = 'invalid_duration',
  InvalidUrl = 'invalid_url',
  InvalidOption = 'invalid_option',
}

export enum PublishValidationField {
  Post = 'post',
  Title = 'title',
  Body = 'body',
  Text = 'text',
  Media = 'media',
  Image = 'image',
  Video = 'video',
  Cover = 'cover',
  Topic = 'topic',
  Url = 'url',
  Option = 'option',
}

export enum PublishValidationCombination {
  ImageVideo = 'image_video',
  ReelImage = 'reel_image',
}

export interface PublishValidationIssue {
  code: PublishValidationIssueCode
  path: Array<string | number>
  message?: string
  params?: Record<string, unknown>
}

export function formatPublishValidationIssue(
  issue: PublishValidationIssue,
  locale: Locale,
): PublishValidationIssue {
  return {
    ...issue,
    message: getPublishValidationIssueMessage(issue, locale),
  }
}

function getPublishValidationIssueMessage(issue: PublishValidationIssue, locale: Locale): string {
  const label = getFieldLabel(getIssueField(issue), locale)

  switch (issue.code) {
    case PublishValidationIssueCode.Required:
      return locale === 'vi-VN'
        ? `${label} là trường bắt buộc`
        : `${label} is required`

    case PublishValidationIssueCode.TooBig:
      return getLimitMessage(issue, label, 'maximum', locale)

    case PublishValidationIssueCode.TooSmall:
      return getLimitMessage(issue, label, 'minimum', locale)

    case PublishValidationIssueCode.InvalidCombination:
      return getCombinationMessage(issue, locale)

    case PublishValidationIssueCode.UnsupportedFormat:
      return locale === 'vi-VN'
        ? `Định dạng ${label} không được hỗ trợ. Các định dạng hỗ trợ: ${getFormatsParam(issue)}`
        : `${label} format is not supported. Supported formats: ${getFormatsParam(issue)}`

    case PublishValidationIssueCode.UnsupportedContentMode:
      return locale === 'vi-VN'
        ? `Nền tảng không hỗ trợ đăng ${getContentModeLabel(issue, locale)}`
        : `Platform does not support ${getContentModeLabel(issue, locale)} publishing`

    case PublishValidationIssueCode.InvalidDuration:
      return getDurationMessage(issue, label, locale)

    case PublishValidationIssueCode.InvalidUrl:
      return locale === 'vi-VN'
        ? `${label} phải dùng HTTPS`
        : `${label} must use HTTPS`

    case PublishValidationIssueCode.InvalidOption:
      return locale === 'vi-VN'
        ? `${label} không hợp lệ`
        : `${label} is invalid`
  }
}

function getFieldLabel(field: PublishValidationField, locale: Locale): string {
  switch (field) {
    case PublishValidationField.Title:
      return locale === 'vi-VN' ? 'Tiêu đề' : 'Title'

    case PublishValidationField.Body:
      return locale === 'vi-VN' ? 'Nội dung' : 'Body'

    case PublishValidationField.Text:
      return locale === 'vi-VN' ? 'Văn bản' : 'Text'

    case PublishValidationField.Media:
      return locale === 'vi-VN' ? 'Phương tiện' : 'Media'

    case PublishValidationField.Image:
      return locale === 'vi-VN' ? 'Ảnh' : 'Image'

    case PublishValidationField.Video:
      return locale === 'vi-VN' ? 'Video' : 'Video'

    case PublishValidationField.Cover:
      return locale === 'vi-VN' ? 'Bìa' : 'Cover'

    case PublishValidationField.Topic:
      return locale === 'vi-VN' ? 'Chủ đề' : 'Topic'

    case PublishValidationField.Url:
      return locale === 'vi-VN' ? 'URL' : 'URL'

    case PublishValidationField.Option:
      return locale === 'vi-VN' ? 'Tùy chọn đăng' : 'Publish option'

    case PublishValidationField.Post:
      return locale === 'vi-VN' ? 'Nội dung đăng' : 'Post content'
  }
}

function getIssueField(issue: PublishValidationIssue): PublishValidationField {
  const field = issue.params?.['field']
  if (isPublishValidationField(field)) {
    return field
  }

  const lastPath = issue.path[issue.path.length - 1]
  if (isPublishValidationField(lastPath)) {
    return lastPath
  }

  return PublishValidationField.Post
}

function isPublishValidationField(value: unknown): value is PublishValidationField {
  return typeof value === 'string'
    && Object.values(PublishValidationField).includes(value as PublishValidationField)
}

function getCombinationMessage(issue: PublishValidationIssue, locale: Locale): string {
  if (issue.params?.['combination'] === PublishValidationCombination.ReelImage) {
    return locale === 'vi-VN'
      ? 'Reels không hỗ trợ phương tiện ảnh'
      : 'Reels do not support image media'
  }

  return locale === 'vi-VN'
    ? 'Không thể trộn ảnh và video trong cùng một bài đăng'
    : 'Images and videos cannot be mixed in one post'
}

function getNumberParam(issue: PublishValidationIssue, key: string): number {
  const value = issue.params?.[key]
  return Number(value ?? 0)
}

function getOptionalNumberParam(issue: PublishValidationIssue, key: string): number | undefined {
  const value = issue.params?.[key]
  return value === undefined ? undefined : Number(value)
}

function getDurationMessage(issue: PublishValidationIssue, label: string, locale: Locale): string {
  const minimum = getOptionalNumberParam(issue, 'minimum')
  const maximum = getOptionalNumberParam(issue, 'maximum')
  if (minimum !== undefined && maximum !== undefined) {
    return locale === 'vi-VN'
      ? `Thời lượng ${label} phải từ ${minimum} đến ${maximum} giây`
      : `${label} duration must be between ${minimum} and ${maximum} seconds`
  }
  if (minimum !== undefined) {
    return locale === 'vi-VN'
      ? `Thời lượng ${label} không được ít hơn ${minimum} giây`
      : `${label} duration must be at least ${minimum} seconds`
  }
  if (maximum !== undefined) {
    return locale === 'vi-VN'
      ? `Thời lượng ${label} không được vượt quá ${maximum} giây`
      : `${label} duration must be at most ${maximum} seconds`
  }
  return locale === 'vi-VN'
    ? `Thời lượng ${label} không hợp lệ`
    : `${label} duration is invalid`
}

function getLimitMessage(issue: PublishValidationIssue, label: string, boundKey: 'minimum' | 'maximum', locale: Locale): string {
  const bound = getNumberParam(issue, boundKey)
  if (issue.params?.['dimension'] === 'aspectRatio') {
    const current = getOptionalNumberParam(issue, 'current')
    const currentText = current === undefined
      ? ''
      : locale === 'vi-VN'
        ? `, hiện tại là ${current}`
        : `, current is ${current}`

    if (boundKey === 'minimum') {
      return locale === 'vi-VN'
        ? `Tỷ lệ khung hình ${label} phải ít nhất ${bound}${currentText}`
        : `${label} aspect ratio must be at least ${bound}${currentText}`
    }

    return locale === 'vi-VN'
      ? `Tỷ lệ khung hình ${label} không được vượt quá ${bound}${currentText}`
      : `${label} aspect ratio must be at most ${bound}${currentText}`
  }

  const unitLabel = getUnitLabel(issue, locale)
  if (boundKey === 'minimum') {
    return locale === 'vi-VN'
      ? `${label} phải ít nhất ${bound} ${unitLabel}`
      : `${label} must be at least ${bound} ${unitLabel}`
  }
  return locale === 'vi-VN'
    ? `${label} không được vượt quá ${bound} ${unitLabel}`
    : `${label} must be at most ${bound} ${unitLabel}`
}

function getFormatsParam(issue: PublishValidationIssue): string {
  const formats = issue.params?.['formats'] ?? issue.params?.['allowed']
  if (Array.isArray(formats)) {
    return formats.filter((format): format is string => typeof format === 'string').join(', ')
  }
  if (typeof formats === 'string') {
    return formats
  }
  return ''
}

function getContentModeLabel(issue: PublishValidationIssue, locale: Locale): string {
  const mode = issue.params?.['mode']
  if (mode === 'text' || mode === PublishContentMode.Text) {
    return locale === 'vi-VN' ? 'văn bản thuần' : 'text'
  }
  if (mode === 'image_text' || mode === PublishContentMode.ImageText) {
    return locale === 'vi-VN' ? 'ảnh-văn bản' : 'image-text'
  }
  if (mode === 'video' || mode === PublishContentMode.Video) {
    return locale === 'vi-VN' ? 'Video' : 'video'
  }
  return locale === 'vi-VN' ? 'chế độ nội dung này' : 'this content mode'
}

function getUnitLabel(issue: PublishValidationIssue, locale: Locale): string {
  const unit = issue.params?.['unit']
  if (unit === 'characters') {
    return locale === 'vi-VN' ? 'ký tự' : 'characters'
  }
  if (unit === 'items') {
    return locale === 'vi-VN' ? 'mục' : 'items'
  }
  if (unit === 'bytes') {
    return locale === 'vi-VN' ? 'byte' : 'bytes'
  }
  if (unit === 'pixels') {
    return locale === 'vi-VN' ? 'pixel' : 'pixels'
  }
  if (unit === 'seconds') {
    return locale === 'vi-VN' ? 'giây' : 'seconds'
  }
  return ''
}

export function createPlatformPublishOptionItemSchema<TShape extends z.ZodRawShape>(extraShape: TShape) {
  return z.discriminatedUnion('platform', [
    z.object({
      platform: z.literal(AccountType.Bilibili).describe('Platform'),
      option: BilibiliOptionSchema.describe('Tùy chọn đăng Bilibili'),
      ...extraShape,
    }),
    z.object({
      platform: z.literal(AccountType.YouTube).describe('Platform'),
      option: YoutubeOptionSchema.optional().describe('YouTube Tùy chọn đăng'),
      ...extraShape,
    }),
    z.object({
      platform: z.literal(AccountType.WeChatOfficial).describe('Platform'),
      option: WeChatOfficialOptionSchema.optional().describe('Tùy chọn đăng WeChat Official'),
      ...extraShape,
    }),
    z.object({
      platform: z.literal(AccountType.Facebook).describe('Platform'),
      option: FacebookOptionSchema.optional().describe('Facebook Tùy chọn đăng'),
      ...extraShape,
    }),
    z.object({
      platform: z.literal(AccountType.Instagram).describe('Platform'),
      option: InstagramOptionSchema.optional().describe('Instagram Tùy chọn đăng'),
      ...extraShape,
    }),
    z.object({
      platform: z.literal(AccountType.Threads).describe('Platform'),
      option: ThreadsOptionSchema.optional().describe('Threads Tùy chọn đăng'),
      ...extraShape,
    }),
    z.object({
      platform: z.literal(AccountType.Pinterest).describe('Platform'),
      option: PinterestOptionSchema.describe('Pinterest Tùy chọn đăng'),
      ...extraShape,
    }),
    z.object({
      platform: z.literal(AccountType.TikTok).describe('Platform'),
      option: TiktokOptionSchema.optional().describe('TikTok Tùy chọn đăng'),
      ...extraShape,
    }),
    z.object({
      platform: z.literal(AccountType.Douyin).describe('Platform'),
      option: DouyinOptionSchema.optional().describe('Tùy chọn đăng Douyin'),
      ...extraShape,
    }),
    z.object({
      platform: z.literal(AccountType.Twitter).describe('Platform'),
      option: TwitterOptionSchema.optional().describe('Twitter / X Tùy chọn đăng'),
      ...extraShape,
    }),
    z.object({
      platform: z.literal(AccountType.Kwai).describe('Platform'),
      option: KwaiOptionSchema.optional().describe('Tùy chọn đăng Kwai'),
      ...extraShape,
    }),
    z.object({
      platform: z.literal(AccountType.LinkedIn).describe('Platform'),
      option: LinkedInOptionSchema.optional().describe('LinkedIn Tùy chọn đăng'),
      ...extraShape,
    }),
    z.object({
      platform: z.literal(AccountType.RedNote).describe('Platform'),
      option: RedNoteOptionSchema.describe('Tùy chọn đăng RedNote'),
      ...extraShape,
    }),
    z.object({
      platform: z.literal(AccountType.WeChatChannels).describe('Platform'),
      option: WeChatChannelsOptionSchema.optional().describe('Tùy chọn đăng WeChat Channels'),
      ...extraShape,
    }),
  ])
}

export const PlatformPublishOptionItemSchema = createPlatformPublishOptionItemSchema({})

const topicPattern = /#([\w\p{Script=Han}]+)/gu

export function parseTopicsFromBody(body?: string): string[] {
  if (!body)
    return []
  const topics: string[] = []
  for (const match of body.matchAll(topicPattern)) {
    const topic = match[1]
    if (topic && !topics.includes(topic)) {
      topics.push(topic)
    }
  }
  return topics
}

export function stripTopicsFromBody(body?: string): string | undefined {
  if (body === undefined)
    return undefined
  return body
    .replace(topicPattern, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function parseTopicInsertionsFromBody(body?: string): Array<{ name: string, start: number }> {
  if (!body)
    return []

  const insertions: Array<{ name: string, start: number }> = []
  const seen = new Set<string>()
  for (const match of body.matchAll(topicPattern)) {
    const name = match[1]
    if (!name || seen.has(name)) {
      continue
    }
    seen.add(name)
    insertions.push({
      name,
      start: stripTopicsFromBody(body.slice(0, match.index))?.length ?? 0,
    })
  }
  return insertions
}

export type PlatformPublishOptionItem = z.infer<typeof PlatformPublishOptionItemSchema>
