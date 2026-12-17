/**
 * Trang Chi tiết Chiến dịch - Auto Campaigns
 * Xem & chỉnh sửa bản nháp chiến dịch trước khi khởi chạy
 */

import dynamic from 'next/dynamic'
import { useTranslation } from '@/app/i18n'
import { fallbackLng, languages } from '@/app/i18n/languageConfig'
import { getMetadata } from '@/utils/metadata'

interface PageParams {
  params: Promise<{ lng: string; campaignId: string }>
}

export async function generateMetadata({ params }: PageParams) {
  let { lng } = await params
  if (!languages.includes(lng))
    lng = fallbackLng

  const { t } = await useTranslation(lng, 'campaign')

  return getMetadata(
    {
      title: t('detail.meta.title'),
      description: t('detail.meta.description'),
      keywords: t('meta.keywords'),
    },
    lng,
    '/campaigns',
  )
}

const CampaignDetailCore = dynamic(() => import('./CampaignDetailCore'), {
  ssr: false,
})

export default function CampaignDetailPage() {
  return <CampaignDetailCore />
}
