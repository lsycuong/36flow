import { Suspense } from 'react'
import type { PageParams } from '@/app/globals'
import AccountPageCore from '@/app/[lng]/accounts/accountCore'
import { useTranslation } from '@/app/i18n'
import { getMetadata } from '@/utils/metadata'

export async function generateMetadata({ params }: PageParams) {
  const { lng } = await params
  const { t } = await useTranslation(lng, 'account')

  return await getMetadata(
    {
      title: t('seo.title'),
      description: t('seo.description'),
      keywords: t('seo.keywords'),
    },
    lng,
    '/accounts',
  )
}

interface AccountsPageProps {
  searchParams: Promise<{
    platform?: string
    spaceId?: string
    addChannel?: string
    updateChannel?: string
    action?: string
    aiGenerated?: string
    accountId?: string
    taskId?: string
    title?: string
    description?: string
    tags?: string
    medias?: string
  }>
}

export default async function Page({ searchParams }: AccountsPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined
  return (
    <Suspense fallback={null}>
      <AccountPageCore searchParams={resolvedSearchParams} />
    </Suspense>
  )
}
