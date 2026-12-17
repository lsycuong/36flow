/**
 * NavSection - 侧边栏主导航区域 (High Transparency Translucent Glass)
 * Increased transparency (bg-white/10), reduced opacity, ring-inset borders
 */

'use client'

import type { NavItemData, NavSectionProps } from '../types'
import Link from 'next/link'
import { useTransClient } from '@/app/i18n/client'
import { Glass } from '@/components/ui/Glass'
import { useGetClientLng } from '@/hooks/useSystem'
import { cn } from '@/utils/className'

interface NavItemProps {
  item: NavItemData
  currentRoute: string
  level?: number
}

/** GetLayers Signature 3-Star Animated Sparkles SVG (ok/index.html:L427-L447) */
const GetLayersSparkles = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <g className="spark-star spark-1" transform-origin="16.4 19.86">
      <path
        d="M16.4043 15.75C16.4488 15.7501 16.4923 15.7633 16.5293 15.7881C16.5664 15.8129 16.5953 15.8484 16.6123 15.8896L16.9502 17.0732C17.1004 17.6058 17.3851 18.0911 17.7764 18.4824C18.1676 18.8736 18.653 19.1574 19.1855 19.3076L20.3691 19.6465C20.4142 19.6594 20.4541 19.6863 20.4824 19.7236C20.5108 19.7612 20.5263 19.8074 20.5264 19.8545C20.5264 19.9017 20.5108 19.9477 20.4824 19.9854C20.454 20.0229 20.4144 20.0505 20.3691 20.0635L19.1855 20.4014C18.6529 20.5516 18.1677 20.8362 17.7764 21.2275C17.3851 21.6189 17.1004 22.1041 16.9502 22.6367L16.6123 23.8193C16.5994 23.8648 16.5718 23.9051 16.5342 23.9336C16.4967 23.9618 16.4512 23.9774 16.4043 23.9775C16.3572 23.9775 16.311 23.9619 16.2734 23.9336C16.2358 23.9051 16.2082 23.8648 16.1953 23.8193L15.8574 22.6367C15.7073 22.1041 15.4226 21.6189 15.0312 21.2275C14.6399 20.8362 14.1547 20.5516 13.6221 20.4014L12.4395 20.0635C12.394 20.0506 12.3537 20.023 12.3252 19.9854C12.2968 19.9477 12.2812 19.9017 12.2812 19.8545C12.2813 19.8074 12.2968 19.7612 12.3252 19.7236C12.3536 19.6861 12.3941 19.6593 12.4395 19.6465L13.6221 19.3076C14.1546 19.1574 14.64 18.8736 15.0312 18.4824C15.4225 18.0911 15.7072 1.85582 15.8574 1.32324L16.1953 0.139648C16.2123 0.0983879 16.2412 0.0629391 16.2783 0.0380859C16.3155 0.0132357 16.3596 0 16.4043 0Z"
        fill="currentColor"
      />
    </g>
    <g className="spark-star spark-2" transform-origin="8.53 11.99">
      <path
        d="M8.53516 4.875C8.61253 4.875 8.68866 4.89833 8.75293 4.94141C8.81701 4.98447 8.86714 5.04576 8.89648 5.11719L9.48047 7.16211C9.74017 8.08328 10.2324 8.92285 10.9092 9.59961C11.5858 10.2762 12.4248 10.7676 13.3457 11.0273L15.3916 11.6123C15.4701 11.6346 15.5396 11.6819 15.5889 11.7471C15.638 11.8122 15.6641 11.892 15.6641 11.9736C15.664 12.055 15.6379 12.1342 15.5889 12.1992C15.5396 12.2644 15.4701 12.3117 15.3916 12.334L13.3457 12.9189C12.4248 13.1787 11.5858 13.6701 10.9092 14.3467C10.2324 15.0234 9.74017 15.863 9.48047 16.7842L8.89648 18.8301C8.87417 18.9084 8.82666 18.9772 8.76172 19.0264C8.69658 19.0756 8.6168 19.1025 8.53516 19.1025C8.45366 19.1025 8.37462 19.0755 8.30957 19.0264C8.24458 18.9773 8.19716 18.9084 8.1748 18.8301L7.58984 16.7842C7.33014 15.863 6.83789 15.0234 6.16113 14.3467C5.48446 13.6701 4.64557 13.1786 3.72461 12.9189L1.67871 12.334C1.6003 12.3117 1.53158 12.2643 1.48242 12.1992C1.43328 12.1342 1.40633 12.0551 1.40625 11.9736C1.40625 11.892 1.4332 11.8122 1.48242 11.7471C1.53158 11.6821 1.60034 11.6346 1.67871 11.6123L3.72461 11.0273C4.6456 10.7677 5.48446 10.2762 6.16113 8.92285L7.58984 5.11719L8.1748 5.11719C8.2042 5.04562 8.25409 4.98449 8.31836 4.94141C8.38257 4.89838 8.45787 4.87503 8.53516 4.875Z"
        fill="currentColor"
      />
    </g>
    <g className="spark-star spark-3" transform-origin="16.4 4.11">
      <path
        d="M16.4043 0C16.4488 9.07153e-05 16.4923 0.0133377 16.5293 0.0380859C16.5664 0.0629351 16.5953 0.0983965 16.6123 0.139648L16.9502 1.32324C17.1004 1.85582 17.3851 2.34114 17.7764 2.73242C18.1676 3.12365 18.653 3.40742 19.1855 3.55762L20.3691 3.89648C20.4142 3.90941 20.4541 3.93625 20.4824 3.97363C20.5108 4.01123 20.5263 4.05738 20.5264 4.10449C20.5264 4.15167 20.5108 4.1977 20.4824 4.23535C20.454 4.27291 20.4144 4.30054 20.3691 4.31348L19.1855 4.65137C18.6529 4.80156 18.1677 5.08623 17.7764 5.47754C17.3851 5.86887 17.1004 6.35408 16.9502 6.88672L16.6123 8.06934C16.5994 8.11476 16.5718 8.15513 16.5342 8.18359C16.4967 8.2118 16.4512 8.22744 16.4043 8.22754C16.3572 8.22754 16.311 8.21191 16.2734 8.18359C16.2358 8.15513 16.2082 8.11476 16.2082 8.06934L15.8574 6.88672C15.7073 6.35407 15.4226 5.86888 15.0312 5.47754C14.6399 5.08622 14.1547 4.80156 13.6221 4.65137L12.4395 4.31348C12.394 4.30058 12.3537 4.27302 12.3252 4.23535C12.2968 4.1977 12.2812 4.15166 12.2812 4.10449C12.2813 4.05738 12.2968 4.01123 12.3252 3.97363C12.3536 3.93609 12.3941 3.90935 12.4395 3.89648L13.6221 3.55762C14.1546 3.40743 14.64 3.12365 15.0312 2.73242C15.4225 2.34114 15.7072 1.85582 15.8574 1.32324L16.1953 0.139648C16.2123 0.0983879 16.2412 0.0629391 16.2783 0.0380859C16.3155 0.0132357 16.3596 0 16.4043 0Z"
        fill="currentColor"
      />
    </g>
  </svg>
)

function NavItem({ item, currentRoute, level = 0 }: NavItemProps) {
  const { t } = useTransClient('route')
  const lng = useGetClientLng()

  // Clean exact route matching
  const normalize = (p?: string) => {
    if (!p) return ''
    const clean = p.replace(/^\/[a-z]{2}(\/|$)/, '/').replace(/\/$/, '')
    return clean === '' ? '/' : clean
  }

  const cleanRoute = normalize(currentRoute)
  const cleanPath = normalize(item.path)
  const isActive = (cleanRoute !== '' && cleanPath !== '' && cleanRoute === cleanPath)
    || (cleanPath === '/' && (cleanRoute === '/' || cleanRoute.startsWith('/chat') || cleanRoute.startsWith('/ai-social')))

  const fullPath = item.path
    ? item.path.startsWith('/')
      ? `/${lng}${item.path}`
      : `/${lng}/${item.path}`
    : undefined

  const shortLabelKey = `sidebarLabel.${item.translationKey}`
  const shortLabel = t(shortLabelKey)
  const fullLabel = t(item.translationKey)
  const label = shortLabel !== shortLabelKey ? shortLabel : (fullLabel !== item.translationKey ? fullLabel : ((item as any).name || item.translationKey))

  const contentNode = (
    <div
      className={cn(
        'group relative overflow-hidden flex w-full flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 sm:py-2.5 text-center transition-all duration-300 select-none cursor-pointer',
        level > 0 && 'gap-0.5 px-1 py-1.5',
      )}
    >
      {/* Hiệu ứng Glass quang học khi active và hover */}
      <div
        className={cn(
          'absolute inset-0 transition-opacity duration-300 pointer-events-none rounded-2xl overflow-hidden',
          isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-75',
        )}
      >
        <Glass
          borderRadius={16}
          borderGlow={isActive}
          borderGlowSize={110}
          className="w-full h-full"
          glassClassName={cn(
            'w-full h-full !shadow-none nav-section-glass',
            isActive ? 'nav-section-glass-active' : 'nav-section-glass-hover',
          )}
        />
      </div>

      {/* Translucent Glass Circle with Route Icon */}
      <span
        aria-hidden="true"
        className={cn(
          'relative z-10 flex items-center justify-center [&>svg]:w-4 [&>svg]:h-4 sm:[&>svg]:w-[18px] sm:[&>svg]:h-[18px] transition-colors duration-200',
          isActive
            ? 'text-zinc-950 dark:text-white'
            : 'text-zinc-600 group-hover:text-zinc-950 dark:text-zinc-400 dark:group-hover:text-white',
        )}
      >
        {item.icon || <GetLayersSparkles />}
      </span>

      {/* Button Label */}
      <span
        className={cn(
          'relative z-10 w-full overflow-hidden text-ellipsis whitespace-nowrap text-center text-[10px] sm:text-[10.5px] leading-tight transition-colors duration-200 px-0.5',
          isActive
            ? 'text-zinc-950 font-bold dark:text-white dark:font-semibold'
            : 'text-zinc-600 font-medium group-hover:text-zinc-950 dark:text-zinc-400 dark:group-hover:text-white',
        )}
      >
        {label}
      </span>
    </div>
  )

  const content = fullPath ? (
    <Link href={fullPath} className="block w-full p-[1px]" data-testid={`sidebar-nav-item-${item.translationKey}`}>
      {contentNode}
    </Link>
  ) : (
    <div className="w-full p-[1px]" data-testid={`sidebar-nav-item-${item.translationKey}`}>{contentNode}</div>
  )

  if (!item.children?.length) {
    return content
  }

  return (
    <div className="space-y-1">
      {content}
      <div className="ml-4 mt-1 space-y-1 border-l border-zinc-200 dark:border-white/10 pl-3">
        {item.children.map(child => (
          <NavItem
            key={child.path || child.translationKey}
            item={child}
            currentRoute={currentRoute}
            level={level + 1}
          />
        ))}
      </div>
    </div>
  )
}

export function NavSection({ items, currentRoute }: NavSectionProps) {
  const removedKeys = ['tasksHistory', 'header.agentAssets']
  const navItems = items.filter(item => !removedKeys.includes(item.translationKey))

  return (
    <nav className="flex flex-col gap-1.5 p-0.5" data-testid="sidebar-nav">
      {navItems.map(item => (
        <NavItem
          key={item.path || item.translationKey}
          item={item}
          currentRoute={currentRoute}
        />
      ))}
    </nav>
  )
}
