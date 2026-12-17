/**
 * TaskHistoryList - 可复用的任务卡片列表组件
 * 用于在不同页面展示任务网格，支持 loading skeleton、删除、评分回调和可选链接包裹
 */
'use client'

import type { TaskListItem } from '@/api/ai/ai.types'
import { Bot, Clock, Share2, Star, Trash2 } from 'lucide-react'
import Link from 'next/link'
import React, { useCallback, useState } from 'react'
import { agentApi } from '@/api/ai/ai.api'
import { useTransClient } from '@/app/i18n/client'
import { TaskCard, TaskCardSkeleton } from '@/components/Chat'
import RatingModal from '@/components/Chat/Rating'
import ShareModal from '@/components/Chat/Share/ShareModal'
import { cn } from '@/utils/className'
import { toast } from '@/utils/ui/toast'

export interface ITaskHistoryListProps {
  tasks: TaskListItem[]
  isLoading?: boolean
  skeletonCount?: number
  /** 刷新列表回调，由父组件提供 */
  onRefresh?: () => void | Promise<void>
  className?: string
  /** 可选：为每条记录生成链接的前缀（例如 '/en/chat'），若传入则会用 <a> 包裹 TaskCard */
  linkBasePath?: string
  /** 显示模式：'list' (单行列表) 或 'grid' (卡片网格) */
  viewMode?: 'list' | 'grid'
}

function formatDateStr(dateStr?: string): string {
  if (!dateStr) return ''
  try {
    const d = new Date(dateStr)
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }
  catch {
    return dateStr
  }
}

export function TaskHistoryList({
  tasks,
  isLoading = false,
  skeletonCount = 4,
  onRefresh,
  className,
  linkBasePath = '/chat',
  viewMode = 'list',
}: ITaskHistoryListProps) {
  const { t } = useTransClient('chat')
  const [ratingModalFor, setRatingModalFor] = useState<string | null>(null)
  const [shareTaskId, setShareTaskId] = useState<string | null>(null)
  const [localTasks, setLocalTasks] = useState<TaskListItem[]>(tasks)

  React.useEffect(() => {
    setLocalTasks(tasks)
  }, [tasks])

  const handleRateClick = (taskId: string) => {
    setRatingModalFor(taskId)
  }

  const handleDelete = async (id: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    try {
      const result = await agentApi.deleteTask(id)
      if (result && result.code === 0) {
        toast.success(t('task.deleteSuccess' as any) || 'Đã xóa tác vụ')
        if (onRefresh) {
          await onRefresh()
        }
      }
      else {
        toast.error((result as any)?.message || t('task.deleteFailed' as any))
      }
    }
    catch (error) {
      toast.error(t('task.deleteFailed' as any))
    }
  }

  const handleRatingUpdate = async (
    taskId: string,
    data: { rating?: number | null, comment?: string | null },
  ) => {
    if (onRefresh) {
      await onRefresh()
    }
    toast.success(t('rating.saveSuccess' as any) || 'Saved')
  }

  const handleFavoriteToggle = useCallback(
    async (taskId: string, shouldFavorite: boolean, e?: React.MouseEvent) => {
      if (e) {
        e.preventDefault()
        e.stopPropagation()
      }
      setLocalTasks(prev =>
        prev.map(t =>
          t.id === taskId
            ? { ...t, favoritedAt: shouldFavorite ? new Date().toISOString() : null }
            : t,
        ),
      )

      try {
        const result = shouldFavorite
          ? await agentApi.favoriteTask(taskId)
          : await agentApi.unfavoriteTask(taskId)

        if (!result || result.code !== 0) {
          setLocalTasks(prev =>
            prev.map(t =>
              t.id === taskId
                ? { ...t, favoritedAt: shouldFavorite ? null : new Date().toISOString() }
                : t,
            ),
          )
          toast.error((result as any)?.message || t('message.error'))
        }
      }
      catch {
        setLocalTasks(prev =>
          prev.map(t =>
            t.id === taskId
              ? { ...t, favoritedAt: shouldFavorite ? null : new Date().toISOString() }
              : t,
          ),
        )
        toast.error(t('message.error'))
      }
    },
    [t],
  )

  if (viewMode === 'list') {
    return (
      <div className={cn('flex flex-col gap-2.5 w-full', className)}>
        {isLoading
          ? Array.from({ length: skeletonCount }).map((_, index) => (
              <div key={index} className="h-16 w-full rounded-2xl bg-white/5 animate-pulse border border-white/5" />
            ))
          : localTasks.map((task) => {
              const isFav = !!task.favoritedAt
              const href = linkBasePath ? `${linkBasePath}/${task.id}` : '#'

              return (
                <Link
                  key={task.id}
                  href={href}
                  className="group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 sm:px-5 sm:py-3.5 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 transition-all shadow-sm select-none"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1 w-full sm:w-auto">
                    <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0 text-white group-hover:border-amber-400/40 group-hover:scale-105 transition-all">
                      <Bot className="w-5 h-5 text-amber-400" />
                    </div>
                    <div className="flex flex-col min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate group-hover:text-amber-300 transition-colors">
                          {task.title || 'Tác vụ AI Agent'}
                        </span>
                        {isFav && (
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 text-xs text-zinc-400">
                        <span className="flex items-center gap-1 shrink-0">
                          <Clock className="w-3 h-3 text-zinc-500" />
                          {formatDateStr(task.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/5">
                    {(() => {
                      const s = String(task.status || '').toLowerCase()
                      const isCompleted = s === 'completed' || s === 'success'
                      const isRunning = s === 'running' || s === 'processing' || s === 'pending'
                      return (
                        <span className={cn(
                          'px-3 py-1 rounded-full text-xs font-semibold border shrink-0',
                          isCompleted
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : isRunning
                              ? 'bg-blue-500/10 text-blue-400 border-blue-500/30 animate-pulse'
                              : 'bg-rose-500/10 text-rose-400 border-rose-500/30',
                        )}>
                          {isCompleted
                            ? (t('task.status.completed' as any) || 'Đã hoàn thành')
                            : isRunning
                              ? (t('task.status.running' as any) || 'Đang xử lý')
                              : (t('task.status.failed' as any) || 'Thất bại')}
                        </span>
                      )
                    })()}

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={e => handleFavoriteToggle(task.id, !isFav, e)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-amber-400 hover:bg-white/10 transition-colors"
                        title={isFav ? 'Bỏ yêu thích' : 'Yêu thích'}
                      >
                        <Star className={cn('w-4 h-4', isFav && 'fill-amber-400 text-amber-400')} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          setShareTaskId(String(task.id))
                        }}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
                        title="Chia sẻ tác vụ"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={e => handleDelete(String(task.id), e)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        title="Xóa tác vụ"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </Link>
              )
            })}

        <RatingModal
          taskId={ratingModalFor ?? ''}
          open={!!ratingModalFor}
          onClose={() => setRatingModalFor(null)}
          onSaved={(data) => {
            if (ratingModalFor) {
              handleRatingUpdate(ratingModalFor, data)
            }
            setRatingModalFor(null)}
          }
        />
        <ShareModal
          taskId={shareTaskId ?? ''}
          open={!!shareTaskId}
          onOpenChange={(v) => {
            if (!v) setShareTaskId(null)
          }}
        />
      </div>
    )
  }

  return (
    <div className={cn('grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4', className)}>
      {isLoading
        ? Array.from({ length: skeletonCount }).map((_, index) => <TaskCardSkeleton key={index} />)
        : localTasks.map((task) => {
            const card = (
              <TaskCard
                key={task.id}
                id={String(task.id)}
                title={task.title ?? ''}
                status={task.status}
                createdAt={task.createdAt}
                updatedAt={task.updatedAt}
                rating={task.rating}
                isFavorited={!!task.favoritedAt}
                onDelete={() => handleDelete(String(task.id))}
                onRateClick={() => handleRateClick(task.id)}
                onShare={() => setShareTaskId(String(task.id))}
                onFavoriteToggle={handleFavoriteToggle}
              />
            )

            if (linkBasePath) {
              const href = `${linkBasePath}/${task.id}` as string
              return (
                <Link key={task.id} href={href} className="block">
                  {/* 传递 onSelect 来阻止 TaskCard 内部的 router.push，由 Link 处理导航 */}
                  {React.cloneElement(card, { onSelect: () => {} })}
                </Link>
              )
            }

            return <React.Fragment key={task.id}>{card}</React.Fragment>
          })}

      <RatingModal
        taskId={ratingModalFor ?? ''}
        open={!!ratingModalFor}
        onClose={() => setRatingModalFor(null)}
        onSaved={(data) => {
          if (ratingModalFor) {
            handleRatingUpdate(ratingModalFor, data)
          }
          setRatingModalFor(null)
        }}
      />
      {/* ShareModal centralized here to avoid overlay click propagation issues */}
      <ShareModal
        taskId={shareTaskId ?? ''}
        open={!!shareTaskId}
        onOpenChange={(v) => {
          if (!v)
            setShareTaskId(null)
        }}
      />
    </div>
  )
}

export default TaskHistoryList
