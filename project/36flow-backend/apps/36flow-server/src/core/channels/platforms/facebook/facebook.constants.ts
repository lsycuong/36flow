import type { PlatformStaticMetadata } from '../platforms.interface'
import { AccountType } from '@yikart/common'
import { AuthType, ChannelWorkAnalyticsDataSource, CompletionStrategy, EditorType, PublishContentMode } from '../platforms.interface'
import { FacebookOptionSchema } from './facebook.schema'

export const FACEBOOK_METADATA = {
  platform: AccountType.Facebook,
  displayName: { 'en-US': 'Facebook', 'vi-VN': 'Facebook' },
  authType: AuthType.OAuth2,
  emptyAccountHint: {
    title: {
      'en-US': 'No Facebook Page found',
      'vi-VN': 'Không tìm thấy Facebook Page',
    },
    description: {
      'en-US': 'Create a Facebook Page first, or make sure this Facebook account has access to a Page, then authorize again.',
      'vi-VN': 'Vui lòng tạo Facebook Page trước, hoặc đảm bảo tài khoản Facebook này có quyền truy cập vào một Page, rồi xác thực lại.',
    },
    action: {
      label: {
        'en-US': 'Create Facebook Page',
        'vi-VN': 'Tạo Facebook Page',
      },
      url: 'https://www.facebook.com/pages/create',
    },
  },
  editor: EditorType.Text,
  contentLimits: { modes: [PublishContentMode.Text, PublishContentMode.ImageText, PublishContentMode.Video], maxBodyLength: 63206, maxImages: 10, maxVideos: 1 },
  mediaRules: { imageFormats: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'tiff'], videoFormats: ['mp4', 'mov', 'avi'], maxImageSize: 10 * 1024 * 1024, maxVideoSize: 1024 * 1024 * 1024, maxVideoDuration: 90 },
  topic: { supported: true },
  publishPolicy: {
    completionStrategy: CompletionStrategy.Sync,
    scheduleByPlatform: false,
    updateSupported: false,
  },
  analytics: { work: { dataSources: [ChannelWorkAnalyticsDataSource.PostInsightCrawler] } },
  optionSchema: FacebookOptionSchema,
} satisfies PlatformStaticMetadata
