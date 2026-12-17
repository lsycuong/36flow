/**
 * ChatLoadingSkeleton - 聊天页面加载骨架屏
 * 在页面初始加载时显示，包含右侧历史 sidebar 保持布局一致
 */
'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/utils/className'
import { RightChatHistorySidebar } from '../RightChatHistorySidebar'

export function ChatLoadingSkeleton({ currentTaskId = '' }: { currentTaskId?: string }) {
  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Main chat column skeleton */}
      <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0">


        {/* 消息区域骨架 */}
        <div className="flex-1 overflow-hidden">
          <div className="h-full overflow-y-auto">
            <div className="max-w-6xl mx-auto px-4 pt-4 pb-4 space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className={cn('flex gap-3', i % 2 === 0 ? 'flex-row-reverse' : '')}>
                  <Skeleton className="w-8 h-8 rounded-full shrink-0" />
                  <div className="space-y-2">
                    <Skeleton className="w-48 h-16 rounded-2xl" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 底部输入区域骨架 */}
        <div className="p-4 shrink-0">
          <div className="max-w-6xl mx-auto">
            <Skeleton className="w-full h-14 rounded-2xl" />
          </div>
        </div>
      </div>

      {/* 右侧 Sidebar 保持结构一致 */}
      <RightChatHistorySidebar currentTaskId={currentTaskId} />
    </div>
  )
}
