import { dir } from 'i18next'
import { headers } from 'next/headers'
import Script from 'next/script'
import { useTranslation } from '@/app/i18n'
import { getHreflang } from '@/app/i18n/languageConfig'
import { fallbackLng, languages } from '@/app/i18n/settings'
import LayoutSidebar from '@/app/layout/LayoutSidebar'
import { MainContent } from '@/app/layout/MainContent'
import HomeMeshBackground from '@/app/layout/HomeMeshBackground'
import MobileNav from '@/app/layout/MobileNav'
import { ChannelManager } from '@/components/ChannelManager'
import { PricingModal } from '@/components/pricing/PricingModal'
import { BrandManagerModal } from '@/components/brand/BrandManagerModal'
import { Providers } from '../layout/Providers'
import '../globals.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ lng: string }> }) {
  let { lng } = await params
  if (!languages.includes(lng))
    lng = fallbackLng
  const { t } = await useTranslation(lng)

  const headersList = await headers()
  const host = headersList.get('host') || 'localhost:3000'
  const proto = headersList.get('x-forwarded-proto') || 'https'
  const baseUrl = `${proto}://${host}`

  // 生成hreflang链接
  const alternateRefs = languages.map(lang => ({
    href: `${baseUrl}/${lang}`,
    hreflang: getHreflang(lang),
  }))

  // 添加x-default
  alternateRefs.push({
    href: `${baseUrl}/en`,
    hreflang: 'x-default',
  })

  return {
    title: t('title'),
    description: t('content'),
    keywords: `36flowgram, 36FlowGram, social media, scheduler, ${new URL(baseUrl).hostname}`,
    alternates: {
      languages: Object.fromEntries(alternateRefs.map(({ href, hreflang }) => [hreflang, href])),
    },
  }
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode
  params: Promise<{ lng: string }>
}>) {
  const { lng } = await params
  const autoLoginToken = process.env.AUTO_LOGIN_TOKEN?.trim() || undefined

  return (
    <html lang={lng} dir={dir(lng)} suppressHydrationWarning>
      <head>
        <meta name="msvalidate.01" content="FD5353C7C4A19D33CB0E8C7F0240B1F1" />
        <meta
          name="google-site-verification"
          content="tc0EuxFIXvEW3lgie3jjqopDfYHc-Cw5MyZ93F91Wrg"
        />
        <meta
          name="google-site-verification"
          content="sPyHcKp5GBej4O1pTNzZsGRGRxBLZq1_3ZV-UrgTX6U"
        />
      </head>
      <body suppressHydrationWarning>
        {/* Rewardful 脚本 */}
        <Script
          id="rewardful-init"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(w,r){w._rwq=r;w[r]=w[r]||function(){(w[r].q=w[r].q||[]).push(arguments)}})(window,'rewardful');`,
          }}
        />
        <Script src="https://r.wdfl.co/rw.js" data-rewardful="ded70f" strategy="afterInteractive" />
        <Providers lng={lng} autoLoginToken={autoLoginToken}>
          {/* 全局频道管理弹框 */}
          <ChannelManager />
          {/* 全局 Pricing / Nạp Credit Modal */}
          <PricingModal />
          {/* 全局 Brand Quản lý Thương Hiệu Modal */}
          <BrandManagerModal />
          <p className="hidden">Impact-Site-Verification: f9836212-462a-482f-9232-8a877970eacf</p>
          {/* 移动端顶部导航 - fixed 定位，独立于 flex 布局 */}
          <MobileNav />
          {/* 首页及 AI Social 页面全屏 WebGL Canvas 背景 */}
          <HomeMeshBackground />
          <div className="relative z-10 flex h-screen h-[100dvh] max-h-[100dvh] w-full bg-transparent overflow-hidden">
            {/* 桌面端侧边栏 */}
            <LayoutSidebar />
            {/* 主内容区域 - 根据页面类型动态控制 pt-14 */}
            <MainContent>{children}</MainContent>
          </div>
        </Providers>
      </body>
    </html>
  )
}
