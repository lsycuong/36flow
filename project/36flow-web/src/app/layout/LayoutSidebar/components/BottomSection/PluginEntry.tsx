/**
 * PluginEntry - 插件入口组件 (GetLayers High Transparency Translucent Glass)
 * Styled 100% identically to NavSection.tsx (rounded-[17px])
 */

'use client'

import { Puzzle } from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { useTransClient } from '@/app/i18n/client'
import { PluginModal, PluginUpdatePopover } from '@/components/Plugin'
import { usePluginStore } from '@/store/plugin'
import { PluginStatus } from '@/store/plugin/types/baseTypes'
import { cn } from '@/utils/className'

export function PluginEntry() {
  const { t } = useTransClient('common')

  const { hostAccessGranted, pluginNeedsUpdate, pluginStatus, pluginVersion, pluginModalVisible, openPluginModal, closePluginModal } = usePluginStore(
    useShallow(state => ({
      hostAccessGranted: state.hostAccessGranted,
      pluginNeedsUpdate: state.pluginNeedsUpdate,
      pluginStatus: state.status,
      pluginVersion: state.pluginVersion,
      pluginModalVisible: state.pluginModalVisible,
      openPluginModal: state.openPluginModal,
      closePluginModal: state.closePluginModal,
    })),
  )

  const getStatusInfo = () => {
    if (pluginStatus === PluginStatus.READY && pluginNeedsUpdate) {
      return {
        iconColor: 'text-amber-400',
        dotColor: 'bg-amber-400',
        statusText: t('pluginStatus.updateAvailable'),
        statusColor: 'text-amber-400',
      }
    }

    switch (pluginStatus) {
      case PluginStatus.READY:
        return {
          iconColor: 'text-emerald-400',
          dotColor: 'bg-emerald-400',
          statusText: t('pluginStatus.ready'),
          statusColor: 'text-emerald-400',
        }
      case PluginStatus.INSTALLED_NO_PERMISSION:
        return {
          iconColor: 'text-amber-400',
          dotColor: 'bg-amber-400',
          statusText: hostAccessGranted === false
            ? t('pluginStatus.siteAccessRequired')
            : t('pluginStatus.noPermission'),
          statusColor: 'text-amber-400',
        }
      case PluginStatus.CHECKING:
        return {
          iconColor: 'text-sky-400',
          dotColor: 'bg-sky-400 animate-pulse',
          statusText: t('pluginStatus.checking'),
          statusColor: 'text-sky-400',
        }
      case PluginStatus.NOT_INSTALLED:
      case PluginStatus.UNKNOWN:
      default:
        return {
          iconColor: 'text-zinc-500',
          dotColor: 'bg-zinc-500',
          statusText: t('pluginStatus.notInstalled'),
          statusColor: 'text-zinc-500',
        }
    }
  }

  const { iconColor, dotColor, statusText, statusColor } = getStatusInfo()
  const statusNode = (() => {
    if (pluginNeedsUpdate && pluginVersion) {
      return (
        <PluginUpdatePopover currentVersion={pluginVersion} side="right" align="end">
          <span
            className={cn('text-xs font-medium', statusColor)}
            data-testid="sidebar-plugin-status"
          >
            {statusText}
          </span>
        </PluginUpdatePopover>
      )
    }

    return (
      <span className={cn('text-xs font-medium', statusColor)} data-testid="sidebar-plugin-status">
        {statusText}
      </span>
    )
  })()

  return (
    <>
      <button
        type="button"
        onClick={openPluginModal}
        data-testid="sidebar-plugin"
        className="group relative flex w-full cursor-pointer items-center justify-between rounded-[17px] ring-1 ring-inset ring-transparent bg-transparent px-3 py-2.5 text-zinc-600 dark:text-zinc-400 transition-all hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-white/5 hover:ring-zinc-200 dark:hover:ring-white/20 select-none"
      >
        <div className="relative z-10 flex items-center gap-2">
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-200/80 ring-1 ring-inset ring-zinc-300/80 dark:bg-white/10 dark:ring-white/15">
            <Puzzle size={16} className={iconColor} />
            <span
              className={cn(
                'absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-background',
                dotColor,
              )}
            />
          </div>
          <span className="text-xs font-medium">{t('plugin')}</span>
        </div>
        <span className="relative z-10">{statusNode}</span>
      </button>

      <PluginModal visible={pluginModalVisible} onClose={closePluginModal} />
    </>
  )
}
