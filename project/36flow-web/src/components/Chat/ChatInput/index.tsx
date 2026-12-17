'use client'

import type { ClipboardEvent, KeyboardEvent } from 'react'
import type { IUploadedMedia } from '../MediaUpload'
import { ArrowUp, AudioWaveform, Captions, Globe, Loader2, MessageSquare, Mic, Paperclip, Plus, Rocket, Sparkles, Square, X } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTransClient } from '@/app/i18n/client'
import { Glass } from '@/components/ui/Glass'
import { useUserStore } from '@/store/user'
import { navigateToLogin } from '@/utils/auth'
import { cn } from '@/utils/className'
import { toast } from '@/utils/ui/toast'
import MediaUpload from '../MediaUpload'

export interface IChatInputProps {
  /** 输入框当前文本值 */
  value: string
  /** 文本值变更回调 */
  onChange: (value: string) => void
  /** 发送回调 */
  onSend: () => void
  /** 停止生成回调 */
  onStop?: () => void
  /** 已上传的媒体 */
  medias?: IUploadedMedia[]
  /** 媒体文件变更回调 */
  onMediasChange?: (files: FileList) => void
  /** 移除媒体回调 */
  onMediaRemove?: (index: number) => void
  /** 更新媒体回调（编辑后替换） */
  onMediaUpdate?: (index: number, newUrl: string) => void
  /** 最大媒体上传数量 */
  maxMediaCount?: number
  /** 最大输入字符数 */
  maxLength?: number
  /** 是否正在生成 */
  isGenerating?: boolean
  /** 是否正在上传 */
  isUploading?: boolean
  /** 是否禁用 */
  disabled?: boolean
  /** 占位文本 */
  placeholder?: string
  /** 动态 gợi ý placeholder luân chuyển */
  placeholderSuggestions?: string[]
  /** 显示模式：large-首页大尺寸，compact-对话详情页 */
  mode?: 'large' | 'compact'
  /** 自定义类名 */
  className?: string
  /** 是否允许空输入发送 */
  allowEmptySubmit?: boolean
}

export interface IChatMenuOption {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  iconBgClass?: string
  iconColorClass?: string
  tagColorClass?: string
  promptPrefix?: string
  isUpload?: boolean
}

/**
 * Hook tạo hiệu ứng Typewriter luân chuyển các gợi ý câu lệnh trong placeholder
 */
function useTypewriterPlaceholder(
  suggestions: string[],
  fallbackPlaceholder: string,
  enabled: boolean,
) {
  const [displayedText, setDisplayedText] = useState('')
  const [index, setIndex] = useState(0)
  const [subIndex, setSubIndex] = useState(0)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    if (!enabled || !suggestions || suggestions.length === 0) {
      setDisplayedText(fallbackPlaceholder)
      return
    }

    const currentWord = suggestions[index % suggestions.length]

    if (isPaused) {
      const timer = setTimeout(() => {
        setIsPaused(false)
        setIsDeleting(true)
      }, 3500)
      return () => clearTimeout(timer)
    }

    if (isDeleting) {
      if (subIndex === 0) {
        setIsDeleting(false)
        setIndex(prev => (prev + 1) % suggestions.length)
        return
      }

      const timer = setTimeout(() => {
        setSubIndex(prev => prev - 1)
        setDisplayedText(currentWord.substring(0, subIndex - 1))
      }, 15)
      return () => clearTimeout(timer)
    }

    if (subIndex === currentWord.length) {
      setIsPaused(true)
      return
    }

    const timer = setTimeout(() => {
      setSubIndex(prev => prev + 1)
      setDisplayedText(currentWord.substring(0, subIndex + 1))
    }, 38)

    return () => clearTimeout(timer)
  }, [subIndex, index, isDeleting, isPaused, suggestions, enabled, fallbackPlaceholder])

  return displayedText || fallbackPlaceholder
}

export function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  medias = [],
  onMediasChange,
  onMediaRemove,
  onMediaUpdate,
  maxMediaCount = 5,
  maxLength = 4000,
  isGenerating = false,
  isUploading = false,
  disabled = false,
  placeholder = 'Describe your imagination with multimodal inputs. Use @ to add references.',
  placeholderSuggestions,
  mode = 'large',
  className,
  allowEmptySubmit = false,
}: IChatInputProps) {
  const { t } = useTransClient('chat')
  const pathname = usePathname()
  const isChatPage = pathname?.includes('/chat')

  const tSuggestions = t('input.placeholderSuggestions', { returnObjects: true })
  const defaultSuggestions = useMemo(() => {
    if (placeholderSuggestions && placeholderSuggestions.length > 0)
      return placeholderSuggestions
    if (Array.isArray(tSuggestions) && tSuggestions.length > 0)
      return tSuggestions as string[]
    return [
      'Lên chiến dịch nuôi kênh tự động nhiều tháng, chuẩn bị sẵn bài đăng cả quý...',
      'Đăng bài đồng loạt lên Facebook, TikTok, Instagram và tự động kéo tương tác...',
      'Săn video triệu view của đối thủ và viết kịch bản bắt trend mới nhất...',
      'Tự động tạo video ngắn hoàn chỉnh có giọng đọc AI truyền cảm và phụ đề...',
      'Lên lịch bài đăng nhiều tuần, nhiều tháng liên tục không lo cạn ý tưởng...',
      'Bóc tách bình luận đối thủ để tìm nhu cầu và câu hỏi của khách hàng...',
    ]
  }, [placeholderSuggestions, tSuggestions])

  const animatedPlaceholder = useTypewriterPlaceholder(
    defaultSuggestions,
    placeholder || 'Nhập câu lệnh để giao việc cho AI Agent...',
    !value,
  )

  const menuOptions: IChatMenuOption[] = [
    {
      id: 'upload',
      label: t('input.upload') || 'Tải tệp tin / Hình ảnh',
      icon: Paperclip,
      isUpload: true,
    },
    {
      id: 'auto_post',
      label: t('suggestions.autoPost'),
      icon: Rocket,
      tagColorClass: 'bg-white/10 border-white/20 text-white',
      promptPrefix: t('suggestions.autoPostPrompt'),
    },
    {
      id: 'campaign',
      label: t('suggestions.campaign'),
      icon: Sparkles,
      tagColorClass: 'bg-white/10 border-white/20 text-white',
      promptPrefix: t('suggestions.campaignPrompt'),
    },
    {
      id: 'crawl',
      label: t('suggestions.crawlTranslate'),
      icon: Globe,
      tagColorClass: 'bg-white/10 border-white/20 text-white',
      promptPrefix: t('suggestions.crawlTranslatePrompt'),
    },
    {
      id: 'crawl_comments',
      label: 'Bóc comment đối thủ',
      icon: MessageSquare,
      tagColorClass: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400',
      promptPrefix: 'Bóc tách bình luận dưới bài viết này để tìm nỗi đau và thắc mắc của khách hàng: ',
    },
    {
      id: 'subtitles',
      label: t('suggestions.subtitles'),
      icon: Captions,
      tagColorClass: 'bg-white/10 border-white/20 text-white',
      promptPrefix: t('suggestions.subtitlesPrompt'),
    },
    {
      id: 'voiceover',
      label: t('suggestions.voiceover'),
      icon: AudioWaveform,
      tagColorClass: 'bg-white/10 border-white/20 text-white',
      promptPrefix: t('suggestions.voiceoverPrompt'),
    },
  ]

  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const plusButtonRef = useRef<HTMLButtonElement>(null)
  const [showMenu, setShowMenu] = useState(false)
  const [menuPosition, setMenuPosition] = useState<'top' | 'bottom'>('bottom')
  const [selectedTag, setSelectedTag] = useState<IChatMenuOption | null>(null)
  const [isRecording, setIsRecording] = useState(false)
  const recognitionRef = useRef<any>(null)

  // Real-time Audio Analyzer for speech recording visualizer
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const baseValueRef = useRef<string>('')
  const [audioLevels, setAudioLevels] = useState<number[]>(Array.from({ length: 28 }, () => 4))

  const startAudioAnalyzer = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
      mediaStreamRef.current = stream

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
      const audioCtx = new AudioCtx()
      audioContextRef.current = audioCtx

      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.78
      analyserRef.current = analyser

      const source = audioCtx.createMediaStreamSource(stream)
      source.connect(analyser)

      const freqData = new Uint8Array(analyser.frequencyBinCount)
      const BARS_COUNT = 28
      const center = (BARS_COUNT - 1) / 2

      const updateVolume = () => {
        if (!analyserRef.current)
          return

        analyserRef.current.getByteFrequencyData(freqData)

        // Calculate vocal range energy (bins 1 to 24 in 128 bins covering ~187Hz to ~4500Hz)
        let vocalSum = 0
        const vocalBins = Math.min(24, freqData.length)
        for (let b = 1; b < vocalBins; b++) {
          vocalSum += freqData[b]
        }
        const vocalAvg = vocalSum / (vocalBins - 1)
        const vocalEnergy = vocalAvg / 255

        const time = performance.now()

        const levels = Array.from({ length: BARS_COUNT }, (_, i) => {
          const normDist = Math.abs(i - center) / center // 0 at center, 1 at ends
          const gaussian = Math.exp(-normDist * normDist * 2.2)

          // Center bars capture fundamental + vowels; outer bars capture higher formants
          const binIdx = Math.min(freqData.length - 1, Math.max(1, Math.floor(1 + (1 - normDist) * 12)))
          const binEnergy = (freqData[binIdx] || 0) / 255

          if (vocalEnergy > 0.04) {
            // Speaking: energetic responsive height with bell-curve symmetry
            const dynamicHeight = 4 + (binEnergy * 0.6 + vocalEnergy * 0.4) * gaussian * 30
            return Math.min(34, Math.max(4, Math.round(dynamicHeight)))
          }
          else {
            // Idle organic breathing wave
            const idleWave = Math.sin(time * 0.0035 + i * 0.28) * 1.5 + 1.5
            return Math.round(4 + idleWave * gaussian)
          }
        })

        setAudioLevels(levels)
        animationFrameRef.current = requestAnimationFrame(updateVolume)
      }

      updateVolume()
    }
    catch {
      setAudioLevels(Array.from({ length: 28 }, () => 4))
    }
  }

  const stopAudioAnalyzer = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop())
      mediaStreamRef.current = null
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close()
      audioContextRef.current = null
    }
    analyserRef.current = null
    setAudioLevels(Array.from({ length: 28 }, () => 4))
  }

  useEffect(() => {
    return () => {
      stopAudioAnalyzer()
    }
  }, [])

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop()
      stopAudioAnalyzer()
      setIsRecording(false)
      return
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      toast.error('Trình duyệt của bạn không hỗ trợ nhận diện giọng nói (Web Speech API).')
      return
    }

    try {
      baseValueRef.current = value || ''
      const recognition = new SpeechRecognition()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = 'vi-VN'

      recognition.onresult = (event: any) => {
        let sessionTranscript = ''
        for (let i = 0; i < event.results.length; i++) {
          sessionTranscript += event.results[i][0].transcript
        }
        const base = baseValueRef.current.trim()
        const text = sessionTranscript.trim()
        if (text) {
          onChange(base ? `${base} ${text}` : text)
        }
      }

      recognition.onerror = (err: any) => {
        if (err.error !== 'no-speech') {
          toast.error(`Lỗi ghi âm: ${err.error || 'Vui lòng thử lại'}`)
        }
        stopAudioAnalyzer()
        setIsRecording(false)
      }

      recognition.onend = () => {
        stopAudioAnalyzer()
        setIsRecording(false)
      }

      recognition.start()
      recognitionRef.current = recognition
      void startAudioAnalyzer()
      setIsRecording(true)
    }
    catch {
      toast.error('Không thể kích hoạt micro thu âm.')
      stopAudioAnalyzer()
      setIsRecording(false)
    }
  }

  const currentLength = value.length
  const isOverLimit = currentLength > maxLength

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node) && !plusButtonRef.current?.contains(e.target as Node)) {
        setShowMenu(false)
      }
    }
    if (showMenu) {
      if (plusButtonRef.current) {
        const rect = plusButtonRef.current.getBoundingClientRect()
        const spaceBelow = window.innerHeight - rect.bottom
        if (spaceBelow < 340 && rect.top > 340) {
          setMenuPosition('top')
        }
        else {
          setMenuPosition('bottom')
        }
      }
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showMenu])

  useEffect(() => {
    if (!textareaRef.current)
      return

    textareaRef.current.style.height = 'auto'
    const scrollHeight = textareaRef.current.scrollHeight
    const isDesktop = typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches
    const minHeight = isChatPage ? 40 : (isDesktop ? 20 : 24)
    const maxHeight = isChatPage ? 240 : (isDesktop ? 64 : 120)
    const targetHeight = Math.max(minHeight, Math.min(scrollHeight, maxHeight))
    textareaRef.current.style.height = `${targetHeight}px`
  }, [value, mode, isChatPage])

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items
    if (!items || !onMediasChange)
      return

    const imageFiles: File[] = []
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) {
          imageFiles.push(file)
        }
      }
    }

    if (imageFiles.length > 0) {
      e.preventDefault()
      const token = useUserStore.getState().token
      if (!token) {
        toast.error(t('media.loginRequiredForImage'))
        navigateToLogin()
        return
      }
      const remaining = Math.max(0, maxMediaCount - medias.length)
      if (remaining <= 0)
        return

      const dataTransfer = new DataTransfer()
      const filesToUpload = imageFiles.slice(0, remaining)
      filesToUpload.forEach(file => dataTransfer.items.add(file))
      onMediasChange(dataTransfer.files)
    }
  }

  const handleSendRequest = () => {
    if (selectedTag && selectedTag.promptPrefix) {
      const fullText = value.startsWith(selectedTag.promptPrefix)
        ? value
        : `${selectedTag.promptPrefix}${value}`
      onChange(fullText)
    }
    setTimeout(() => {
      onSend()
      setSelectedTag(null)
    }, 0)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (!disabled && !isGenerating && !isUploading && canSend) {
        handleSendRequest()
      }
    }
  }

  const handleButtonClick = () => {
    if (isGenerating) {
      onStop?.()
    }
    else if (canSend) {
      handleSendRequest()
    }
  }

  const handleSelectOption = (option: IChatMenuOption) => {
    setShowMenu(false)
    if (option.isUpload) {
      handleTriggerUpload()
      return
    }
    setSelectedTag(option)
    if (option.promptPrefix) {
      onChange(option.promptPrefix)
    }
    setTimeout(() => {
      textareaRef.current?.focus()
    }, 50)
  }

  const handleTriggerUpload = () => {
    setShowMenu(false)
    const token = useUserStore.getState().token
    if (!token) {
      toast.error(t('media.loginRequiredForUpload'))
      navigateToLogin()
      return
    }
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0 && onMediasChange) {
      const token = useUserStore.getState().token
      if (!token) {
        toast.error(t('media.loginRequiredForUpload'))
        navigateToLogin()
        if (fileInputRef.current)
          fileInputRef.current.value = ''
        return
      }
      onMediasChange(files)
    }
    if (fileInputRef.current)
      fileInputRef.current.value = ''
  }

  const hasContent = Boolean(value.trim()) || medias.length > 0 || Boolean(selectedTag)
  const canSend = !disabled && !isUploading && !isGenerating && hasContent

  return (
    <div
      id="chat-input-card"
      className={cn(
        'w-full mx-auto',
        isChatPage
          ? 'max-w-full'
          : mode === 'large'
            ? 'md:max-w-3xl lg:max-w-4xl'
            : 'md:max-w-2xl',
        className,
      )}
    >
      {/* Hidden File Input for Menu Upload trigger */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="*/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Nội dung input */}
      {(() => {
        const inputBody = (
          <div className="flex items-stretch">
            <div className="flex-1 flex flex-col justify-between min-w-0 gap-2">
              {/* Middle Prompt Input Row */}
              <div className="px-1.5 py-0.5">
                {isRecording ? (
                  <div className="w-full h-20 sm:h-22 flex flex-col items-center justify-center select-none px-2 relative">
                    {/* Fixed-Height Waveform Center Track */}
                    <div className="h-10 flex items-center justify-center gap-1 sm:gap-1.5 w-full max-w-md">
                      {audioLevels.map((h, i) => (
                        <span
                          key={i}
                          className="w-1 sm:w-1.5 rounded-full bg-gradient-to-t from-emerald-500 via-teal-400 to-cyan-300 transition-[height] duration-75 shrink-0 shadow-[0_0_6px_rgba(45,212,191,0.25)]"
                          style={{ height: `${h}px` }}
                        />
                      ))}
                    </div>

                    {/* Centered Transcript / Listening Indicator */}
                    <div className="h-6 flex items-center justify-center max-w-full sm:max-w-md px-3 mt-1">
                      {value ? (
                        <p className={cn(
                          'text-xs max-w-full truncate font-medium flex items-center gap-1.5 rounded-full px-3 py-0.5 shadow-xs',
                          isChatPage
                            ? 'text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700'
                            : 'text-zinc-300 bg-white/[0.05] border border-white/10'
                        )}>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                          <span className="truncate">{value}</span>
                        </p>
                      ) : (
                        <div className={cn(
                          'flex items-center gap-2 text-xs rounded-full px-3 py-0.5',
                          isChatPage
                            ? 'text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/80'
                            : 'text-white/50 bg-white/[0.03] border border-white/[0.06]'
                        )}>
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping shrink-0" />
                          <span>Đang lắng nghe giọng nói... Nói vào micro</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <textarea
                    ref={textareaRef}
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onPaste={handlePaste}
                    placeholder={animatedPlaceholder}
                    disabled={disabled || isGenerating}
                    rows={1}
                    spellCheck={false}
                    className={cn(
                      'chat-input-textarea w-full bg-transparent focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 focus:border-none focus:bg-transparent shadow-none tracking-normal resize-none border-none',
                      isChatPage
                        ? 'text-[15px] leading-relaxed text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 px-2 pt-1 pb-1 min-h-[40px] max-h-[240px]'
                        : 'text-[14px] md:text-[13.5px] leading-relaxed md:leading-normal text-zinc-900 dark:text-white/90 placeholder:text-zinc-400 dark:placeholder:text-white/45 px-1.5 py-0.5 min-h-[16px] md:min-h-[20px] max-h-[85px] md:max-h-[64px] truncate placeholder:truncate placeholder:whitespace-nowrap placeholder:overflow-hidden placeholder:text-ellipsis',
                      'disabled:opacity-50 disabled:cursor-not-allowed',
                    )}
                  />
                )}
              </div>

              {/* Bottom Controls Row */}
              <div className="flex items-center justify-between gap-2 pt-1 sm:pt-1 md:pt-0.5">
                {/* Left: Media & Attachments + Features Menu */}
                <div className="flex items-center gap-2">
                  <div className="relative z-20">
                    <button
                      ref={plusButtonRef}
                      type="button"
                      onClick={() => setShowMenu(prev => !prev)}
                      disabled={disabled || isGenerating}
                      className={cn(
                        'flex items-center justify-center rounded-full transition-all cursor-pointer border shadow-none shrink-0',
                        isChatPage
                          ? showMenu
                            ? 'w-9 h-9 bg-zinc-900 text-white border-zinc-900 rotate-45 dark:bg-white dark:text-zinc-900'
                            : 'w-9 h-9 bg-transparent hover:bg-zinc-100 dark:hover:bg-white/10 text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white border-transparent'
                          : showMenu
                            ? 'w-9 h-9 sm:w-9 sm:h-9 md:w-8.5 md:h-8.5 bg-zinc-900 text-white border-zinc-900 rotate-45 dark:bg-white/20 dark:text-white dark:border-white/25'
                            : 'w-9 h-9 sm:w-9 sm:h-9 md:w-8.5 md:h-8.5 bg-zinc-100/90 hover:bg-zinc-200/90 text-zinc-600 hover:text-zinc-900 border-zinc-200/90 dark:bg-white/[0.05] dark:hover:bg-white/[0.1] dark:text-white/70 dark:hover:text-white dark:border-white/[0.08]',
                      )}
                      title="Tải tệp & Menu tính năng"
                    >
                      <Plus className="w-5 h-5 stroke-[2]" />
                    </button>

                    {/* Dropdown Menu */}
                    {showMenu && (
                      <div
                        ref={menuRef}
                        className={cn(
                          'absolute left-0 w-72 rounded-[20px] p-1.5 shadow-2xl z-50 animate-in fade-in duration-200 space-y-0.5',
                          isChatPage
                            ? 'border border-zinc-200 bg-white text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white shadow-xl'
                            : 'border border-zinc-200/90 bg-white/98 text-zinc-900 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/95 dark:text-white',
                          menuPosition === 'top'
                            ? 'bottom-full mb-2 slide-in-from-bottom-2'
                            : 'top-full mt-2 slide-in-from-top-2',
                        )}
                      >
                        {menuOptions.map(opt => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleSelectOption(opt)}
                            className={cn(
                              'flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors text-left outline-none focus:outline-none border-none bg-transparent',
                              isChatPage
                                ? 'text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800'
                                : 'text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-white/10',
                            )}
                          >
                            <opt.icon className={cn('w-4 h-4 shrink-0', isChatPage ? 'text-zinc-600 dark:text-zinc-300' : 'text-zinc-700 dark:text-white')} />
                            <span className="text-xs sm:text-sm font-medium">{opt.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Active Prompt Tag Chip */}
                  {selectedTag && (
                    <div className={cn(
                      'group/tag relative flex items-center px-3 h-8.5 md:h-8 rounded-full border text-xs sm:text-[13px] shadow-none transition-all duration-300 shrink-0 select-none overflow-hidden',
                      selectedTag.tagColorClass,
                    )}
                    >
                      <div className="flex items-center gap-1.5">
                        <selectedTag.icon className={cn('w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0', selectedTag.iconColorClass)} />
                        <span className="leading-none">{selectedTag.label}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTag(null)
                          onChange('')
                        }}
                        className="flex items-center justify-center p-0.5 rounded-full hover:bg-zinc-200 dark:hover:bg-white/20 cursor-pointer border-none bg-transparent ml-1.5"
                        title="Xóa tag"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {isOverLimit && (
                    <div className="text-xs text-red-500 dark:text-red-400">
                      {currentLength}
                      /
                      {maxLength}
                    </div>
                  )}
                </div>

                {/* Right: Recording & Generate/Send Button */}
                <div className="flex items-center gap-2">
                  {/* Mic Voice Button */}
                  <button
                    type="button"
                    onClick={toggleRecording}
                    disabled={disabled || isGenerating}
                    className={cn(
                      'flex items-center justify-center rounded-full transition-all cursor-pointer relative shadow-none shrink-0',
                      isRecording
                        ? 'w-9 h-9 bg-red-500/10 text-red-600 border border-red-500/40 ring-2 ring-red-500/20'
                        : isChatPage
                          ? 'w-9 h-9 bg-transparent hover:bg-zinc-100 dark:hover:bg-white/10 text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white border border-transparent'
                          : 'w-9 h-9 sm:w-9 sm:h-9 md:w-8.5 md:h-8.5 bg-zinc-100/90 hover:bg-zinc-200/90 text-zinc-600 hover:text-zinc-900 border-zinc-200/90 dark:bg-white/[0.05] dark:hover:bg-white/[0.1] dark:text-white/70 dark:hover:text-white dark:border-white/[0.08]',
                    )}
                    title={isRecording ? 'Dừng ghi âm giọng nói' : 'Ghi âm giọng nói (Speech-to-Text)'}
                  >
                    {isRecording ? (
                      <Square className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Mic className="w-4.5 h-4.5 stroke-[2]" />
                    )}
                  </button>

                  {/* Generate / Send Button */}
                  <button
                    type="button"
                    onClick={handleButtonClick}
                    disabled={!isGenerating && !canSend}
                    className={cn(
                      'flex items-center justify-center rounded-full transition-all duration-200 cursor-pointer select-none shrink-0',
                      isGenerating
                        ? 'w-9 h-9 bg-red-500 hover:bg-red-600 text-white shadow-xs'
                        : !canSend
                          ? isChatPage
                            ? 'w-9 h-9 bg-zinc-100 text-zinc-400 dark:bg-white/[0.07] dark:text-zinc-600 cursor-not-allowed border border-transparent'
                            : 'px-4 sm:px-4 md:px-3.5 h-9 sm:h-9 md:h-8.5 rounded-full text-xs sm:text-[13px] md:text-xs font-medium bg-zinc-100 text-zinc-400 border border-zinc-200 cursor-not-allowed dark:bg-white/[0.08] dark:text-white/30 dark:border-white/[0.06]'
                          : isChatPage
                            ? 'w-9 h-9 bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-zinc-950 hover:scale-[1.03] active:scale-[0.96] shadow-sm'
                            : 'px-4 sm:px-4 md:px-3.5 h-9 sm:h-9 md:h-8.5 rounded-full text-xs sm:text-[13px] md:text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-800 hover:scale-[1.02] active:scale-[0.98] dark:bg-white/20 dark:hover:bg-white/30 dark:text-white dark:border-white/[0.15]',
                    )}
                    title={isGenerating ? 'Dừng' : 'Gửi'}
                  >
                    {isGenerating ? (
                      <Square className="w-3.5 h-3.5 fill-current" />
                    ) : isUploading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isChatPage ? (
                      <ArrowUp className="w-5 h-5 stroke-[2.5]" />
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 sm:w-4 sm:h-4 md:w-3.5 md:h-3.5" />
                        <span>Gửi</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )

        const mediaSection = medias.length > 0 && (
          <div className="mb-2">
            <MediaUpload
              medias={medias}
              isUploading={isUploading}
              disabled={disabled || isGenerating}
              onFilesChange={onMediasChange}
              onRemove={onMediaRemove}
              onMediaUpdate={onMediaUpdate}
              maxCount={maxMediaCount}
              showUploadButton={false}
            />
          </div>
        )

        // Khi ở trang /chat: Hiển thị composer hiện đại chuẩn Grok/ChatGPT phong cách tối giản thanh lịch
        if (isChatPage) {
          return (
            <div className="w-full rounded-[24px] bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-[0_4px_20px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.35)] focus-within:border-zinc-400 dark:focus-within:border-zinc-700 focus-within:shadow-[0_6px_24px_rgba(0,0,0,0.08)] dark:focus-within:shadow-[0_6px_30px_rgba(0,0,0,0.45)] transition-all duration-200 p-2 sm:p-2.5">
              {mediaSection}
              {inputBody}
            </div>
          )
        }

        // Khi ở trang chủ / chế độ banner lớn: giữ hiệu ứng Glass thấu kính quang học
        return (
          <Glass
            borderGlow
            className="p-3 pt-4"
          >
            {mediaSection}
            {inputBody}
          </Glass>
        )
      })()}
    </div>
  )
}

export default ChatInput
