/**
 * 对话详情页 - Chat Detail
 * 功能：支持实时模式（从 HomeChat 跳转）和历史模式（刷新或从任务列表进入）
 * 工作流状态实时显示在对应消息上
 */
'use client'

import type { IPendingTask } from '@/store/agent'
import { useParams, useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { agentApi } from '@/api/ai/ai.api'
import { useTransClient } from '@/app/i18n/client'
import { ChatInput } from '@/components/Chat/ChatInput'
import EditTitleModal from '@/components/common/EditTitleModal'
import { PublishDetailModal } from '@/components/Plugin/PublishDetailModal'
import { useDocumentTitle, useMediaUpload } from '@/hooks'
import { useAgentStore } from '@/store/agent'
import { usePluginStore } from '@/store/plugin'
import { useUserStore } from '@/store/user'
import { toast } from '@/utils/ui/toast'

// 页面私有组件
import { ChatLoadingSkeleton, ChatMessageList } from './components'
import { RightChatHistorySidebar } from './components/RightChatHistorySidebar'
// 页面私有 hooks
import { useChatState, useScrollControl } from './hooks'

export default function ChatDetailPage() {
  const { t } = useTransClient('chat')
  const { t: tHome } = useTransClient('home')
  const router = useRouter()
  const params = useParams()
  const taskId = params.taskId as string
  const lng = params.lng as string
  const token = useUserStore(state => state.token)
  const [showLoginPrompt, setShowLoginPrompt] = useState(false)
  const [isAiThinking, setIsAiThinking] = useState(false)

  // Store 方法
  const { createTask, continueTask, stopTask, setActionContext, consumePendingTask }
    = useAgentStore()

  // 聊天状态管理
  const {
    task,
    displayMessages,
    workflowSteps,
    isLoading,
    isGenerating,
    progress,
    isActiveTask,
    setLocalMessages,
    setLocalIsGenerating,
    updateTaskTitle,
  } = useChatState({
    taskId,
    t: t as (key: string) => string,
  })

  // 中断状态 - 用于强制隐藏工作流步骤
  const [isInterrupted, setIsInterrupted] = useState(false)

  // 本地评分状态 - 用于评分成功后立即更新 UI
  const [localRating, setLocalRating] = useState<number | null | undefined>(undefined)

  // 收藏状态（乐观更新）
  const [isFavorited, setIsFavorited] = useState(false)

  // 编辑标题状态
  const [editTitleOpen, setEditTitleOpen] = useState(false)

  // 发布详情弹框状态
  const [publishDetailVisible, setPublishDetailVisible] = useState(false)
  const [currentPublishTaskId, setCurrentPublishTaskId] = useState<string | undefined>(undefined)
  // 跟踪用户是否手动关闭了弹窗
  const [userClosedModal, setUserClosedModal] = useState(false)

  // 滚动控制
  const {
    containerRef,
    bottomRef,
    isNearBottom,
    showScrollButton,
    scrollToBottom,
    handleScroll,
    onContentReady,
  } = useScrollControl()

  // 输入状态
  const [inputValue, setInputValue] = useState('')

  // 媒体上传
  const {
    medias,
    setMedias,
    isUploading,
    handleMediasChange,
    handleMediaRemove,
    handleMediaUpdate,
    clearMedias,
  } = useMediaUpload({
    onError: () => toast.error(t('media.uploadFailed')),
  })

  // 监听发布任务创建
  const publishTasks = usePluginStore(state => state.publishTasks)

  // 动态更新页面标题
  useDocumentTitle(task?.title, t('task.newChat'))

  // 从 task 初始化收藏状态
  useEffect(() => {
    if (task) {
      setIsFavorited(!!task.favoritedAt)
    }
  }, [task])

  // 监听发布任务创建，显示发布详情弹框
  useEffect(() => {
    if (publishTasks.length > 0) {
      // 获取最新的发布任务（通常是刚创建的）
      const latestTask = publishTasks[0]
      if (latestTask && !publishDetailVisible && !userClosedModal) {
        setCurrentPublishTaskId(latestTask.id)
        setPublishDetailVisible(true)
        // 重置用户关闭状态，因为现在有新任务了
        setUserClosedModal(false)
      }
    }
  }, [publishTasks, publishDetailVisible, userClosedModal])

  /**
   * 设置 Action 上下文（用于处理任务结果的 action）
   */
  useEffect(() => {
    setActionContext({
      router,
      lng,
      t: tHome,
    })
  }, [router, lng, tHome, setActionContext])

  /**
   * 处理新任务：当 taskId 为 "new" 时，从 store 获取待处理任务并发起请求
   */
  useEffect(() => {
    if (taskId !== 'new')
      return

    // 从 store 取；未登录路径 store 为空时，从 sessionStorage 恢复
    let pendingTask = consumePendingTask()
    if (!pendingTask) {
      try {
        const stored = sessionStorage.getItem('pendingTask')
        if (stored) {
          pendingTask = JSON.parse(stored) as IPendingTask
        }
      }
      catch (e) {
        // ignore parse errors
      }
    }
    if (!pendingTask) {
      // 保持在 /chat/new 界面，等待用户在输入框中发送消息
      return
    }

    // Nếu người dùng chưa đăng nhập: hiển thị bong bóng tin nhắn của user và AI thinking trước khi hiện card
    if (!token) {
      setLocalMessages([
        {
          id: `unauth-${Date.now()}`,
          role: 'user',
          content: pendingTask.prompt,
          medias: pendingTask.medias,
          createdAt: Date.now(),
        },
      ])
      // Lưu lại pendingTask để sau khi login xong có thể tự động tiếp tục
      sessionStorage.setItem('pendingTask', JSON.stringify(pendingTask))
      setIsAiThinking(true)
      setShowLoginPrompt(false)
      if (containerRef.current) {
        containerRef.current.scrollTop = 0
      }
      const timer = setTimeout(() => {
        setIsAiThinking(false)
        setShowLoginPrompt(true)
      }, 1800)
      return () => clearTimeout(timer)
    }

    // Đã đăng nhập: xóa khỏi sessionStorage và tạo task
    sessionStorage.removeItem('pendingTask')
    setShowLoginPrompt(false)

    // 发起任务创建
    const startTask = async () => {
      setIsInterrupted(false)
      setLocalIsGenerating(true)
      try {
        // 品牌由 AI Agent 通过 skill/MCP 自动处理，这里直接发送用户原始 prompt
        await createTask({
          prompt: pendingTask!.prompt,
          medias: pendingTask!.medias,
          t: t as (key: string) => string,
          onTaskIdReady: (newTaskId) => {
            // 使用 replace 替换 URL，不添加历史记录
            router.replace(`/${lng}/chat/${newTaskId}`)
          },
        })
      }
      catch (error: any) {
        console.error('[ChatPage] Create task failed:', error)
        toast.error(error.message || t('message.error'))
        // 出错时返回首页
        router.replace(`/${lng}`)
      }
    }

    startTask()
  }, [taskId, lng, router, consumePendingTask, createTask, t, setLocalIsGenerating, token, setLocalMessages])

  // 当用户在当前页面成功登录后，自动继续 pendingTask
  useEffect(() => {
    if (token && showLoginPrompt && taskId === 'new') {
      try {
        const stored = sessionStorage.getItem('pendingTask')
        if (stored) {
          const taskData = JSON.parse(stored) as IPendingTask
          sessionStorage.removeItem('pendingTask')
          setShowLoginPrompt(false)
          setIsInterrupted(false)
          setLocalIsGenerating(true)
          createTask({
            prompt: taskData.prompt,
            medias: taskData.medias,
            t: t as (key: string) => string,
            onTaskIdReady: (newTaskId) => {
              router.replace(`/${lng}/chat/${newTaskId}`)
            },
          }).catch((err: any) => {
            toast.error(err?.message || t('message.error'))
            setLocalIsGenerating(false)
          })
        }
      }
      catch (e) {
        // ignore
      }
    }
  }, [token, showLoginPrompt, taskId, createTask, t, router, lng, setLocalIsGenerating])

  /**
   * 首次加载完成后，强制滚动到底部
   */
  useEffect(() => {
    // 当数据加载完成且有消息时，确保滚动到底部
    if (!isLoading && displayMessages.length > 0) {
      onContentReady()
    }
  }, [isLoading, displayMessages.length, onContentReady])

  /**
   * 智能滚动：用户在底部附近时自动滚动（登录提示显示时不强制向下滚出视野）
   */
  useEffect(() => {
    if (isNearBottom && !showLoginPrompt) {
      scrollToBottom()
    }
  }, [displayMessages, workflowSteps, isNearBottom, scrollToBottom, showLoginPrompt])

  /**
   * 发送消息（继续对话）
   */
  const handleSend = useCallback(async () => {
    if (!inputValue.trim() || isGenerating)
      return

    const currentPrompt = inputValue
    const currentMedias = [...medias]

    // 清空输入
    setInputValue('')
    clearMedias()

    // Chưa đăng nhập: thêm tin nhắn người dùng, bật AI thinking và sau 1.8s hiện card loginPrompt
    if (!token) {
      setLocalMessages(prev => [
        ...prev,
        {
          id: `unauth-${Date.now()}`,
          role: 'user',
          content: currentPrompt,
          medias: currentMedias,
          createdAt: Date.now(),
        },
      ])
      sessionStorage.setItem('pendingTask', JSON.stringify({ prompt: currentPrompt, medias: currentMedias }))
      setIsAiThinking(true)
      setShowLoginPrompt(false)
      setTimeout(() => {
        setIsAiThinking(false)
        setShowLoginPrompt(true)
      }, 1800)
      return
    }

    // 重置中断状态，开始新任务
    setIsInterrupted(false)
    setLocalIsGenerating(true)

    // 强制滚动到底部
    scrollToBottom(true)

    try {
      if (taskId === 'new') {
        await createTask({
          prompt: currentPrompt,
          medias: currentMedias,
          t: t as (key: string) => string,
          onTaskIdReady: (newTaskId) => {
            router.replace(`/${lng}/chat/${newTaskId}`)
          },
        })
      }
      else {
        await continueTask({
          prompt: currentPrompt,
          medias: currentMedias,
          t: t as (key: string) => string,
          taskId,
        })
      }
    }
    catch (error: any) {
      console.error('Send task failed:', error)
      toast.error(error.message || t('message.error'))
      // 恢复输入
      setInputValue(inputValue)
      setMedias(currentMedias)
    }
    finally {
      setLocalIsGenerating(false)
    }
  }, [
    inputValue,
    medias,
    isGenerating,
    taskId,
    lng,
    router,
    t,
    createTask,
    continueTask,
    clearMedias,
    setMedias,
    scrollToBottom,
    setLocalIsGenerating,
  ])

  /**
   * 停止生成
   */
  const handleStop = useCallback(async () => {
    try {
      // 调用后端 API 中断任务
      await agentApi.abortTask(taskId)
      // 显示停止成功的提示
      toast.info(tHome('aiGeneration.taskStopped'))
    }
    catch (error: any) {
      console.error('[ChatPage] Failed to abort task:', error)
      toast.error(t('message.error'))
    }
    finally {
      // 无论 API 调用是否成功，都停止本地状态
      // 立即设置中断状态，强制隐藏工作流步骤
      setIsInterrupted(true)
      // 立即设置本地生成状态为 false，确保 UI 立即响应
      setLocalIsGenerating(false)
      stopTask()
    }
  }, [taskId, t, tHome, stopTask, setLocalIsGenerating])

  /**
   * 返回首页
   */
  const handleBack = useCallback(() => {
    // 中断当前正在进行的任务，防止竞态条件
    if (isGenerating) {
      stopTask()
    }

    // If there's a previous entry in the history stack, go back.
    // Otherwise, navigate to the root homepage.
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back()
    }
    else {
      router.push('/')
    }
  }, [router, isGenerating, stopTask])

  /**
   * 收藏切换 - 乐观更新
   */
  const handleFavoriteToggle = useCallback(async () => {
    const newValue = !isFavorited
    setIsFavorited(newValue) // 先更新 UI

    try {
      if (newValue) {
        await agentApi.favoriteTask(taskId)
      }
      else {
        await agentApi.unfavoriteTask(taskId)
      }
    }
    catch {
      setIsFavorited(!newValue) // 失败回滚
      toast.error(t('message.error'))
    }
  }, [isFavorited, taskId, t])

  /**
   * 保存标题 - 乐观更新
   */
  const handleSaveTitle = useCallback(
    async (newTitle: string) => {
      const result = await agentApi.updateTaskTitle(taskId, newTitle)
      if (result && result.code === 0) {
        // 更新本地 task 状态，触发页面标题和 header 标题更新
        updateTaskTitle(newTitle)
        toast.success(t('task.titleUpdated'))
      }
      else {
        throw new Error('Save failed')
      }
    },
    [taskId, t, updateTaskTitle],
  )

  // 加载中状态（仅非活跃任务显示骨架屏）
  if (isLoading && !isActiveTask) {
    return <ChatLoadingSkeleton currentTaskId={taskId} />
  }

  return (
    <div className="flex h-full w-full overflow-hidden relative">
      {/* Center Chat Content Area */}
      <div className="flex-1 flex flex-col h-full min-w-0">

        {/* 消息列表 */}
        <ChatMessageList
          messages={displayMessages}
          workflowSteps={isInterrupted ? [] : workflowSteps}
          isGenerating={isGenerating}
          containerRef={containerRef}
          bottomRef={bottomRef}
          showScrollButton={showScrollButton}
          onScroll={handleScroll}
          onScrollToBottom={() => scrollToBottom(true)}
          scrollToBottomText={t('detail.scrollToBottom')}
          taskId={taskId}
          rating={localRating !== undefined ? localRating : (task?.rating ?? null)}
          onRatingSaved={() => setLocalRating(1)}
          showLoginPrompt={showLoginPrompt}
          isAiThinking={isAiThinking}
        />

        {/* 底部输入区域 - 限宽居中，tối ưu khoảng đệm đáy cho mobile */}
        <div className="p-2.5 pb-6 sm:p-4 shrink-0">
          <div className="max-w-6xl mx-auto">
            <ChatInput
              value={inputValue}
              onChange={setInputValue}
              onSend={handleSend}
              onStop={handleStop}
              medias={medias}
              onMediasChange={handleMediasChange}
              onMediaRemove={handleMediaRemove}
              onMediaUpdate={handleMediaUpdate}
              isGenerating={isGenerating}
              isUploading={isUploading}
              placeholder={t('detail.continuePlaceholder')}
              mode="large"
            />
          </div>
        </div>
      </div>

      {/* Right Sidebar - Lịch sử trò chuyện */}
      <RightChatHistorySidebar currentTaskId={taskId} />

      {/* 发布详情弹框 - 显示插件发布进度 */}
      <PublishDetailModal
        visible={publishDetailVisible}
        onClose={() => {
          setPublishDetailVisible(false)
          setCurrentPublishTaskId(undefined)
          setUserClosedModal(true)
        }}
        taskId={currentPublishTaskId}
      />

      {/* 编辑标题弹窗 */}
      <EditTitleModal
        open={editTitleOpen}
        onOpenChange={setEditTitleOpen}
        currentTitle={task?.title || ''}
        onSave={handleSaveTitle}
      />
    </div>
  )
}
