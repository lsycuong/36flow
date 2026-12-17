import type { Metadata } from 'next'
import { useTranslation } from '@/app/i18n'
import { fallbackLng, languages } from '@/app/i18n/settings'
import { getMetadata } from '@/utils/metadata'
import { ContentAnalyticsCore } from './ContentAnalyticsCore'

interface PageProps {
  params: Promise<{ lng: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  let { lng } = await params
  if (!languages.includes(lng))
    lng = fallbackLng

  const { t } = await useTranslation(lng, 'dataStatistics')
  return getMetadata(
    {
      title: `${t('title') || 'Content Analytics - Phân Tích Dữ Liệu Kênh'} | 36Flow`,
      description: t('subtitle') || 'Thống kê lượt xem, thích, bình luận, chia sẻ từ các kênh truyền thông mạng xã hội.',
    },
    lng,
    '/data-statistics',
  )
}

export default async function DataStatisticsPage({ params }: PageProps) {
  const { lng } = await params
  return <ContentAnalyticsCore lng={lng} />
}
