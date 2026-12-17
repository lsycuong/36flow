'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Layers,
  MessageSquare,
  Sparkles,
  Target,
  Wand2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/utils/className'

export interface AutoReplySettings {
  globalTone: string
  customPrompt?: string
  platformTones: Record<string, string>
  maxReplies?: number
  brandId?: string
}

export interface AutoReplyConfigModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialSettings?: AutoReplySettings
  onSave: (settings: AutoReplySettings) => void
}

export interface ToneOption {
  value: string
  label: string
  desc: string
  prompt: string
}

export const TONE_OPTIONS: ToneOption[] = [
  {
    value: 'friendly',
    label: 'Thân thiện & Lịch sự',
    desc: 'Âm sắc ấm áp, lịch sự, nhiệt tình hỗ trợ và tạo thiện cảm tối đa.',
    prompt: 'Trả lời với phong cách thân thiện, lễ phép, dùng xưng hô gần gũi và hỗ trợ khách hàng hết mình.',
  },
  {
    value: 'professional',
    label: 'Chuyên nghiệp & Chuẩn mực',
    desc: 'Trang trọng, chuẩn xác, cô đọng và đáng tin cậy.',
    prompt: 'Trả lời với phong cách chuyên nghiệp, điềm đạm, câu từ chuẩn mực và cung cấp thông tin chính xác.',
  },
  {
    value: 'sales',
    label: 'Tư vấn Bán hàng & Chốt đơn',
    desc: 'Kích thích nhu cầu, nhấn mạnh ưu đãi và khéo léo điều hướng vào inbox/hotline.',
    prompt: 'Trả lời tập trung tư vấn giải pháp, gợi mở lợi ích sản phẩm, thúc đẩy hành động mua hàng và hướng dẫn khách nhắn tin riêng.',
  },
  {
    value: 'humorous',
    label: 'Hài hước & Gần gũi',
    desc: 'Hóm hỉnh, bắt trend, tăng tương tác tự nhiên và gắn kết cộng đồng.',
    prompt: 'Trả lời vui vẻ, hóm hỉnh, ngôn ngữ tự nhiên và tạo không khí thoải mái.',
  },
  {
    value: 'concise',
    label: 'Ngắn gọn & Súc tích',
    desc: 'Trực diện, đi thẳng vào câu trả lời, không rườm rà.',
    prompt: 'Trả lời cực kỳ ngắn gọn, trực diện, không dài dòng nhưng vẫn đầy đủ ý cần giải đáp.',
  },
  {
    value: 'custom',
    label: 'Tùy chỉnh Persona',
    desc: 'Tự định nghĩa toàn bộ cá tính và kịch bản trả lời chuyên biệt của bạn.',
    prompt: '',
  },
]

export const PLATFORMS_FOR_TONE = [
  { id: 'facebook', name: 'Facebook', badge: 'FB' },
  { id: 'instagram', name: 'Instagram', badge: 'IG' },
  { id: 'tiktok', name: 'TikTok', badge: 'TT' },
  { id: 'youtube', name: 'YouTube', badge: 'YT' },
  { id: 'twitter', name: 'X (Twitter)', badge: 'X' },
  { id: 'threads', name: 'Threads', badge: 'TH' },
]

export function AutoReplyConfigModal({
  open,
  onOpenChange,
  initialSettings,
  onSave,
}: AutoReplyConfigModalProps) {
  const [globalTone, setGlobalTone] = useState<string>('friendly')
  const [customPrompt, setCustomPrompt] = useState<string>('')
  const [platformTones, setPlatformTones] = useState<Record<string, string>>({})
  const [showPlatformOverrides, setShowPlatformOverrides] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Sync state once when opened
  useEffect(() => {
    if (open) {
      setGlobalTone(initialSettings?.globalTone || 'friendly')
      setCustomPrompt(initialSettings?.customPrompt || '')
      setPlatformTones(initialSettings?.platformTones || {})
    }
  }, [open]) // Intentionally omit initialSettings to prevent re-render loops

  // Handle ESC key to close
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onOpenChange])

  if (!mounted || !open) return null

  const handlePlatformToneChange = (platformId: string, toneValue: string) => {
    setPlatformTones(prev => ({
      ...prev,
      [platformId]: toneValue,
    }))
  }

  const handleSave = () => {
    onSave({
      globalTone,
      customPrompt,
      platformTones,
      maxReplies: initialSettings?.maxReplies,
      brandId: initialSettings?.brandId,
    })
    onOpenChange(false)
  }

  const selectedToneObj = TONE_OPTIONS.find(t => t.value === globalTone) || TONE_OPTIONS[0]

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="relative w-full max-w-xl bg-card border border-border/80 shadow-2xl rounded-2xl overflow-hidden flex flex-col max-h-[90vh] text-foreground"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/60 bg-muted/20">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight text-foreground">
                Phong Cách & Kịch Bản AI Trả Lời (Tone AI)
              </h3>
              <p className="text-xs text-muted-foreground">
                Định hình giọng văn phản hồi tự nhiên, khéo léo lồng ghép mục tiêu chuyển đổi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Section 1: Tone Selection Grid */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                1. Chọn Phong Cách Phản Hồi (Tone of Voice)
              </Label>
              <span className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400">
                {selectedToneObj.label}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TONE_OPTIONS.map(opt => {
                const isSelected = globalTone === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setGlobalTone(opt.value)}
                    className={cn(
                      'text-left p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-1',
                      isSelected
                        ? 'border-cyan-500 bg-cyan-500/10 shadow-xs ring-1 ring-cyan-500/30'
                        : 'border-border/70 bg-card hover:bg-muted/40 hover:border-border text-muted-foreground',
                    )}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className={cn('text-xs font-semibold', isSelected ? 'text-foreground' : 'text-foreground/90')}>
                        {opt.label}
                      </span>
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-cyan-500 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-muted-foreground/80 leading-relaxed line-clamp-2">
                      {opt.desc}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Section 2: Conversion Script / CTA */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-cyan-500" />
                <span>2. Kịch Bản Mục Tiêu Chuyển Đổi / Call To Action (CTA)</span>
              </Label>
              <span className="text-[10px] text-muted-foreground">Tùy chọn</span>
            </div>

            <Textarea
              placeholder={
                globalTone === 'custom'
                  ? 'Nhập hướng dẫn chi tiết cho AI. VD: Bạn là nhân viên CSKH của thương hiệu X. Khi khách hỏi giá, hãy chào thân thiện và mời khách check inbox để nhận bảng giá kèm voucher 50k...'
                  : 'Ví dụ: Mời khách nhắn tin riêng để nhận tư vấn size, để lại SĐT nhận ưu đãi 20%, hoặc tham gia nhóm Zalo chăm sóc khách hàng...'
              }
              value={customPrompt}
              onChange={e => setCustomPrompt(e.target.value)}
              className="h-24 bg-background border-border/80 text-xs resize-none placeholder:text-muted-foreground/50 focus-visible:ring-1 focus-visible:ring-cyan-500"
            />
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              AI sẽ tự động đọc ngữ cảnh bài viết và khéo léo lồng ghép CTA này vào cuối câu trả lời một cách tự nhiên nhất.
            </p>
          </div>

          {/* Section 3: Platform Overrides (Collapsible) */}
          <div className="border border-border/60 rounded-xl overflow-hidden bg-muted/10">
            <button
              type="button"
              onClick={() => setShowPlatformOverrides(!showPlatformOverrides)}
              className="w-full flex items-center justify-between px-4 py-3 text-xs font-semibold text-foreground hover:bg-muted/30 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Tùy Chỉnh Phong Cách Riêng Cho Từng Kênh Mạng Xã Hội</span>
              </div>
              <ChevronDown
                className={cn('w-4 h-4 text-muted-foreground transition-transform', showPlatformOverrides && 'rotate-180')}
              />
            </button>

            {showPlatformOverrides && (
              <div className="p-4 pt-1 space-y-2.5 border-t border-border/40">
                <p className="text-[11px] text-muted-foreground">
                  Nếu không chọn, kênh sẽ tự động áp dụng Tone chung ({selectedToneObj.label}).
                </p>
                <div className="space-y-2">
                  {PLATFORMS_FOR_TONE.map(p => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-background border border-border/60 gap-3"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-muted text-muted-foreground">
                          {p.badge}
                        </span>
                        <span className="text-xs font-medium text-foreground">{p.name}</span>
                      </div>
                      <select
                        value={platformTones[p.id] || 'default'}
                        onChange={e =>
                          handlePlatformToneChange(p.id, e.target.value === 'default' ? '' : e.target.value)
                        }
                        className="h-8 px-2.5 text-xs bg-muted/40 border border-border/70 rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer font-medium"
                      >
                        <option value="default">Theo Tone chung</option>
                        {TONE_OPTIONS.filter(o => o.value !== 'custom').map(opt => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-3.5 border-t border-border/60 bg-muted/10">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-9 px-4 text-xs cursor-pointer"
          >
            Hủy
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            className="h-9 px-5 text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white gap-1.5 shadow-sm cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Lưu Thiết Lập</span>
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
