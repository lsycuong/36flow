import type { MobileNavListProps } from '../types'
import type { IRouterDataItem } from '@/app/layout/routerData'
import { useVisibleRouterData } from '@/app/layout/shared/hooks/useVisibleRouterData'
import { cn } from '@/utils/className'
import { MobileMyChannelsButton } from './MobileMyChannelsButton'
import { MobileNavItem } from './MobileNavItem'

function normalizeRoute(p?: string) {
  if (!p) return ''
  const clean = p.replace(/^\/[a-z]{2}(\/|$)/, '/').replace(/\/$/, '')
  return clean === '' ? '/' : clean
}

function isRouteActive(item: IRouterDataItem, currentRoute: string): boolean {
  const cleanCurrent = normalizeRoute(currentRoute)
  const cleanItem = normalizeRoute(item.path)

  if (cleanItem !== '' && cleanItem === cleanCurrent) {
    return true
  }

  // Khi ở trang /chat hoặc /chat/... thì active mục AI Agent
  const isAiAgent = cleanItem === '/' || item.translationKey === 'aiSocial'
  if (isAiAgent && (cleanCurrent === '/' || cleanCurrent.startsWith('/chat') || cleanCurrent.startsWith('/ai-social'))) {
    return true
  }

  return item.children?.some(child => isRouteActive(child, currentRoute)) ?? false
}

export function MobileNavList({ currentRoute, onClose, onOpenMyChannels }: MobileNavListProps) {
  const visibleRoutes = useVisibleRouterData()

  // Loại bỏ các route đã ẩn/comment: tasksHistory, agentAssets
  const filteredRoutes = visibleRoutes.filter(
    item =>
      item.translationKey !== 'tasksHistory'
      && item.translationKey !== 'header.agentAssets',
  )

  const renderRouteItem = (item: IRouterDataItem, level = 0): React.ReactNode => {
    const isActive = isRouteActive(item, currentRoute)

    return (
      <div key={item.path || item.translationKey} className="space-y-1">
        {item.path ? (
          <MobileNavItem
            path={item.path}
            translationKey={item.translationKey}
            icon={level === 0 ? item.icon : undefined}
            isActive={isActive}
            onClose={onClose}
            className={cn(level > 0 && 'ml-6 py-2.5 text-sm')}
          />
        ) : null}
        {item.children?.length ? (
          <div className={cn('space-y-1 border-l border-border/70 pl-2', level === 0 && 'ml-4')}>
            {item.children.map((child: IRouterDataItem) => renderRouteItem(child, level + 1))}
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <nav className="flex flex-col gap-1 p-4" data-testid="mobile-nav-list">
      {/* Các menu điều hướng chính được đưa ra ngoài trực tiếp */}
      <div className="flex flex-col gap-1" data-testid="mobile-nav-routes">
        {filteredRoutes.map((item: IRouterDataItem) => renderRouteItem(item))}

        {/* Kênh của tôi */}
        <MobileMyChannelsButton onClose={onClose} onOpenMyChannels={onOpenMyChannels} />
      </div>
    </nav>
  )
}
