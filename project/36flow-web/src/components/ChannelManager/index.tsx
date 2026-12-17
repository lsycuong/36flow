/**
 * ChannelManager - 频道管理弹窗组件
 *
 * 功能描述：
 * - 三页面视图：主页、连接频道列表、授权loading页
 * - 左侧频道类型侧边栏 + 右侧空间和账号管理
 * - 支持外部调用 openModal、openAndAuth 等方法
 * - 全局单例，挂载在根布局
 */

'use client'

import { VisuallyHidden } from '@radix-ui/react-visually-hidden'
import { useShallow } from 'zustand/react/shallow'
import { useTransClient } from '@/app/i18n/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useChannelManagerStore } from './channelManagerStore'
import { AuthLoadingPage } from './components/AuthLoadingPage'
import { ConnectChannelList } from './components/ConnectChannelList'
import { MainPage } from './components/MainPage'

export function ChannelManager() {
  const { t } = useTransClient('account')

  const { open, currentView, closeModal } = useChannelManagerStore(
    useShallow(state => ({
      open: state.open,
      currentView: state.currentView,
      closeModal: state.closeModal,
    })),
  )

  // 根据当前视图获取标题
  const getTitle = () => {
    switch (currentView) {
      case 'connect-list':
        return t('channelManager.connectNewChannel')
      case 'auth-loading':
        return t('channelManager.authInProgress')
      default:
        return t('channelManager.title')
    }
  }

  // 渲染当前视图
  const renderView = () => {
    switch (currentView) {
      case 'connect-list':
        return <ConnectChannelList />
      case 'auth-loading':
        return <AuthLoadingPage />
      default:
        return <MainPage />
    }
  }

  return (
    <Dialog open={open} onOpenChange={closeModal}>
      <DialogContent data-testid="channel-manager-dialog" className="flex h-[100dvh] max-h-[100dvh] w-full max-w-full flex-col overflow-hidden border-border/80 bg-background/95 text-foreground dark:border-white/10 dark:bg-[#060507]/95 dark:text-white p-0 shadow-2xl backdrop-blur-2xl md:h-[744px] md:max-h-[calc(100dvh-32px)] md:max-w-[1160px] md:rounded-[32px] z-[99999]">
        {/* Header - Chỉ hiển thị khi ở trang chủ hoặc danh sách kết nối */}
        {currentView !== 'auth-loading' ? (
          <DialogHeader className="justify-center space-y-0 border-b border-border/70 bg-zinc-50/70 dark:border-white/10 dark:bg-white/[0.02] px-6 py-4 md:min-h-[68px] md:px-7">
            <DialogTitle className="text-xl font-display font-light tracking-tight text-foreground dark:text-white flex items-center gap-2">
              <span className="bg-gradient-to-r from-zinc-900 via-zinc-700 to-zinc-500 dark:from-white dark:via-zinc-200 dark:to-zinc-400 bg-clip-text text-transparent font-normal">
                {getTitle()}
              </span>
            </DialogTitle>
          </DialogHeader>
        ) : (
          <VisuallyHidden>
            <DialogTitle>{getTitle()}</DialogTitle>
          </VisuallyHidden>
        )}

        {/* 内容区域 */}
        <div className="min-h-0 flex-1">{renderView()}</div>
      </DialogContent>
    </Dialog>
  )
}

// 导出store hook
export { useChannelManagerStore } from './channelManagerStore'

// 导出类型
export * from './types'

// 默认导出
export default ChannelManager
