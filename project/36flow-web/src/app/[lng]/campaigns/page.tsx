/**
 * Trang Chiến dịch & Nuôi kênh - Auto Campaigns
 * Quản lý chiến dịch tiếp thị tự động, lập lịch đăng bài ma trận kênh & nuôi kênh hàng loạt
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

  const { t } = await useTranslation(lng, 'campaign')

  return getMetadata(
    {
      title: t('meta.title'),
      description: t('meta.description'),
      keywords: t('meta.keywords'),
    },
    lng,
    '/campaigns',
  )
}

const CampaignsCore = dynamic(() => import('./CampaignsCore'), {
  ssr: false,
})

export default function CampaignsPage() {
  return <CampaignsCore />
}
