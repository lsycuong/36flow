import type { MobileUserSectionProps } from '../types'
/**
 * MobileUserSection - 移动端用户头像/登录区域
 */
import { Database, Rocket, Settings } from 'lucide-react'
import { useTransClient } from '@/app/i18n/client'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { useUserStore } from '@/store/user'
import { navigateToLogin } from '@/utils/auth'
import { getOssUrl } from '@/utils/oss'

export function MobileUserSection({
  onClose,
  onOpenSettings,
}: MobileUserSectionProps) {
  const { t } = useTransClient('common')
  const token = useUserStore(state => state.token)
  const userInfo = useUserStore(state => state.userInfo)
  const creditsBalance = useUserStore(state => state.creditsBalance)
  const remainingFreePosts = useUserStore(state => state.remainingFreePosts ?? (state.userInfo as any)?.remainingFreePosts ?? 300)
  const monthlyQuota = useUserStore(state => state.monthlyQuota ?? (state.userInfo as any)?.monthlyQuota ?? 300)

  const handleLogin = () => {
    onClose()
    navigateToLogin()
  }

  if (token && userInfo) {
    const handleClick = () => {
      onClose()
      onOpenSettings()
    }

    return (
      <div className="flex items-center justify-between p-1 gap-1">
        <button
          type="button"
          onClick={handleClick}
          data-testid="mobile-user-btn"
          className="flex min-w-0 flex-1 items-center gap-3 px-2 py-1.5 rounded-lg text-muted-foreground hover:bg-muted/60 transition-colors cursor-pointer text-left"
        >
          <Avatar className="h-10 w-10 shrink-0 border border-border">
            <AvatarImage src={getOssUrl(userInfo.avatar) || ''} alt={userInfo.name || t('unknownUser')} />
            <AvatarFallback className="bg-muted-foreground font-semibold text-background text-sm">
              {userInfo.name?.charAt(0)?.toUpperCase() || 'U'}
            </AvatarFallback>
          </Avatar>

          <div className="flex min-w-0 flex-1 flex-col items-start">
            <span className="truncate text-sm font-medium text-foreground w-full" data-testid="mobile-user-name">
              {userInfo.name || t('unknownUser')}
            </span>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <span className="truncate text-xs text-amber-500 dark:text-amber-400 font-semibold flex items-center gap-1">
                <Database size={11} />
                {(creditsBalance || 0).toLocaleString('vi-VN')} Credits
              </span>
              <span className="truncate text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Rocket size={11} />
                {remainingFreePosts}/{monthlyQuota}
              </span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={handleClick}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
          title={t('settings') || 'Cài đặt'}
          aria-label={t('settings') || 'Cài đặt'}
        >
          <Settings className="w-5 h-5 text-muted-foreground hover:text-foreground" />
        </button>
      </div>
    )
  }

  return (
    <Button
      onClick={handleLogin}
      className="w-full cursor-pointer bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-100 font-medium transition-all shadow-xs"
      data-testid="mobile-login-btn"
    >
      {t('login')}
    </Button>
  )
}
