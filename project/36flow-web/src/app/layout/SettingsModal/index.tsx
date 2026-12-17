/**
 * SettingsModal - 设置弹框组件
 * 包含个人资料、Agent、通用设置等功能
 * 采用可扩展的 Tab 配置结构
 * 支持移动端响应式布局
 */

'use client'

import type { ReactNode } from 'react'
import type { SettingsTab } from '@/store/settingsModal'
import { Building2, Coins, Globe, Headphones, Palette, User } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { useTransClient } from '@/app/i18n/client'
import { BrandWordmark } from '@/app/layout/shared'
import logo from '@/assets/images/logo.png'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useUserStore } from '@/store/user'
import { cn } from '@/utils/className'
import {
  BrandTab,
  BusinessTab,
  GeneralTab,
  PointsTab,
  ProfileTab,
  SupportTab,
} from './tabs'

/** Tab 配置项类型 */
interface TabConfig {
  key: SettingsTab
  icon: ReactNode
  label: string
  /** 是否需要登录才能显示 */
  requireAuth?: boolean
}

/** 设置页面类型（导出供外部使用） */
export type { SettingsTab } from '@/store/settingsModal'

export interface SettingsModalProps {
  /** 是否显示弹框 */
  open: boolean
  /** 关闭弹框回调 */
  onClose: () => void
  /** 默认选中的 Tab */
  defaultTab?: SettingsTab
}

/**
 * SettingsModal 设置弹框组件
 */
export function SettingsModal({ open, onClose, defaultTab }: SettingsModalProps) {
  // 预加载所有子组件需要的 namespace，避免切换 tab 时闪烁
  const { t } = useTransClient(['settings', 'profile'])
  const token = useUserStore(state => state.token)
  const isLoggedIn = !!token
  const [activeTab, setActiveTab] = useState<SettingsTab>('general')
  const tabContainerRef = useRef<HTMLDivElement>(null)

  // 打开弹框时，如果有 defaultTab 则使用它
  useEffect(() => {
    if (open && defaultTab) {
      setActiveTab(defaultTab === 'profile' ? 'general' : defaultTab)
    }
  }, [open, defaultTab])

  // 选中 Tab 自动居中（仅移动端水平滚动时生效）
  useEffect(() => {
    if (!open)
      return

    const scrollToCenter = () => {
      const container = tabContainerRef.current
      if (!container)
        return

      // 容器不可水平滚动时跳过（桌面端垂直布局）
      if (container.scrollWidth <= container.clientWidth)
        return

      const activeElement = container.querySelector(
        `[data-tab-key="${activeTab}"]`,
      ) as HTMLElement
      if (!activeElement)
        return

      const containerWidth = container.clientWidth
      const tabCenter = activeElement.offsetLeft + activeElement.offsetWidth / 2
      const targetScroll = tabCenter - containerWidth / 2

      const maxScroll = container.scrollWidth - containerWidth
      const finalScroll = Math.max(0, Math.min(targetScroll, maxScroll))

      container.scrollTo({ left: finalScroll, behavior: 'smooth' })
    }

    // 延迟执行，等待 Dialog 入场动画完成后 DOM 尺寸才正确
    const raf = requestAnimationFrame(() => {
      scrollToCenter()
    })

    return () => cancelAnimationFrame(raf)
  }, [activeTab, open])

  // Tab 配置列表（易于扩展）
  const tabConfigs: TabConfig[] = [
    {
      key: 'general',
      icon: <User className="h-4 w-4 text-primary" />,
      label: 'Cài đặt & Tài khoản',
    },
    {
      key: 'business',
      icon: <Building2 className="h-4 w-4 text-primary" />,
      label: 'Business Workspace',
      requireAuth: true,
    },
    {
      key: 'brand',
      icon: <Palette className="h-4 w-4 text-purple-400" />,
      label: 'Thương hiệu (Brand)',
      requireAuth: true,
    },
    {
      key: 'points',
      icon: <Coins className="h-4 w-4 text-amber-400" />,
      label: 'Points & Credit',
      requireAuth: true,
    },
    {
      key: 'support',
      icon: <Headphones className="h-4 w-4 text-cyan-500" />,
      label: 'Hỗ trợ khách hàng',
    },
  ]

  // 根据登录状态和 placeId 过滤 Tab
  const visibleTabs = tabConfigs.filter((tab) => {
    if (tab.requireAuth && !isLoggedIn)
      return false
    return true
  })

  // 渲染右侧内容
  const renderContent = () => {
    switch (activeTab) {
      case 'profile':
      case 'general':
        return <GeneralTab />
      case 'business':
        return isLoggedIn ? <BusinessTab /> : <GeneralTab />
      case 'brand':
        return isLoggedIn ? <BrandTab /> : <GeneralTab />
      case 'points':
        return isLoggedIn ? <PointsTab /> : <GeneralTab />
      case 'support':
        return <SupportTab />
      default:
        return <GeneralTab />
    }
  }

  return (
    <Dialog open={open} onOpenChange={isOpen => !isOpen && onClose()}>
      <DialogContent
        className="w-[96vw] max-w-[1140px] xl:max-w-[1240px] gap-0 overflow-hidden p-0 sm:p-0 md:w-[94vw] lg:w-[1140px] xl:w-[1240px] border border-border/80 shadow-2xl bg-card rounded-2xl"
        aria-describedby={undefined}
      >
        <DialogTitle className="sr-only">{t('title')}</DialogTitle>

        {/* 移动端布局：垂直排列；桌面端：水平排列 */}
        <div className="flex h-[90vh] max-h-[760px] flex-col overflow-hidden md:h-[82vh] md:max-h-[820px] md:flex-row">
          {/* 侧边栏/顶部导航 */}
          <div className="flex w-full shrink-0 overflow-hidden flex-col border-b border-border/60 bg-muted/20 md:w-56 lg:w-60 md:border-b-0 md:border-r">
            {/* 侧边栏头部 - Logo + 项目名称 */}
            <div className="flex h-14 shrink-0 items-center gap-2.5 px-4 md:h-auto md:px-5 md:py-4 border-b border-border/40">
              <Image src={logo} alt="36Flow" width={26} height={26} className="hidden md:block md:h-7 md:w-7 drop-shadow-xs" />
              <BrandWordmark as="h1" size="sidebar" className="text-xs 2xl:text-sm font-bold" />
            </div>

            {/* Tab 列表 - 移动端水平滚动，桌面端垂直列表 */}
            <div ref={tabContainerRef} className="relative flex gap-1 overflow-x-auto scrollbar-none snap-x snap-mandatory px-3 py-2.5 md:flex-col md:snap-none md:overflow-x-visible md:px-3 md:py-3.5 space-y-0.5">
              {visibleTabs.map((tab) => {
                const isActive = activeTab === tab.key

                return (
                  <button
                    key={tab.key}
                    data-tab-key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={cn(
                      'snap-center flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-left text-xs sm:text-sm font-medium transition-all md:gap-2.5 md:py-2.5 cursor-pointer',
                      isActive
                        ? 'bg-foreground/10 text-foreground font-semibold shadow-xs border border-border/60'
                        : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    )}
                  >
                    <span className="relative flex items-center justify-center">{tab.icon}</span>
                    <span className="whitespace-nowrap">{tab.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 右侧/下方内容区域 */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background">
            {/* 右侧头部 - 设置标题 */}
            <div className="hidden shrink-0 items-center justify-between border-b border-border/60 px-6 py-3.5 md:flex">
              <h2 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
                <span>{visibleTabs.find(t => t.key === activeTab)?.label || t('title')}</span>
              </h2>
            </div>

            {/* 右侧内容 - 确保内容区域可以正确滚动 */}
            <div className="flex-1 overflow-y-auto overflow-x-auto px-4 py-4 md:px-7 md:py-6 scrollbar-thin scrollbar-thumb-zinc-700/60 hover:scrollbar-thumb-zinc-500">
              <div className="flex min-h-full min-w-0 flex-col">{renderContent()}</div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default SettingsModal
