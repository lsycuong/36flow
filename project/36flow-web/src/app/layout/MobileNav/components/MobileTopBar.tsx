import type { MobileTopBarProps } from '../types'
/**
 * MobileTopBar - Thanh điều hướng trên mobile
 * Bên trái: icon menu (onOpen)
 * Bên phải: nút New Chat (khi ở /chat/[taskId]) và nút Đăng nhập (khi chưa đăng nhập)
 */
import { usePathname, useRouter } from 'next/navigation'
import { Rocket, SquarePen } from 'lucide-react'
import { useTransClient } from '@/app/i18n/client'
import { useNavigationLogic } from '@/app/layout/shared'
import { useGetClientLng } from '@/hooks/useSystem'
import { useAgentStore } from '@/store/agent'
import { useUserStore } from '@/store/user'
import { navigateToLogin } from '@/utils/auth'
import { cn } from '@/utils/className'

/** Biểu tượng Menu 2 gạch tối giản phong cách Quiet Luxury */
function MinimalMenuIcon({ className }: { className?: string }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('transition-all duration-300', className)}
    >
      <line x1="1" y1="7.5" x2="24" y2="7.5" />
      <line x1="2" y1="16.5" x2="16" y2="16.5" />
    </svg>
  )
}

export function MobileTopBar({ onOpen }: MobileTopBarProps) {
  const { t } = useTransClient('common')
  const { currRouter, route } = useNavigationLogic()
  const pathname = usePathname()
  const router = useRouter()
  const lng = useGetClientLng()

  const isHome = currRouter === '/' || currRouter?.includes('ai-social')
  const token = useUserStore(state => state.token)
  const userInfo = useUserStore(state => state.userInfo)
  const remainingFreePosts = useUserStore(state => state.remainingFreePosts ?? (state.userInfo as any)?.remainingFreePosts ?? 300)
  const monthlyQuota = useUserStore(state => state.monthlyQuota ?? (state.userInfo as any)?.monthlyQuota ?? 300)
  const isLoggedIn = Boolean(token && userInfo)

  // Kiểm tra nếu đang ở trang /chat/[taskId] (và không phải trang /chat/new hoặc /chat)
  const cleanPath = pathname?.replace(/^\/[a-z]{2}(\/|$)/, '/') || ''
  const isChatWithId = Boolean(
    (cleanPath.startsWith('/chat/') && cleanPath !== '/chat/new' && cleanPath !== '/chat/')
    || (route?.[0] === 'chat' && route[1] && route[1] !== 'new')
  )

  const handleNewChat = () => {
    useAgentStore.getState().reset()
    router.push(`/${lng}/chat/new`)
  }

  return (
    <div
      className={cn(
        'lg:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between h-14 px-4 transition-colors',
        isHome
          ? 'bg-transparent border-transparent'
          : 'bg-background/95 backdrop-blur-md border-b border-border',
      )}
      data-testid="mobile-topbar"
    >
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          'group flex items-center justify-center p-2 -ml-2 rounded-lg text-foreground hover:bg-muted/80 transition-colors cursor-pointer',
          isHome && 'hover:bg-white/10 dark:hover:bg-white/10',
        )}
        aria-label="Mở menu"
        data-testid="mobile-topbar-menu-btn"
      >
        <MinimalMenuIcon className="w-6 h-6 text-foreground" />
      </button>

      <div className="flex items-center gap-2">
        {/* Nút Đoạn chat mới: chỉ hiển thị khi đang ở trang /chat/[taskId] */}
        {isChatWithId && (
          <button
            type="button"
            onClick={handleNewChat}
            className="flex items-center justify-center p-2 rounded-lg text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
            aria-label={t('newChat') || 'Đoạn chat mới'}
            title={t('newChat') || 'Đoạn chat mới'}
          >
            <SquarePen className="w-5 h-5 text-foreground" />
          </button>
        )}

        {/* Lượt đăng bài tháng này trên Mobile TopBar */}
        {isLoggedIn && (
          <button
            type="button"
            onClick={() => router.push(`/${lng}/pricing`)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 text-xs font-medium cursor-pointer shadow-xs"
            title={t('common:monthlyPostLimit', { defaultValue: 'Đăng bài tháng này' })}
          >
            <Rocket className="w-3.5 h-3.5 text-emerald-500" />
            <span className="font-mono font-bold">{remainingFreePosts}</span>
            <span className="text-[10px] text-muted-foreground">/{monthlyQuota}</span>
          </button>
        )}

        {!isLoggedIn && (
          <button
            type="button"
            onClick={() => navigateToLogin()}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-zinc-900 dark:bg-zinc-100 text-zinc-100 dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-all cursor-pointer shadow-sm"
          >
            {t('login') || 'Đăng nhập'}
          </button>
        )}
      </div>
    </div>
  )
}

