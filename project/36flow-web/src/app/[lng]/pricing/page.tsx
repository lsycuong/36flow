import type { Metadata } from 'next'
import { useTranslation } from '@/app/i18n'
import { fallbackLng, languages } from '@/app/i18n/settings'
import { getMetadata } from '@/utils/metadata'
import PricingCore from './PricingCore'

interface PageProps {
  params: Promise<{ lng: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  let { lng } = await params
  if (!languages.includes(lng))
    lng = fallbackLng

  const { t } = await useTranslation(lng, 'pricing')
  return getMetadata(
    {
      title: `${t('title') || 'Bảng giá & Gói dịch vụ AI'} | 36Flow`,
      description: t('subtitle') || 'Định giá linh hoạt, không chi phí ẩn. Nạp Credit nhanh 24/7.',
    },
    lng,
    '/pricing',
  )
}

export default function PricingPage() {
  return <PricingCore />
}
