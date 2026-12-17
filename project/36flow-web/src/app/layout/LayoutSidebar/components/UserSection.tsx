/**
 * UserSection - 用户头像/登录按钮区域
 */

'use client'

import type { UserSectionProps } from '../types'
import { useTransClient } from '@/app/i18n/client'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { useUserStore } from '@/store/user'
import { getOssUrl } from '@/utils/oss'

/** 用户头像组件 */
function UserAvatar({ onOpenSettings }: { onOpenSettings: () => void }) {
  const userInfo = useUserStore(state => state.userInfo)
  const { t } = useTransClient('common')

  if (!userInfo) {
    return null
  }

  const handleClick = () => {
    onOpenSettings()
  }

  return (
    <button
      onClick={handleClick}
      className="flex w-full cursor-pointer items-center gap-2 rounded-lg border-none bg-transparent px-2 py-1.5 transition-colors hover:bg-accent"
    >
      <Avatar className="h-8 w-8 shrink-0 border border-border">
        <AvatarImage src={getOssUrl(userInfo.avatar) || ''} alt={userInfo.name || t('unknownUser')} />
        <AvatarFallback className="bg-muted-foreground font-semibold text-background">
          {userInfo.name?.charAt(0)?.toUpperCase() || 'U'}
        </AvatarFallback>
      </Avatar>

      <div className="flex min-w-0 flex-1 flex-col items-start">
        <span className="w-full truncate text-sm font-medium text-foreground text-left">
          {userInfo.name || t('unknownUser')}
        </span>
      </div>
    </button>
  )
}

export function UserSection({ onLogin, onOpenSettings }: UserSectionProps) {
  const token = useUserStore(state => state.token)
  const { t } = useTransClient('common')

  if (token) {
    return <UserAvatar onOpenSettings={onOpenSettings} />
  }

  return (
    <Button
      onClick={onLogin}
      className="mt-1 w-full cursor-pointer bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-100 font-medium transition-all shadow-xs"
    >
      {t('login')}
    </Button>
  )
}
