'use client'

import { agentApi } from '@/api/ai/ai.api'
import type { TaskListItem } from '@/api/ai/ai.types'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useTransClient } from '@/app/i18n/client'
import { useAgentStore } from '@/store/agent'
import {
  Loader2,
  MoreVertical,
  PanelRightOpen,
  Pencil,
  RotateCw,
  Search,
  SquarePen,
  Trash2,
  X,
} from 'lucide-react'
import EditTitleModal from '@/components/common/EditTitleModal'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/utils/className'
import { toast } from '@/utils/ui/toast'

interface RightChatHistorySidebarProps {
  currentTaskId: string
}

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

export function RightChatHistorySidebar({ currentTaskId }: RightChatHistorySidebarProps) {
  const router = useRouter()
  const params = useParams()
  const lng = (params.lng as string) || 'vi'
  const { t } = useTransClient('chat')
  const { t: tCommon } = useTransClient('common')

  const isGenerating = useAgentStore(state => {
    const currentId = state.currentTaskId
    return currentId ? Boolean(state.taskMessages[currentId]?.isGenerating) : false
  })
  const taskMessages = useAgentStore(state => state.taskMessages)

  const [collapsed, setCollapsed] = useState(false)
  const [sidebarWidth, setSidebarWidth] = useState(280)
  const [isResizing, setIsResizing] = useState(false)
  const [tasks, setTasks] = useState<TaskListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null)

  const prevIsGeneratingRef = useRef(isGenerating)
  useEffect(() => {
    if (prevIsGeneratingRef.current && !isGenerating) {
      fetchTasks()
    }
    prevIsGeneratingRef.current = isGenerating
  }, [isGenerating])

  // Edit title modal state
  const [editingTask, setEditingTask] = useState<TaskListItem | null>(null)

  const menuRef = useRef<HTMLDivElement>(null)

  const fetchTasks = async () => {
    try {
      setLoading(true)
      const res = await agentApi.getTaskList({ page: 1, pageSize: 50 })
      if (res && res.data && Array.isArray(res.data.list)) {
        setTasks(res.data.list)
      }
    } catch {
      // Ignore network errors on initial mount
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTasks()
  }, [currentTaskId])

  // Listen to realtime chat:title_updated event
  useEffect(() => {
    const handleTitleUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<{ taskId: string; title: string }>
      if (customEvent.detail) {
        setTasks(prev =>
          prev.map(t => (t.id === customEvent.detail.taskId ? { ...t, title: customEvent.detail.title } : t)),
        )
      }
    }
    window.addEventListener('chat:title_updated', handleTitleUpdated)
    return () => window.removeEventListener('chat:title_updated', handleTitleUpdated)
  }, [])

  // Close context menu on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setActiveMenuId(null)
      }
    }
    if (activeMenuId) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [activeMenuId])

  // Drag to resize sidebar width
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    setIsResizing(true)
  }

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return
      const newWidth = window.innerWidth - e.clientX
      if (newWidth >= 220 && newWidth <= 480) {
        setSidebarWidth(newWidth)
      }
    }

    const handleMouseUp = () => {
      setIsResizing(false)
    }

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isResizing])

  const filteredTasks = tasks.filter(taskItem => {
    const title = (taskItem.title || t('sidebar.newChatTitle') || 'Đoạn chat mới').toLowerCase()
    return !searchQuery.trim() || title.includes(searchQuery.trim().toLowerCase())
  })

  const handleDeleteTask = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    setActiveMenuId(null)
    try {
      await agentApi.deleteTask(id)
      setTasks(prev => prev.filter(t => t.id !== id))
      toast.success(t('sidebar.deleteSuccess') || 'Đã xóa phiên hội thoại')
      if (id === currentTaskId) {
        useAgentStore.getState().reset()
        router.push(`/${lng}/chat/new`)
      }
    } catch {
      toast.error(t('sidebar.deleteFailed') || 'Lỗi khi xóa phiên hội thoại')
    }
  }

  const handleSaveTitle = async (newTitle: string) => {
    if (!editingTask) return
    try {
      const res = await agentApi.updateTaskTitle(editingTask.id, newTitle)
      if (res && res.code === 0) {
        setTasks(prev => prev.map(t => (t.id === editingTask.id ? { ...t, title: newTitle } : t)))
        toast.success(t('sidebar.updateTitleSuccess') || 'Đã cập nhật tiêu đề')
      }
    } catch {
      toast.error(t('sidebar.updateTitleFailed') || 'Cập nhật tiêu đề thất bại')
    } finally {
      setEditingTask(null)
    }
  }

  return (
    <>
      <motion.aside
        initial={false}
        animate={{
          width: collapsed ? 52 : sidebarWidth,
        }}
        transition={
          isResizing
            ? { duration: 0 }
            : {
                type: 'spring',
                damping: 32,
                stiffness: 280,
                mass: 0.85,
              }
        }
        className="hidden lg:flex flex-col h-full border-l border-border/80 dark:border-white/10 bg-card/95 dark:bg-background/95 shrink-0 z-20 relative overflow-hidden will-change-[width]"
      >
        {/* Collapsed Mini Rail (Hiển thị khi sidebar thu gọn: 52px) */}
        <motion.div
          animate={{
            opacity: collapsed ? 1 : 0,
            pointerEvents: collapsed ? 'auto' : 'none',
          }}
          transition={isResizing ? { duration: 0 } : { duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="absolute top-0 right-0 w-[52px] h-full flex flex-col items-center py-4 px-2 z-10"
        >
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="p-2 rounded-xl text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/10 transition-all cursor-pointer group"
            title={t('sidebar.openSidebar') || 'Mở lịch sử chat'}
          >
            <SidebarCollapseIcon className="w-5 h-5 text-current group-hover:scale-110 transition-transform" />
          </button>
        </motion.div>

        {/* Expanded Full Sidebar Content - Trượt và mờ dần điện ảnh */}
        <motion.div
          style={{ width: `${sidebarWidth}px` }}
          animate={{
            opacity: collapsed ? 0 : 1,
            x: collapsed ? 24 : 0,
            pointerEvents: collapsed ? 'none' : 'auto',
          }}
          transition={
            isResizing
              ? { duration: 0 }
              : { duration: 0.32, ease: [0.16, 1, 0.3, 1] }
          }
          className="h-full flex flex-col shrink-0 relative min-w-[220px]"
        >
          {/* Resizable drag boundary line */}
          <div
            onMouseDown={handleMouseDown}
            className={cn(
              'absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-brand-cyan/60 transition-colors z-30',
              isResizing && 'bg-brand-cyan',
            )}
            title={t('sidebar.resizeSidebar') || 'Kéo để thay đổi độ rộng sidebar'}
          />

        {/* Top Action Items matching Grok / Reference UI */}
        <div className="p-2.5 space-y-1 border-b border-border/60 dark:border-white/10 shrink-0">
          {/* Agent beta row with clickable collapse icon and bottom border */}
          <div className="flex items-center justify-between py-2 border-b border-border/60 dark:border-white/10">
            <span className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs sm:text-sm font-medium text-zinc-700 dark:text-zinc-300">
              <span className="font-semibold text-zinc-900 dark:text-zinc-200">Agent</span>
            </span>

            {/* Clickable Collapse Icon */}
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/10 transition-all cursor-pointer"
              title={t('sidebar.collapseSidebar') || 'Thu gọn sidebar'}
            >
              <SidebarCollapseIcon className="w-5 h-5 text-current" />
            </button>
          </div>

          {/* Start new chat */}
          <button
            type="button"
            onClick={() => {
              useAgentStore.getState().reset()
              router.push(`/${lng}/chat/new`)
            }}
            className="w-full flex items-center gap-3 px-3 py-2 mt-2 rounded-xl text-xs sm:text-sm font-medium text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-white/10 transition-all cursor-pointer text-left"
          >
            <SquarePen className="w-4 h-4 text-brand-cyan shrink-0" />
            <span>{t('sidebar.startNewChat') || 'Bắt đầu trò chuyện mới'}</span>
          </button>
        </div>

        {/* Header Row: Recent chats */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0 border-b border-border/60 dark:border-white/10">
          <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-200 tracking-tight">
            <span>{t('sidebar.recentChats') || 'Trò chuyện gần đây'}</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowSearch(prev => !prev)}
              className={cn(
                'p-1.5 rounded-lg text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/10 transition-all cursor-pointer',
                showSearch && 'text-brand-cyan bg-zinc-100 dark:bg-white/10',
              )}
              title={t('sidebar.searchSession') || 'Tìm kiếm phiên'}
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={fetchTasks}
              className={cn(
                'p-1.5 rounded-lg text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/10 transition-all cursor-pointer',
                loading && 'animate-spin text-brand-cyan',
              )}
              title={t('sidebar.refreshList') || 'Làm mới danh sách'}
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collapsible Search Input */}
        {(showSearch || searchQuery) && (
          <div className="px-3 py-2 shrink-0 border-b border-border/40 dark:border-white/5 animate-in fade-in duration-200">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 absolute left-3 text-zinc-400 dark:text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={t('sidebar.searchPlaceholder') || 'Tìm kiếm...'}
                className="w-full pl-9 pr-7 py-1.5 text-xs rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-100/80 dark:bg-white/5 text-zinc-900 dark:text-zinc-200 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-brand-cyan/50 transition-all"
                autoFocus
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-white p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Chat History List */}
        <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
          {loading && tasks.length === 0 ? (
            <div className="space-y-2 p-1">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="flex items-center gap-2.5 p-2.5 rounded-xl border border-zinc-200/60 dark:border-white/5 bg-zinc-100/50 dark:bg-white/[0.02]">
                  <Skeleton className="w-4 h-4 rounded-md bg-zinc-200 dark:bg-white/10 shrink-0" />
                  <Skeleton
                    className="h-3.5 rounded-md bg-zinc-200 dark:bg-white/10"
                    style={{ width: `${55 + (idx % 3) * 15}%` }}
                  />
                </div>
              ))}
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="p-4 text-center text-xs text-zinc-400 dark:text-zinc-500">{t('sidebar.noChats') || 'Không tìm thấy hội thoại'}</div>
          ) : (
            filteredTasks.map(tTask => {
              const isActive = tTask.id === currentTaskId
              const isMenuOpen = activeMenuId === tTask.id
              const isStoreTaskGenerating = Boolean(taskMessages[tTask.id]?.isGenerating)
              const isTaskRunning = isActive
                ? isGenerating
                : isStoreTaskGenerating || (tTask.status && ['RUNNING', 'PROCESSING', 'GENERATING'].includes(String(tTask.status).toUpperCase()))

              return (
                <div
                  key={tTask.id}
                  onClick={() => router.push(`/${lng}/chat/${tTask.id}`)}
                  className={cn(
                    'group relative flex items-center justify-between p-2.5 rounded-xl text-xs transition-all cursor-pointer select-none',
                    isActive
                      ? 'bg-zinc-100 text-zinc-950 font-semibold shadow-2xs dark:bg-white/10 dark:text-white dark:font-medium dark:shadow-sm'
                      : 'text-zinc-600 hover:bg-zinc-100/70 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-200',
                  )}
                >
                  {/* Active Indicator Left Line */}
                  {isActive && (
                    <span className="absolute left-1.5 top-2.5 bottom-2.5 w-1 bg-brand-cyan rounded-full" />
                  )}

                  <div className="flex items-center gap-2 min-w-0 flex-1 pl-2.5">
                    {isTaskRunning && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-cyan shrink-0" />
                    )}
                    <span className="truncate">{tTask.title || t('sidebar.newChatTitle') || 'Đoạn chat mới'}</span>
                  </div>

                  {/* Context Menu Trigger */}
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation()
                        setActiveMenuId(isMenuOpen ? null : tTask.id)
                      }}
                      className={cn(
                        'p-1 rounded-lg text-zinc-400 hover:text-zinc-800 hover:bg-zinc-200/60 dark:text-zinc-500 dark:hover:text-white dark:hover:bg-white/10 transition-all cursor-pointer',
                        (isMenuOpen || isActive) ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
                      )}
                      title={t('sidebar.actions') || 'Thao tác'}
                    >
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>

                    {/* Dropdown Options Popup (Rename / Delete) */}
                    {isMenuOpen && (
                      <div
                        ref={menuRef}
                        className="absolute right-0 top-full mt-1 w-32 rounded-xl border border-zinc-200 bg-white text-zinc-900 p-1 shadow-2xl backdrop-blur-xl z-50 animate-in fade-in duration-150 space-y-0.5 dark:border-white/15 dark:bg-[#0c0b0e]/95 dark:text-white"
                      >
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation()
                            setActiveMenuId(null)
                            setEditingTask(tTask)
                          }}
                          className="flex w-full items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 transition-colors text-left dark:text-zinc-300 dark:hover:text-white dark:hover:bg-white/10"
                        >
                          <Pencil className="w-3.5 h-3.5 text-zinc-400" />
                          <span>{t('sidebar.rename') || 'Đổi tên'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={e => handleDeleteTask(e, tTask.id)}
                          className="flex w-full items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-red-600 hover:bg-red-50 transition-colors text-left dark:text-red-400 dark:hover:bg-red-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-500 dark:text-red-400" />
                          <span>{t('sidebar.delete') || 'Xóa'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </motion.div>
    </motion.aside>

      {/* Modal Rename Title */}
      {editingTask && (
        <EditTitleModal
          open={!!editingTask}
          onOpenChange={open => !open && setEditingTask(null)}
          currentTitle={editingTask.title || ''}
          onSave={handleSaveTitle}
        />
      )}
    </>
  )
}

export default RightChatHistorySidebar

