/**
 * 36Flow - AI Social Home Page
 * AI Agent Tự Động Nuôi Kênh, Làm Video Ngắn & Đăng Bài Đa Nền Tảng
 */

import dynamic from 'next/dynamic'
import { useTranslation } from '@/app/i18n'
import { fallbackLng, languages } from '@/app/i18n/languageConfig'
import { getMetadata } from '@/utils/metadata'

interface PageParams {
  params: Promise<{ lng: string }>
}

export async function generateMetadata({ params }: PageParams) {
  let { lng } = await params
  if (!languages.includes(lng))
    lng = fallbackLng

  const { t } = await useTranslation(lng, 'home')

  const title = t('seo.title', {
    defaultValue: '36Flow - AI Agent Tự Động Nuôi Kênh, Làm Video Ngắn & Đăng Bài Và Tăng Tương Tác Đa Nền Tảng',
  })
  const description = t('seo.description', {
    defaultValue:
      'AI Agent giúp bạn nuôi kênh hàng loạt và đăng bài đa nền tảng: Lên lịch đăng bài nhiều tháng, tự viết bài thu hút, tự tạo video ngắn bắt trend và đăng đồng loạt lên TikTok, Facebook, YouTube, Instagram, trực kênh và tăng tương tác, chỉ với 1 câu lệnh.',
  })
  const keywords = t('seo.keywords', {
    defaultValue:
      'AI Agent nuôi kênh tự động, AI Agent làm video ngắn, đăng bài đa kênh, tăng tương tác đa nền tảng, tự động đăng bài facebook tiktok, viết bài bán hàng AI, AI marketing cho người mới, quản lý fanpage tự động, 36Flow',
  })

  return getMetadata(
    {
      title,
      description,
      keywords: `${keywords}, 36flow, 36Flow`,
      openGraph: {
        title,
        description,
        type: 'website',
        locale: lng,
        siteName: '36Flow AI',
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
      },
      referrer: 'no-referrer',
    },
    lng,
    '/',
  )
}

const AiSocialPageContent = dynamic(
  () => import('./ai-social/AiSocialPageContent').then(m => m.AiSocialPageContent),
  {
    ssr: false,
  },
)

export default function HomePage() {
  return <AiSocialPageContent />
}
