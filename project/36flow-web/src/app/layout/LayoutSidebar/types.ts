/**
 * LayoutSidebar - 侧边栏共享类型定义
 */

import type { SettingsTab } from '@/store/settingsModal'

/** 底部功能区回调 Props */
export interface BottomSectionCallbacks {
  /** 打开设置弹框 */
  onOpenSettings: (defaultTab?: SettingsTab) => void
}

/** 底部功能区 Props */
export interface BottomSectionProps extends BottomSectionCallbacks {}

/** 用户区域 Props */
export interface UserSectionProps {
  /** 登录回调 */
  onLogin: () => void
  /** 打开设置弹框 */
  onOpenSettings: (defaultTab?: SettingsTab) => void
}

/** Logo 区域 Props */
export interface LogoSectionProps {}

/** 导航项数据类型 */
export interface NavItemData {
  path?: string
  translationKey: string
  icon?: React.ReactNode
  children?: NavItemData[]
}

/** 导航区域 Props */
export interface NavSectionProps {
  /** 导航项列表 */
  items: NavItemData[]
  /** 当前激活的路由 */
  currentRoute: string
}

/** 用户下拉菜单 Props */
export interface UserDropdownMenuProps {
  /** 打开设置弹框 */
  onOpenSettings: (defaultTab?: SettingsTab) => void
}
