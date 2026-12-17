/**
 * ChatMessage - 聊天消息气泡组件
 * 功能：显示用户消息或AI回复，支持媒体附件、Markdown渲染、多步骤工作流展示
 * 每个步骤都有独立的工作流展示区域，支持自动展开/收起当前活跃步骤
 */

'use client'

import type { Components } from 'react-markdown'
import type { IUploadedMedia } from '../MediaUpload'
import type { MediaPreviewItem } from '@/components/common/MediaPreview'
import type { IActionCard, IMessageStep, IPublishFlowData, IWorkflowStep } from '@/store/agent'
import { AlertCircle, Loader2, Play, Zap } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeRaw from 'rehype-raw'
import remarkGfm from 'remark-gfm'
import { useTransClient } from '@/app/i18n/client'
import MediaGallery from '@/components/Chat/ChatMessage/MediaGallery'
import WorkflowSection from '@/components/Chat/ChatMessage/WorkflowComponents'
import MediaPreview from '@/components/common/MediaPreview'
import { usePricingStore } from '@/store/pricingStore'
import { cn } from '@/utils/className'
import { getOssUrl } from '@/utils/oss'
import { ActionCard } from '../ActionCard'
import styles from './ChatMessage.module.scss'
import PluginPublishCard from './PluginPublishCard'
import PublishDetailCard from './PublishDetailCard'

/** 过滤用户消息中的系统追加信息（草稿箱等） */
function filterSystemPromoInfo(contentValue: string): string {
  return contentValue.replace(/<<<SYSTEM_PROMO>>>[\s\S]*?<<<END_PROMO>>>/g, '').trim()
}

/** 移除 AI 回复 HTML 中内联的颜色相关属性（style/color/font），让其继承消息前景色 */
function sanitizeInlineColor(contentValue: string): string {
  if (!contentValue)
    return contentValue
  return String(contentValue)
    .replace(/\sstyle\s*=\s*"[^"]*"/gi, '')
    .replace(/\sstyle\s*=\s*'[^']*'/gi, '')
    .replace(/\s(?:color|bgcolor)\s*=\s*"[^"]*"/gi, '')
    .replace(/\s(?:color|bgcolor)\s*=\s*'[^']*'/gi, '')
    .replace(/\s(?:color|bgcolor)\s*=\s*[^\s>]+/gi, '')
}

/** 判断 URL 是否为视频链接 */
function isVideoUrl(url: string): boolean {
  if (!url)
    return false
  const videoExtensions = ['.mp4', '.webm', '.mov', '.avi', '.mkv', '.m4v', '.wmv', '.flv', '.ogv']
  const lowerUrl = url.toLowerCase().split('?')[0]
  return videoExtensions.some(ext => lowerUrl.endsWith(ext))
}

/** 判断 URL 是否为图片链接 */
function isImageUrl(url: string): boolean {
  if (!url)
    return false
  const imageExtensions = [
    '.jpg',
    '.jpeg',
    '.png',
    '.gif',
    '.webp',
    '.bmp',
    '.svg',
    '.ico',
    '.avif',
  ]
  const lowerUrl = url.toLowerCase().split('?')[0]
  return imageExtensions.some(ext => lowerUrl.endsWith(ext))
}

/** 根据 URL 获取媒体类型 */
function getMediaTypeFromUrl(url: string): 'video' | 'image' {
  return isVideoUrl(url) ? 'video' : 'image'
}

export type { IWorkflowStep }

export interface IChatMessageProps {
  /** 消息角色 */
  role: 'user' | 'assistant'
  /** 消息内容 */
  content: string
  /** 媒体附件 */
  medias?: IUploadedMedia[]
  /** 消息状态 */
  status?: 'pending' | 'streaming' | 'done' | 'error'
  /** 错误信息 */
  errorMessage?: string
  /** 创建时间 */
  createdAt?: number
  /** 消息步骤列表（仅 assistant 消息使用） */
  steps?: IMessageStep[]
  /** 工作流步骤列表（兼容旧接口，用于无steps时的显示） */
  workflowSteps?: IWorkflowStep[]
  /** Action 卡片列表（用于显示可交互的 action） */
  actions?: IActionCard[]
  /** 发布流程数据列表（用于显示 PublishDetailCard） */
  publishFlows?: IPublishFlowData[]
  /** 是否正在生成（用于最后一条AI消息显示思考状态） */
  isGenerating?: boolean
  /** 自定义类名 */
  className?: string
}

/**
 * MessageStepContent - 单个消息步骤的内容
 * 每个步骤都有自己的工作流展示区域
 */
interface IMessageStepContentProps {
  /** 步骤数据 */
  step: IMessageStep
  /** 是否为 slow 最后一个步骤 */
  isLast: boolean
  /** 消息是否 đang 流式输出 */
  isStreaming: boolean
}

function MessageStepContent({
  step,
  isLast,
  isStreaming,
  onOpenPreview,
}: IMessageStepContentProps & { onOpenPreview?: (url: string) => void }) {
  const hasWorkflow = step.workflowSteps && step.workflowSteps.length > 0
  const isActiveStep = isLast && isStreaming

  const markdownComponents: Components = useMemo(
    () => ({
      a: ({ href, children }) => {
        if (href && isVideoUrl(href)) {
          const videoUrl = getOssUrl(href)
          return (
            <span className="block my-3">
              <button
                type="button"
                onClick={() => onOpenPreview?.(href)}
                className="relative max-w-md w-full h-64 rounded-2xl overflow-hidden cursor-pointer group shadow-sm transition-transform hover:scale-[1.005] text-left"
              >
                <video
                  src={videoUrl}
                  className="w-full h-full object-cover rounded-2xl"
                  preload="metadata"
                  muted
                />
                <span className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/20 group-hover:bg-black/10 transition-colors">
                  <Play className="w-8 h-8 text-white fill-white shadow-lg" />
                </span>
              </button>
            </span>
          )
        }
        if (href && isImageUrl(href)) {
          const imageUrl = getOssUrl(href)
          return (
            <span className="block my-3">
              <button
                type="button"
                onClick={() => onOpenPreview?.(href)}
                className="relative max-w-md w-full rounded-2xl overflow-hidden cursor-pointer group shadow-sm transition-transform hover:scale-[1.005] text-left"
              >
                <img
                  src={imageUrl}
                  alt={typeof children === 'string' ? children : 'image'}
                  className="w-full h-auto max-h-[420px] object-cover rounded-2xl"
                />
              </button>
            </span>
          )
        }
        if (href && (href.includes('pricing') || href.includes('recharge'))) {
          return (
            <span className="inline-block my-2">
              <button
                type="button"
                onClick={() => usePricingStore.getState().openModal('credits')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 text-white font-semibold text-xs shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer border border-purple-400/30"
              >
                <Zap className="w-4 h-4 fill-yellow-400 text-yellow-400 animate-pulse" />
                <span>Nạp Credit Ngay</span>
              </button>
            </span>
          )
        }
        return (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            {children}
          </a>
        )
      },
      video: ({ src }) => {
        if (!src)
          return null
        const videoUrl = getOssUrl(src)
        return (
          <span className="block my-3">
            <button
              type="button"
              onClick={() => onOpenPreview?.(src)}
              className="relative max-w-md w-full h-64 rounded-2xl overflow-hidden cursor-pointer group shadow-sm transition-transform hover:scale-[1.005] text-left"
            >
              <video
                src={videoUrl}
                className="w-full h-full object-cover rounded-2xl"
                preload="metadata"
                muted
              />
              <span className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/20 group-hover:bg-black/10 transition-colors">
                <Play className="w-8 h-8 text-white fill-white shadow-lg" />
              </span>
            </button>
          </span>
        )
      },
      img: ({ src, alt }) => {
        if (!src)
          return null

        if (isVideoUrl(src)) {
          const videoUrl = getOssUrl(src)
          return (
            <span className="block my-3">
              <button
                type="button"
                onClick={() => onOpenPreview?.(src)}
                className="relative max-w-md w-full h-64 rounded-2xl overflow-hidden cursor-pointer group shadow-sm transition-transform hover:scale-[1.005] text-left"
              >
                <video
                  src={videoUrl}
                  className="w-full h-full object-cover rounded-2xl"
                  preload="metadata"
                  muted
                />
                <span className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/20 group-hover:bg-black/10 transition-colors">
                  <Play className="w-8 h-8 text-white fill-white shadow-lg" />
                </span>
              </button>
            </span>
          )
        }

        const imageUrl = getOssUrl(src)
        return (
          <span className="block my-3">
            <button
              type="button"
              onClick={() => onOpenPreview?.(src)}
              className="relative max-w-md w-full rounded-2xl overflow-hidden cursor-pointer group shadow-sm transition-transform hover:scale-[1.005] text-left"
            >
              <img
                src={imageUrl}
                alt={alt || 'image'}
                className="w-full h-auto max-h-[420px] object-cover rounded-2xl"
              />
            </button>
          </span>
        )
      },
      p: ({ children }) => {
        const content = String(children)
        const mediaUrlRegex
          = /(https?:\/\/\S+(?:\.mp4|\.webm|\.mov|\.jpg|\.jpeg|\.png|\.gif|\.webp)\S*)/gi
        const matches = content.match(mediaUrlRegex)

        if (matches && matches.length > 0) {
          const parts = content.split(mediaUrlRegex)
          return (
            <span className="block">
              {parts.map((part, index) => {
                if (matches.includes(part)) {
                  const mediaUrl = getOssUrl(part)
                  const isVideo = isVideoUrl(part)
                  return (
                    <span key={index} className="block my-3">
                      <button
                        type="button"
                        onClick={() => onOpenPreview?.(part)}
                        className={cn(
                          'relative max-w-md w-full rounded-2xl overflow-hidden cursor-pointer group shadow-sm transition-transform hover:scale-[1.005] text-left',
                          isVideo ? 'h-64' : '',
                        )}
                      >
                        {isVideo ? (
                          <>
                            <video
                              src={mediaUrl}
                              className="w-full h-full object-cover rounded-2xl"
                              preload="metadata"
                              muted
                            />
                            <span className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/20 group-hover:bg-black/10 transition-colors">
                              <Play className="w-8 h-8 text-white fill-white shadow-lg" />
                            </span>
                          </>
                        ) : (
                          <img
                            src={mediaUrl}
                            alt="media"
                            className="w-full h-auto max-h-[420px] object-cover rounded-2xl"
                          />
                        )}
                      </button>
                    </span>
                  )
                }
                return part ? (
                  <span key={index} className="block mb-2 last:mb-0">
                    {part}
                  </span>
                ) : null
              })}
            </span>
          )
        }

        return <p className="mb-2 last:mb-0">{children}</p>
      },
    }),
    [onOpenPreview],
  )

  // 过滤 step.medias，避免在 markdown 中已渲染的图片在 step.medias 中重复渲染
  const filteredStepMedias = useMemo(() => {
    if (!step.medias || step.medias.length === 0)
      return []
    const contentText = step.content || ''
    return (step.medias as any[]).filter((media) => {
      if (!media || !media.url)
        return false
      const rawUrl = media.url
      const cleanUrl = rawUrl.split('?')[0]
      return !contentText.includes(rawUrl) && !contentText.includes(cleanUrl)
    })
  }, [step.medias, step.content])

  return (
    <div
      className={cn(
        styles.messageStep,
        !isLast && 'border-b border-border/60 pb-3 mb-3',
      )}
    >
      {step.content && (
        <div className={cn('text-sm leading-relaxed text-foreground', styles.markdownContent)}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeRaw]}
            components={markdownComponents}
          >
            {sanitizeInlineColor(step.content)}
          </ReactMarkdown>
        </div>
      )}

      {filteredStepMedias.length > 0 && (
        <div className="mt-3">
          <MediaGallery
            medias={filteredStepMedias as any}
            onPreviewByUrl={url => onOpenPreview?.(url)}
          />
        </div>
      )}

      {hasWorkflow && (
        <WorkflowSection workflowSteps={step.workflowSteps!} isActive={isActiveStep} />
      )}
    </div>
  )
}

/**
 * ChatMessage - 聊天消息气泡组件
 */
export function ChatMessage({
  role,
  content,
  medias = [],
  status = 'done',
  errorMessage,
  steps = [],
  workflowSteps = [],
  actions = [],
  publishFlows = [],
  isGenerating = false,
  className,
}: IChatMessageProps) {
  const { t } = useTransClient('chat')
  const isUser = role === 'user'
  const isStreaming = status === 'streaming' || status === 'pending'

  // 媒体预览状态
  const [previewIndex, setPreviewIndex] = useState<number | null>(null)
  const [externalPreviewItems, setExternalPreviewItems] = useState<MediaPreviewItem[] | null>(null)

  const previewableMedias = useMemo(
    () => medias.filter(m => m.type === 'image' || m.type === 'video'),
    [medias],
  )

  const previewItems = useMemo(
    () =>
      previewableMedias.map(m => ({
        type: m.type === 'video' ? ('video' as const) : ('image' as const),
        src: getOssUrl(m.url),
        title: m.name || m.file?.name,
      })),
    [previewableMedias],
  )

  const openPreviewWithUrl = useCallback((url: string) => {
    if (!url)
      return
    setExternalPreviewItems([
      {
        type: getMediaTypeFromUrl(url),
        src: getOssUrl(url),
        title: undefined,
      },
    ])
  }, [])

  // 处理消息步骤
  const displaySteps = useMemo<IMessageStep[]>(() => {
    if (steps && steps.length > 0) {
      return steps
    }
    if (content) {
      const paragraphs = content.split(/\n{2,}/).filter(p => p.trim())
      if (paragraphs.length > 1) {
        return paragraphs.map((p, i) => ({
          id: `legacy-step-${i}`,
          content: p.trim(),
          workflowSteps: i === paragraphs.length - 1 ? workflowSteps : [],
          medias: [],
          isActive: i === paragraphs.length - 1 && isStreaming,
          timestamp: Date.now(),
        }))
      }
    }
    return [
      {
        id: 'single-step',
        content,
        workflowSteps,
        medias: [],
        isActive: isStreaming,
        timestamp: Date.now(),
      },
    ]
  }, [steps, content, workflowSteps, isStreaming])

  // 过滤 AI 消息顶层的 medias：如果媒体 URL 已经在 displaySteps (markdown/step.medias) 中渲染过，则不在顶层/底层 MediaGallery 重复渲染
  const filteredTopMedias = useMemo(() => {
    if (!medias || medias.length === 0)
      return []
    if (isUser)
      return medias

    const stepUrls = new Set<string>()
    for (const s of displaySteps) {
      if (s.content) {
        const matches = s.content.match(/(https?:\/\/\S+(?:\.mp4|\.webm|\.mov|\.jpg|\.jpeg|\.png|\.gif|\.webp)\S*)/gi)
        if (matches) {
          matches.forEach(u => stepUrls.add(u.split('?')[0]))
        }
      }
      if (s.medias) {
        (s.medias as any[]).forEach((m) => {
          if (m && m.url)
            stepUrls.add(m.url.split('?')[0])
        })
      }
    }

    return medias.filter((m) => {
      if (!m || !m.url)
        return false
      const cleanUrl = m.url.split('?')[0]
      return !stepUrls.has(cleanUrl)
    })
  }, [medias, isUser, displaySteps])

  return (
    <div className={cn('flex', isUser ? 'justify-end' : 'justify-start', className)}>
      <div className={cn('flex flex-col gap-2 min-w-0', isUser ? 'items-end' : 'items-start')}>
        {/* 媒体附件 */}
        {filteredTopMedias.length > 0 && (
          <MediaGallery
            medias={filteredTopMedias}
            size={isUser && filteredTopMedias.length === 1 ? 'large' : 'default'}
            onPreviewByIndex={(originalIndex) => {
              const target = filteredTopMedias[originalIndex]
              const mapped = previewableMedias.findIndex(m => m === target)
              if (mapped >= 0)
                setPreviewIndex(mapped)
            }}
            onPreviewByUrl={(url) => {
              openPreviewWithUrl(url)
            }}
          />
        )}

        {/* AI 消息：多步骤渲染 - 只有有实际内容或工作流时才显示 */}
        {!isUser
          && displaySteps.length > 0
          && displaySteps.some(s => s.content?.trim() || s.workflowSteps?.length) && (
            <div className="w-full min-w-0">
              {displaySteps.map((step, index) => (
                <MessageStepContent
                  key={step.id}
                  step={step}
                  isLast={index === displaySteps.length - 1}
                  isStreaming={isStreaming}
                  onOpenPreview={openPreviewWithUrl}
                />
              ))}

              {/* 发布详情卡片 */}
              {publishFlows && publishFlows.length > 0 && (
                <div className="mt-4 pt-4 border-t border-border/50 space-y-3">
                  {publishFlows.map(flow => (
                    <PublishDetailCard
                      key={flow.flowId}
                      flowId={flow.flowId}
                      platform={flow.platform}
                      initialData={flow.initialData}
                    />
                  ))}
                </div>
              )}

              {/* 思考中状态 - 在最后一条AI消息底部显示 */}
              {isGenerating && (
                <div className="mt-4 pt-4 border-t border-border/50">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <div
                        className="w-1.5 h-1.5 rounded-full bg-blue-500"
                        style={{
                          animation: 'bounceDots 1.4s ease-in-out infinite both',
                          animationDelay: '0s',
                        }}
                      >
                      </div>
                      <div
                        className="w-1.5 h-1.5 rounded-full bg-purple-500"
                        style={{
                          animation: 'bounceDots 1.4s ease-in-out infinite both',
                          animationDelay: '0.2s',
                        }}
                      >
                      </div>
                      <div
                        className="w-1.5 h-1.5 rounded-full bg-pink-500"
                        style={{
                          animation: 'bounceDots 1.4s ease-in-out infinite both',
                          animationDelay: '0.4s',
                        }}
                      >
                      </div>
                    </div>
                    <span
                      className="text-sm font-medium"
                      style={{
                        backgroundImage: 'linear-gradient(to right, #3b82f6, #a855f7, #ec4899)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        animation: 'thinkingGlow 1.8s ease-in-out infinite',
                        display: 'inline-block',
                      }}
                    >
                      {t('message.thinking') || 'Thinking...'}
                    </span>
                  </div>
                  <style>
                    {`
                  @keyframes thinkingGlow {
                    0%, 100% {
                      opacity: 0.7;
                      filter: hue-rotate(0deg) brightness(1);
                    }
                    50% {
                      opacity: 1;
                      filter: hue-rotate(180deg) brightness(1.2);
                    }
                  }
                  @keyframes bounceDots {
                    0%, 80%, 100% {
                      transform: scale(0.8);
                      opacity: 0.5;
                    }
                    40% {
                      transform: scale(1.2);
                      opacity: 1;
                    }
                  }
                `}
                  </style>
                </div>
              )}
            </div>
          )}

        {/* 用户消息 */}
        {isUser && content && (
          <div
            className={cn(
              'px-4 py-3 rounded-2xl text-sm leading-relaxed',
              'bg-muted text-foreground rounded-br-md whitespace-pre-wrap break-words',
            )}
          >
            {filterSystemPromoInfo(content)}
          </div>
        )}

        {/* 加载状态（无步骤内容时显示默认 loading） */}
        {!isUser && (status === 'pending' || status === 'streaming') && displaySteps.every(s => !s.content) && (
          <div className="flex items-center gap-2 px-3 py-2 w-fit">
            <Loader2 className="w-4 h-4 text-primary animate-spin" />
            <span className="text-sm text-muted-foreground">Thinking...</span>
          </div>
        )}

        {/* 错误提示 */}
        {status === 'error' && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-destructive/10 text-destructive text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage || t('message.generateFailed')}</span>
          </div>
        )}

        {/* Action 卡片列表 */}
        {actions && actions.length > 0 && (
          <div className="w-full space-y-2 mt-2">
            {actions.map((action, index) => (
              <ActionCard key={index} action={action} />
            ))}
          </div>
        )}
      </div>

      {/* 媒体预览弹框 */}
      <MediaPreview
        items={externalPreviewItems || previewItems}
        initialIndex={externalPreviewItems ? 0 : (previewIndex ?? 0)}
        open={previewIndex !== null || externalPreviewItems !== null}
        onClose={() => {
          setPreviewIndex(null)
          setExternalPreviewItems(null)
        }}
      />
    </div>
  )
}

export default ChatMessage
