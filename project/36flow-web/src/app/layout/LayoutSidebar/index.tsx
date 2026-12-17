/**
 * LayoutSidebar - 左侧侧边栏布局组件 (GetLayers High Transparency Translucent Glass)
 * 包含 Logo、主导航、底部功能区（余额、插件）、用户下拉菜单
 */

'use client'

import type { IRouterDataItem } from '../routerData'
import type { NavItemData } from './types'
import { useNavigationLogic, useVisibleRouterData } from '@/app/layout/shared'
import { useSettingsModalStore } from '@/store/settingsModal'
import { cn } from '@/utils/className'
import { BottomSection, LogoSection, NavSection, UserDropdownMenu } from './components'
import { ConfigManagerEntry } from './components/BottomSection/ConfigManagerEntry'
import { MyChannelsEntry } from './components/BottomSection/MyChannelsEntry'

function LayoutSidebar() {
  const { currRouter, isAuthPage } = useNavigationLogic()
  const visibleRoutes = useVisibleRouterData()

  const { openSettings } = useSettingsModalStore()

  const mapNavItem = (item: IRouterDataItem): NavItemData => ({
    path: item.path,
    translationKey: item.translationKey,
    icon: item.icon,
    children: item.children?.map(mapNavItem),
  })

  // 首页、auth、websit 页面不显示侧边栏
  if (isAuthPage) {
    return null
  }

  // 转换路由数据为 NavSection 所需格式
  const navItems = visibleRoutes.filter(item => item.translationKey !== 'myTasks').map(mapNavItem)

  // 首页、pricing、ai-social 叠加在动态背景上，移除独立背景与边框
  const isHomeOverlay = currRouter === '/' || currRouter?.includes('pricing') || currRouter?.includes('ai-social')

  return (
    <aside
      className={cn(
        'sticky left-0 top-0 hidden h-screen w-[94px] min-w-[94px] flex-col items-center gap-2 p-1.5 transition-all duration-300 lg:flex select-none',
        isHomeOverlay
          ? 'bg-transparent'
          : 'border-r border-zinc-200/80 bg-white/80 dark:border-white/10 dark:bg-[#060507]/80 backdrop-blur-xl',
      )}
    >
      {/* Logo 区域 */}
      <LogoSection />

      {/* 可滚动区域：主导航 */}
      <div className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden scrollbar-none">
        <NavSection items={navItems} currentRoute={currRouter!} />
      </div>

      {/* 底部固定区域 - 不随滚动 */}
      <div className="flex w-full flex-shrink-0 flex-col gap-1.5">
        {/* 配置管理入口 */}
        <ConfigManagerEntry />

        {/* 我的频道入口 */}
        <MyChannelsEntry />

        {/* 底部功能区 */}
        <BottomSection />

        {/* 用户下拉菜单 */}
        <div className="mt-1 border-t border-zinc-200/80 dark:border-white/10 pt-2 flex flex-col items-center justify-center w-full">
          <UserDropdownMenu onOpenSettings={openSettings} />
        </div>
      </div>
    </aside>
  )
}

export default LayoutSidebar
