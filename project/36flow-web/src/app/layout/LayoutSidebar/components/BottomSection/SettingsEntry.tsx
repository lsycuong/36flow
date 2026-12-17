/**
 * SettingsEntry - 设置入口组件 (GetLayers High Transparency Translucent Glass)
 */

'use client'

import { Settings } from 'lucide-react'
import { useTransClient } from '@/app/i18n/client'

interface SettingsEntryProps {
  onClick: () => void
  hasUnreadOpsTicket?: boolean
}

export function SettingsEntry({ onClick, hasUnreadOpsTicket }: SettingsEntryProps) {
  const { t } = useTransClient('common')

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex w-full cursor-pointer items-center gap-2.5 rounded-2xl ring-1 ring-inset ring-transparent bg-transparent px-3 py-2.5 text-zinc-600 dark:text-zinc-400 transition-all hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-white/10 hover:ring-zinc-200 dark:hover:ring-white/20 select-none"
    >
      <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-200/80 ring-1 ring-inset ring-zinc-300/80 text-zinc-700 group-hover:bg-zinc-200 group-hover:ring-zinc-300 group-hover:text-zinc-950 dark:bg-white/10 dark:ring-white/15 dark:text-zinc-300 dark:group-hover:bg-white/15 dark:group-hover:ring-white/20 dark:group-hover:text-white">
        <Settings size={16} />
        {hasUnreadOpsTicket && (
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-red-500" data-testid="sidebar-settings-ticket-unread-dot" />
        )}
      </span>
      <span className="relative z-10 text-xs font-medium">{t('settings')}</span>
    </button>
  )
}
