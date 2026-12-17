/**
 * LogoSection - 侧边栏 Logo 区域
 * 窄轨设计：图标在上，品牌字标在下
 */

'use client'

import Image from 'next/image'
import Link from 'next/link'
import { BRAND_TITLE, BrandWordmark } from '@/app/layout/shared'
import logo from '@/assets/images/logo.png'

export function LogoSection() {
  return (
    <div className="mb-1 2xl:mb-2 w-full py-1 2xl:py-3">
      <Link
        href="/"
        className="group/logo flex flex-col items-center gap-1 2xl:gap-1.5 text-foreground no-underline hover:opacity-85"
        data-testid="sidebar-logo-link"
      >
        <Image src={logo} alt={BRAND_TITLE} width={26} height={26} className="2xl:w-7 2xl:h-7" />
        <BrandWordmark as="h1" size="sidebar" className="text-xs 2xl:text-sm" />
      </Link>
    </div>
  )
}
