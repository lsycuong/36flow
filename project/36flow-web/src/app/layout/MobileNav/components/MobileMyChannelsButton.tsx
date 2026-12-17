import type { MobileMyChannelsButtonProps } from '../types'
/**
 * MobileMyChannelsButton - 移动端我的频道按钮
 */
import { Tv } from 'lucide-react'
import { useTransClient } from '@/app/i18n/client'
import { cn } from '@/utils/className'

export function MobileMyChannelsButton({
  onClose,
  onOpenMyChannels,
}: MobileMyChannelsButtonProps) {
  const { t } = useTransClient('account')

  return (
    <button
      onClick={() => {
        onClose()
        onOpenMyChannels()
      }}
      data-testid="mobile-my-channels"
      className={cn(
        'flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-all w-full select-none cursor-pointer',
        'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800/60',
      )}
    >
      <span className="flex items-center justify-center text-zinc-500 dark:text-zinc-400">
        <Tv size={20} />
      </span>
      <span>{t('channelManager.myChannels')}</span>
    </button>
  )
}
