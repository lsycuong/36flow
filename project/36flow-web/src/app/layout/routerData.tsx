/**
 * 路由/导航数据配置
 * 包含开源版保留导航项的图标、路径、翻译键等信息。
 */

import {
  BarChart3,
  Bot,
  CreditCard,
  History,
  Layers,
  PenTool,
  Share2,
  Sparkles,
} from 'lucide-react'

export interface IRouterDataItem {
  // 导航标题
  name: string
  // 翻译键
  translationKey: string
  // 跳转链接
  path?: string
  // 图标
  icon?: React.ReactNode
  // 子导航
  children?: IRouterDataItem[]
}

export const routerData: IRouterDataItem[] = [
  {
    name: 'AI Agent',
    translationKey: 'aiSocial',
    path: '/',
    icon: <Sparkles size={20} />,
  },
  {
    name: 'Tạo bài đăng',
    translationKey: 'header.draftBox',
    path: '/draft-box',
    icon: <PenTool size={20} />,
  },
  {
    name: 'Đăng bài đa kênh',
    translationKey: 'accounts',
    path: '/accounts',
    icon: <Share2 size={20} />,
  },
  {
    name: 'Nuôi kênh',
    translationKey: 'aiCampaigns',
    path: '/campaigns',
    icon: <Layers size={20} />,
  },
  {
    name: 'Nạp Credit',
    translationKey: 'pricing',
    path: '/pricing',
    icon: <CreditCard size={20} />,
  },
  {
    name: 'Thống kê',
    translationKey: 'contentAnalytics',
    path: '/data-statistics',
    icon: <BarChart3 size={20} />,
  },
]

export const visibleRouterData = routerData
