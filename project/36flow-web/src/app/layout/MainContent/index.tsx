/**
 * MainContent - 主内容区域包装组件
 * 根据当前路由动态控制顶部和底部间距（用于移动端顶部栏与底部导航栏占位）
 */
'use client'

import { useNavigationLogic } from '@/app/layout/shared/hooks/useNavigationLogic'
import { cn } from '@/utils/className'

interface MainContentProps {
  children: React.ReactNode
  banner?: React.ReactNode
}

export function MainContent({ children, banner }: MainContentProps) {
  const { isAuthPage, route } = useNavigationLogic()
  const isChatPage = route[0] === 'chat'

  return (
    <main
      className={cn(
        'flex-1 min-h-0 min-w-0 flex flex-col',
        // 非 auth 页面需要为移动端/平板端顶部栏留空间
        !isAuthPage && 'pt-14 lg:pt-0',
      )}
    >
      {banner}
      <div
        id="main-content"
        className={cn(
          'flex-1 min-h-0',
          isChatPage ? 'overflow-hidden' : 'overflow-y-auto overflow-x-hidden',
        )}
      >
        {children}
      </div>
    </main>
  )
}
