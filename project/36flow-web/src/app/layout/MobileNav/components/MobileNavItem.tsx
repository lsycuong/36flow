import type { MobileNavItemProps } from '../types'
/**
 * MobileNavItem - 移动端单个导航项
 */
import { FileText } from 'lucide-react'
import Link from 'next/link'
import { useTransClient } from '@/app/i18n/client'
import { useGetClientLng } from '@/hooks/useSystem'
import { cn } from '@/utils/className'

export function MobileNavItem({
  path,
  href,
  translationKey,
  icon,
  isActive,
  onClose,
  className,
}: MobileNavItemProps) {
  const { t } = useTransClient('route')
  const lng = useGetClientLng()
  const fullPath = href ?? (path.startsWith('/') ? `/${lng}${path}` : `/${lng}/${path}`)

  return (
    <Link
      href={fullPath}
      onClick={onClose}
      data-testid={`mobile-nav-item-${translationKey}`}
      className={cn(
        'flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-all select-none',
        isActive
          ? 'bg-zinc-900 text-white font-semibold shadow-xs dark:bg-white dark:text-zinc-950'
          : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800/60',
        className,
      )}
    >
      <span className={cn('flex items-center justify-center', isActive ? 'text-white dark:text-zinc-950' : 'text-zinc-500 dark:text-zinc-400')}>
        {icon || <FileText size={20} />}
      </span>
      <span>{t(translationKey)}</span>
    </Link>
  )
}
