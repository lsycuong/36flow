/**
 * MobileNav - 移动端顶部栏 + 底部导航 + 抽屉式侧边栏
 * 布局：顶部 Logo/头像常驻，底部 BottomBar 导航，抽屉承载完整导航和常用功能
 */
'use client'

import type { TaskListItem } from '@/api/ai/ai.types'
import { History, MessageSquare } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useShallow } from 'zustand/react/shallow'
import { agentApi } from '@/api/ai/ai.api'
import { useTransClient } from '@/app/i18n/client'
import { useNavigationLogic, BrandWordmark } from '@/app/layout/shared'
import logo from '@/assets/images/logo.png'
import { useChannelManagerStore } from '@/components/ChannelManager'
import { useSettingsModalStore } from '@/store/settingsModal'
import { useUserStore } from '@/store/user'
import { cn } from '@/utils/className'
import { MobileNavList, MobileTopBar } from './components'
import { MobileUserSection } from './components/MobileUserSection'

/** Biểu tượng Thu gọn Sidebar hiện đại phong cách Quiet Luxury / Linear */
function SidebarCollapseIcon({ className }: { className?: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('transition-all duration-200', className)}
    >
      <rect width="18" height="18" x="3" y="3" rx="4" />
      <line x1="9" y1="3" x2="9" y2="21" />
    </svg>
  )
}

function MobileNav() {
  const [isOpen, setIsOpen] = useState(false)
  const { currRouter, isAuthPage } = useNavigationLogic()
  const { openSettings } = useSettingsModalStore()
  const { t } = useTransClient('common')
  const router = useRouter()
  const params = useParams()
  const lng = (params.lng as string) || 'vi'

  const token = useUserStore(state => state.token)
  const [chatTasks, setChatTasks] = useState<TaskListItem[]>([])

  useEffect(() => {
    if (isOpen && token) {
      agentApi.getTaskList({ page: 1, pageSize: 20 })
        .then((res) => {
          if (res && res.data && Array.isArray(res.data.list)) {
            setChatTasks(res.data.list)
          }
        })
        .catch(() => { })
    }
  }, [isOpen, token])

  // 频道管理器
  const { openModal } = useChannelManagerStore(
    useShallow(state => ({
      openModal: state.openModal,
    })),
  )

  // auth 页面不显示
  if (isAuthPage) {
    return null
  }

  const handleClose = () => setIsOpen(false)

  return (
    <>
      {/* 移动端顶部栏 */}
      <MobileTopBar onOpen={() => setIsOpen(true)} />

      {/* Mobile Drawer with Cinematic Backdrop & Spring Slide */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* 抽屉遮罩 - Cinematic Backdrop with smooth fade & subtle blur */}
            <motion.div
              key="mobile-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="lg:hidden fixed inset-0 z-50 bg-black/45 dark:bg-black/65 backdrop-blur-[2.5px]"
              data-testid="mobile-drawer-overlay"
              onClick={handleClose}
            />

            {/* 抽屉导航 - Trượt từ bên trái ra mượt mà điện ảnh (Cinematic Spring Slide + Swipe-to-Dismiss) */}
            <motion.div
              key="mobile-drawer-panel"
              data-testid="mobile-drawer"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{
                type: 'spring',
                damping: 32,
                stiffness: 300,
                mass: 0.85,
              }}
              drag="x"
              dragConstraints={{ left: -320, right: 0 }}
              dragElastic={0.06}
              onDragEnd={(_, info) => {
                if (info.offset.x < -60 || info.velocity.x < -300) {
                  handleClose()
                }
              }}
              className="lg:hidden fixed top-0 left-0 z-500 w-80 max-w-[85vw] h-full bg-background shadow-2xl flex flex-col border-r border-border touch-pan-y"
            >
              {/* Header Logo + Brand Name inside left drawer (Grok style) */}
              <div className="shrink-0 p-3.5 border-b border-border flex items-center justify-between">
                <Link href="/" onClick={handleClose} className="flex items-center gap-2.5">
                  <Image src={logo} alt="36Flow" width={28} height={28} className="rounded" />
                  <BrandWordmark size="sidebar" />
                </Link>
                <button
                  type="button"
                  onClick={handleClose}
                  className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800/80 transition-colors cursor-pointer"
                  aria-label="Đóng sidebar"
                >
                  <SidebarCollapseIcon className="w-5 h-5 text-current" />
                </button>
              </div>

              {/* 可滚动区域：Nav Items & Chat History */}
              <div className="flex-1 overflow-y-auto">
                <MobileNavList
                  currentRoute={currRouter}
                  onClose={handleClose}
                  onOpenMyChannels={openModal}
                />

                {/* Danh sách các cuộc trò chuyện gần đây (Chat History) */}
                {token && chatTasks.length > 0 && (
                  <div className="px-4 py-3 border-t border-border flex flex-col gap-1.5">
                    <div className="flex items-center justify-between px-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      <div className="flex items-center gap-1.5">
                        <History className="w-3.5 h-3.5 text-brand-cyan" />
                        <span>Tác vụ gần đây</span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1 mt-1">
                      {chatTasks.slice(0, 10).map(t => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            handleClose()
                            router.push(`/${lng}/chat/${t.id}`)
                          }}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all text-left w-full truncate cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span className="truncate">{t.title || 'Đoạn chat mới'}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="shrink-0 p-1">
                <MobileUserSection onClose={handleClose} onOpenSettings={openSettings} />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

export default MobileNav
