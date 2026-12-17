/**
 * HomeChat - 首页Chat组件 (GetLayers Design System)
 * 功能：大尺寸聊天输入框，使用 GetLayers glass-nav & SilverButton 效果
 */

'use client'

import { History } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useState } from 'react'
import { agentApi } from '@/api/ai/ai.api'
import { useTransClient } from '@/app/i18n/client'
import logo from '@/assets/images/logo.png'
import { ChatInput } from '@/components/Chat/ChatInput'
import { useMediaUpload } from '@/hooks/useMediaUpload'
import { useAgentStore } from '@/store/agent'
import { useUserStore } from '@/store/user'

import { cn } from '@/utils/className'
import { toast } from '@/utils/ui/toast'
import './style.css'

export interface IHomeChatProps {
  /** 登录检查回调 */
  onLoginRequired?: () => void
  /** 自定义类名 */
  className?: string
  /** 外部设置的提示词 */
  externalPrompt?: string
  /** 外部设置的素材图片列表 */
  externalMaterials?: string[]
  /** 清除外部提示词的回调 */
  onClearExternalPrompt?: () => void
  /** 从任务页面跳转带来的任务ID，优先显示在输入框 */
  agentTaskId?: string
}

/** HomeChat 组件的 ref 接口 */
export interface IHomeChatRef {
  /** 处理文件拖拽上传 */
  handleFileDrop: (files: FileList) => void
}

/**
 * HomeChat - 首页Chat组件
 */
export const HomeChat = forwardRef<IHomeChatRef, IHomeChatProps>(
  ({ onLoginRequired, className, externalPrompt, externalMaterials, onClearExternalPrompt, agentTaskId }, ref) => {
    const { t } = useTransClient('chat')
    const { t: tHome } = useTransClient('home')
    const { t: tRoute } = useTransClient('route')
    const router = useRouter()
    const { lng } = useParams()
    const token = useUserStore(state => state.token)

    // 获取默认提示文本
    const defaultPrompt
      = t('input.placeholder') || 'Help me create a cat dancing video and post it directly on YouTube'

    // 状态 - 初始为空，使用 placeholder 显示提示文本
    const [inputValue, setInputValue] = useState('')

    // 当外部提示词或 agentTaskId 变化时更新输入框
    useEffect(() => {
      if (agentTaskId) {
        let desc = ''
        try {
          const stored = localStorage.getItem('agentExternalPrompt')
          if (stored) {
            desc = stored
            localStorage.removeItem('agentExternalPrompt')
          }
        }
        catch (e) {
          // ignore
        }

        desc = externalPrompt || defaultPrompt

        setInputValue(`${desc} TaskId: ${agentTaskId}`)
        onClearExternalPrompt?.()
        return
      }

      if (externalPrompt) {
        setInputValue(externalPrompt)
      }

      // 处理外部 materials
      if (externalMaterials && externalMaterials.length > 0) {
        const origin = typeof window !== 'undefined' ? window.location.origin : ''
        const newMedias = externalMaterials.map((url, idx) => ({
          id: `external-${Date.now()}-${idx}`,
          url: url.startsWith('http') ? url : `${origin}${url}`,
          type: 'image' as const,
        }))
        setMedias(newMedias)
      }

      if (externalPrompt || (externalMaterials && externalMaterials.length > 0)) {
        onClearExternalPrompt?.()
      }
    }, [externalPrompt, externalMaterials, onClearExternalPrompt, agentTaskId])
    const [isSubmitting, setIsSubmitting] = useState(false)

    // 使用媒体上传 Hook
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

    // 暴露方法给父组件
    useImperativeHandle(
      ref,
      () => ({
        handleFileDrop: (files: FileList) => {
          handleMediasChange(files)
        },
      }),
      [handleMediasChange],
    )

    const searchParams = useSearchParams()

    useEffect(() => {
      try {
        if (!searchParams)
          return

        const promptParam = searchParams.get('prompt')

        if (promptParam) {
          setInputValue(decodeURIComponent(promptParam))
          if (typeof window !== 'undefined') {
            const url = new URL(window.location.href)
            url.searchParams.delete('prompt')
            window.history.replaceState({}, '', url.toString())
          }
        }

        const aiGenerated = searchParams.get('aiGenerated')
        if (aiGenerated === 'true') {
          const mediasParam = searchParams.get('medias')
          const descriptionParam = searchParams.get('description')
          if (descriptionParam) {
            setInputValue(decodeURIComponent(descriptionParam) || defaultPrompt)
          }
          if (mediasParam) {
            try {
              const medias = JSON.parse(decodeURIComponent(mediasParam))
              if (Array.isArray(medias) && medias.length > 0) {
                setMedias(prev => [
                  {
                    id: `shared-${Date.now()}`,
                    url: medias[0].url,
                    type: 'image',
                    file: undefined,
                  },
                  ...prev,
                ])
              }
            }
            catch (e) {
              // ignore parse errors
            }
          }
          if (typeof window !== 'undefined') {
            const url = new URL(window.location.href)
            url.searchParams.delete('aiGenerated')
            url.searchParams.delete('medias')
            url.searchParams.delete('description')
            window.history.replaceState({}, '', url.toString())
          }
        }
      }
      catch (e) {
        // ignore
      }
    }, [searchParams])

    // 全局 Store
    const { setPendingTask, setActionContext } = useAgentStore()

    useEffect(() => {
      setActionContext({
        router,
        lng: lng as string,
        t: tHome,
      })
    }, [router, lng, tHome, setActionContext])

    /** 实际执行发送的函数 */
    const doSend = useCallback(() => {
      const actualPrompt = inputValue.trim() || defaultPrompt
      const currentPrompt = actualPrompt
      const currentMedias = [...medias]

      setIsSubmitting(true)

      setPendingTask({
        prompt: currentPrompt,
        medias: currentMedias,
      })

      router.push(`/chat/new`)
    }, [inputValue, medias, router, lng, setPendingTask])

    /** 处理发送消息 */
    const handleSend = useCallback(async () => {
      if (!token) {
        const actualPrompt = inputValue.trim() || defaultPrompt
        sessionStorage.setItem('pendingTask', JSON.stringify({ prompt: actualPrompt, medias }))
        router.push(`/${lng}/chat/new`)
        return
      }

      doSend()
    }, [token, doSend, inputValue, defaultPrompt, medias, lng, router])

    // 检查是否有历史任务
    const [hasTasks, setHasTasks] = useState(false)
    useEffect(() => {
      if (token) {
        agentApi.getTaskList({ page: 1, pageSize: 1 })
          .then((res) => {
            if (res && res.code === 0 && res.data?.total && res.data.total > 0) {
              setHasTasks(true)
            }
          })
          .catch(() => { })
      }
    }, [token])

    useEffect(() => {
      const handleFillPrompt = (e: Event) => {
        const customEvent = e as CustomEvent<string>
        if (customEvent.detail) {
          setInputValue(customEvent.detail)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }
      }
      window.addEventListener('fillAgentPrompt', handleFillPrompt)
      return () => window.removeEventListener('fillAgentPrompt', handleFillPrompt)
    }, [])

    return (
      <div className={cn('w-full max-w-4xl mx-auto flex flex-col items-center flex-1 xl:flex-initial justify-between xl:justify-center pb-12 sm:pb-14 md:pb-16 xl:pb-0 min-h-[calc(100dvh-150px)] xl:min-h-0', className)}>
        {/* 标题区域 - Headline & Manifesto */}
        <div className="text-center flex-1 xl:flex-initial flex flex-col items-center justify-center my-auto xl:my-0 mt-4 md:mt-8 xl:mt-14 mb-4 md:mb-6 lg:mb-8 xl:mb-11 px-4 space-y-2 max-w-2xl mx-auto">
          {/* Logo chỉ áp dụng cho mobile & tablet (< lg) - Tăng độ to theo màn hình mobile & tablet */}
          <div className="flex lg:hidden items-center justify-center gap-2 mb-3 sm:mb-3.5 md:mb-5">
            <Image
              src={logo}
              alt="36Flow"
              width={56}
              height={56}
              className="w-9 h-9 sm:w-11 sm:h-11 md:w-14 md:h-14 object-contain"
            />
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-medium tracking-tight text-zinc-950 dark:text-white leading-tight font-display">
            <span className="bg-gradient-to-r from-zinc-950 via-zinc-800 to-zinc-600 dark:from-white dark:via-zinc-200 dark:to-zinc-400 bg-clip-text text-transparent">
              {tHome('agentGenerator.subtitle')}
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-lg mx-auto font-light leading-relaxed tracking-wide">
            {tHome('agentGenerator.description')}
          </p>
        </div>

        {/* 聊天输入框 - Đặt vừa vặn ở mobile và tablet, nâng cao lên để tránh thanh điều hướng */}
        <div className="w-full max-w-full md:max-w-3xl lg:max-w-4xl mx-auto relative mt-auto xl:mt-0 mb-6 sm:mb-8 xl:mb-0">
          <ChatInput
            value={inputValue}
            onChange={setInputValue}
            onSend={handleSend}
            medias={medias}
            onMediasChange={handleMediasChange}
            onMediaRemove={handleMediaRemove}
            onMediaUpdate={handleMediaUpdate}
            isGenerating={isSubmitting}
            isUploading={isUploading}
            placeholder={defaultPrompt}
            mode="large"
            className="w-full"
          />

          {/* Dòng điều khoản khi chưa đăng nhập: nằm ngay dưới ChatInput */}
          {!token && (
            <p className="mt-2.5 text-center text-sm sm:text-[15px] text-zinc-500 dark:text-zinc-400 select-none leading-relaxed">
              {t('messagingTerms.prefix') || 'Bằng cách nhắn tin cho 36Flow, bạn đồng ý với'}
              {' '}
              <Link
                href="/websit/terms-of-service"
                className="text-zinc-700 dark:text-zinc-300 underline underline-offset-2 hover:text-black dark:hover:text-white transition-colors font-medium"
              >
                {t('messagingTerms.terms') || 'Điều khoản'}
              </Link>
              {' '}
              {t('messagingTerms.and') || 'và'}
              {' '}
              <Link
                href="/websit/privacy-policy"
                className="text-zinc-700 dark:text-zinc-300 underline underline-offset-2 hover:text-black dark:hover:text-white transition-colors font-medium"
              >
                {t('messagingTerms.privacy') || 'Chính sách bảo mật'}
              </Link>
              {' '}
              {t('messagingTerms.suffix') || 'của chúng tôi.'}
            </p>
          )}

          {/* Lịch sử tác vụ - Ẩn ở màn hình mobile, tablet (chỉ hiển thị ở desktop xl trở lên) */}
          {hasTasks && (
            <div className="mt-3 hidden xl:flex justify-start pl-1">
              <Link
                href={`/${lng}/tasks-history`}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer select-none border-none bg-transparent p-0 group whitespace-nowrap"
              >
                <History className="w-4 h-4 text-zinc-400 group-hover:text-white transition-colors shrink-0" />
                <span>{tRoute('tasksHistory')}</span>
              </Link>
            </div>
          )}
        </div>

      </div>
    )
  },
)

export default HomeChat
