/**
 * ConfigManagerEntry - 配置管理入口组件
 * Styled 100% identically to NavSection.tsx (rounded-[17px], px-1.5 py-3, gap-1.5)
 */

'use client'

import { SlidersHorizontal } from 'lucide-react'
import { useTransClient } from '@/app/i18n/client'
import { useConfigManagerDialogStore } from '@/store/configManagerDialog'
import { useUserStore } from '@/store/user'
import { cn } from '@/utils/className'

export function ConfigManagerEntry() {
  const { t } = useTransClient('common')
  const openDialog = useConfigManagerDialogStore(state => state.openDialog)
  const userInfo = useUserStore(state => state.userInfo)

  // Chỉ hiển thị nút cấu hình hệ thống đối với tài khoản Admin
  const role = (userInfo as Record<string, unknown>)?.role
  if (role !== 'ADMIN') {
    return null
  }

  return (
    <button
      type="button"
      onClick={() => openDialog('sidebar')}
      data-testid="sidebar-config-manager"
      className={cn(
        'group relative overflow-hidden flex w-full flex-col items-center justify-center gap-1.5 rounded-[20px] border px-1.5 py-3 text-center transition-all duration-300 select-none cursor-pointer backdrop-blur-[5px]',
        'before:content-[\'\'] before:absolute before:top-0 before:left-0 before:right-0 before:h-[1px] before:bg-gradient-to-r before:from-transparent before:via-white/30 before:to-transparent before:transition-opacity before:duration-300',
        'after:content-[\'\'] after:absolute after:top-0 after:left-0 after:w-[1px] after:h-full after:bg-gradient-to-b after:from-white/30 after:via-transparent after:to-white/10 after:transition-opacity after:duration-300',
        'border-transparent bg-transparent text-zinc-600 dark:text-zinc-400 shadow-none before:opacity-0 after:opacity-0 hover:border-white/15 hover:bg-white/10 dark:hover:bg-white/5 hover:text-zinc-950 dark:hover:text-white hover:shadow-[0_4px_20px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,0.15)] hover:before:opacity-100 hover:after:opacity-100',
      )}
    >
      <span aria-hidden="true">
        <SlidersHorizontal size={18} />
      </span>
      <span className="w-full overflow-hidden text-ellipsis whitespace-nowrap text-center text-[11px] font-medium leading-tight text-zinc-600 group-hover:text-zinc-950 dark:text-zinc-400 dark:group-hover:text-white transition-colors duration-200">
        {t('configManagement')}
      </span>
    </button>
  )
}
