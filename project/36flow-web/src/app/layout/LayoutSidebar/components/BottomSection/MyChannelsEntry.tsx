/**
 * MyChannelsEntry - 我的频道入口组件
 * Styled 100% identically to NavSection.tsx (rounded-[17px], px-1.5 py-3, gap-1.5)
 */

'use client'

import { Tv } from 'lucide-react'
import { useTransClient } from '@/app/i18n/client'
import { useChannelManagerStore } from '@/components/ChannelManager'

import { cn } from '@/utils/className'

export function MyChannelsEntry() {
  const { t } = useTransClient('account')
  const openModal = useChannelManagerStore(state => state.openModal)

  const handleClick = () => {
    openModal()
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      data-testid="sidebar-my-channels"
      className={cn(
        'group relative overflow-hidden flex w-full flex-col items-center justify-center gap-1 rounded-2xl border px-1 py-2.5  text-center transition-all duration-300 select-none cursor-pointer backdrop-blur-[5px]',
        'before:content-[\'\'] before:absolute before:top-0 before:left-0 before:right-0 before:h-[1px] before:bg-gradient-to-r before:from-transparent before:via-white/30 before:to-transparent before:transition-opacity before:duration-300',
        'after:content-[\'\'] after:absolute after:top-0 after:left-0 after:w-[1px] after:h-full after:bg-gradient-to-b after:from-white/30 after:via-transparent after:to-white/10 after:transition-opacity after:duration-300',
        'border-transparent bg-transparent text-zinc-600 dark:text-zinc-400 shadow-none before:opacity-0 after:opacity-0 hover:border-zinc-300/60 hover:bg-zinc-900/5 hover:text-zinc-950 dark:hover:border-white/15 dark:hover:bg-white/5 dark:hover:text-white hover:shadow-sm hover:before:opacity-100 hover:after:opacity-100',
      )}
    >
      <span aria-hidden="true" className="flex items-center justify-center">
        <Tv className="w-4 h-4 2xl:w-[18px] 2xl:h-[18px]" />
      </span>
      <span className="w-full overflow-hidden text-ellipsis whitespace-nowrap text-center text-[10px] 2xl:text-[11px] font-medium leading-tight text-zinc-600 group-hover:text-zinc-950 dark:text-zinc-400 dark:group-hover:text-white transition-colors duration-200 px-0.5">
        {t('channelManager.myChannels')}
      </span>
    </button>
  )
}
