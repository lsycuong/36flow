/**
 * PublishAutoReplyControl
 * Component cấu hình Auto Rep Comment AI trong Modal Đăng Bài (Publish Dialog).
 * Cho phép người dùng bật/tắt, chọn hạn mức ngân sách và thiết lập Brand DNA cho Auto Rep Comment AI.
 * Đơn giá: 50 credits (= 50 VNĐ) / lượt reply thành công.
 * Thiết kế: Zinc Quiet Luxury, hiện đại, tinh gọn, không emoji rác.
 */

'use client'

import React, { useEffect, useState } from 'react'
import {
  Bot,
  Building2,
  HelpCircle,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react'
import type { PlatType } from '@/app/config/platConfig'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { AutoReplyConfigModal, type AutoReplySettings } from '@/components/AutoReplyConfigModal/AutoReplyConfigModal'
import { CreateBrandModal } from '@/components/brand/CreateBrandModal'
import { apiGetBrands } from '@/api/brand/brand.api'
import type { BrandVo } from '@/api/brand/brand.types'
import { cn } from '@/utils/className'

export interface PublishAutoReplySettings {
  enabled: boolean
  maxReplies: number
  tone: string
  customPrompt?: string
  brandId?: string
}

interface PublishAutoReplyControlProps {
  platType: PlatType
  value?: PublishAutoReplySettings
  onChange?: (settings: PublishAutoReplySettings) => void
  className?: string
}

const SUPPORTED_REPLY_PLATFORMS = [
  'facebook',
  'instagram',
  'youtube',
  'twitter',
  'threads',
  'linkedin',
]

export function isAutoReplySupportedPlatform(platType?: string | PlatType): boolean {
  if (!platType) return false
  const p = platType.toLowerCase()
  return SUPPORTED_REPLY_PLATFORMS.some(sp => p.includes(sp))
}

const BUDGET_PRESETS = [
  { count: 20, credits: 1000, label: '20 lượt (1.000 cr)' },
  { count: 50, credits: 2500, label: '50 lượt (2.500 cr)' },
  { count: 100, credits: 5000, label: '100 lượt (5.000 cr)' },
]

export function PublishAutoReplyControl({
  platType,
  value,
  onChange,
  className,
}: PublishAutoReplyControlProps) {
  if (!isAutoReplySupportedPlatform(platType)) {
    return null
  }

  const [modalOpen, setModalOpen] = useState(false)
  const [createBrandOpen, setCreateBrandOpen] = useState(false)
  const [brands, setBrands] = useState<BrandVo[]>([])
  const isEnabled = value?.enabled ?? false
  const maxReplies = value?.maxReplies ?? 20
  const tone = value?.tone ?? 'friendly'

  const loadBrands = () => {
    apiGetBrands()
      .then((res: any) => {
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
        setBrands(list)
      })
      .catch(() => {})
  }

  useEffect(() => {
    loadBrands()
  }, [])

  const handleBrandCreated = (savedBrand?: BrandVo) => {
    apiGetBrands()
      .then((res: any) => {
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
        setBrands(list)
        if (savedBrand?.id) {
          onChange?.({
            enabled: isEnabled,
            maxReplies,
            tone,
            customPrompt: value?.customPrompt,
            brandId: savedBrand.id,
          })
        }
      })
      .catch(() => {})
    setCreateBrandOpen(false)
  }

  const handleToggle = (checked: boolean) => {
    onChange?.({
      enabled: checked,
      maxReplies,
      tone,
      customPrompt: value?.customPrompt,
      brandId: value?.brandId,
    })
  }

  const handleSelectBudget = (count: number) => {
    onChange?.({
      enabled: isEnabled,
      maxReplies: count,
      tone,
      customPrompt: value?.customPrompt,
      brandId: value?.brandId,
    })
  }

  const handleSaveModal = (settings: AutoReplySettings) => {
    onChange?.({
      enabled: isEnabled,
      maxReplies,
      tone: settings.globalTone,
      customPrompt: settings.customPrompt,
      brandId: value?.brandId,
    })
  }

  return (
    <div
      className={cn(
        'rounded-xl border border-border/80 bg-card/60 backdrop-blur-sm p-3.5 space-y-3 transition-all',
        isEnabled && 'ring-1 ring-border border-foreground/30 shadow-2xs',
        className,
      )}
    >
      {/* ── Header Row ── */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-foreground/5 border border-border/80 flex items-center justify-center text-foreground shrink-0">
            <Bot className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-semibold text-foreground">
                Tự Động Trả Lời Bình Luận
              </span>
              <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-semibold bg-muted text-muted-foreground border border-border/60 font-mono">
                50 cr / reply
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground mt-0.5 truncate">
              <span>
                {isEnabled
                  ? `Đang bật · Hạn mức: ${maxReplies} lượt (~${(maxReplies * 50).toLocaleString('vi-VN')} credits)`
                  : 'Phản hồi bình luận khách hàng 24/7 theo ngữ cảnh bài viết'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isEnabled && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(true)}
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1 border-border/70 rounded-lg cursor-pointer"
              title="Cấu hình phong cách và kịch bản trả lời"
            >
              <Settings className="w-3 h-3" />
              <span>Tone AI</span>
            </Button>
          )}

          <Switch checked={isEnabled} onCheckedChange={handleToggle} />
        </div>
      </div>

      {/* ── Expanded Controls when Enabled ── */}
      {isEnabled && (
        <div className="pt-2 border-t border-border/60 space-y-3 animate-in fade-in-50 duration-200">
          {/* Budget Preset Selection */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium">Hạn mức ngân sách tối đa:</span>
              <span className="font-mono text-foreground font-semibold">
                {maxReplies} lượt ({(maxReplies * 50).toLocaleString('vi-VN')} cr)
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              {BUDGET_PRESETS.map(preset => (
                <button
                  key={preset.count}
                  type="button"
                  onClick={() => handleSelectBudget(preset.count)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer',
                    maxReplies === preset.count
                      ? 'bg-foreground text-background font-bold shadow-2xs'
                      : 'bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground border border-border/60',
                  )}
                >
                  {preset.label}
                </button>
              ))}

              <div className="flex items-center gap-1.5 ml-auto">
                <span className="text-[11px] text-muted-foreground">Tùy chỉnh:</span>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={maxReplies}
                  onChange={(e) => {
                    const count = Math.max(1, Number.parseInt(e.target.value, 10) || 1)
                    handleSelectBudget(count)
                  }}
                  className="w-18 px-2 py-0.5 text-xs font-mono font-semibold bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-foreground text-center"
                  placeholder="Lượt"
                />
                <span className="text-[11px] text-muted-foreground font-mono">lượt</span>
              </div>
            </div>
          </div>

          {/* Kịch bản & Mục tiêu chuyển đổi (CTA tùy chọn) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-foreground font-medium flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-foreground/70" />
                <span>Kịch bản & Mục tiêu chuyển đổi (CTA):</span>
              </span>
              <span className="text-[10px] text-muted-foreground font-mono">Tùy chọn</span>
            </div>
            <input
              type="text"
              value={value?.customPrompt || ''}
              onChange={e =>
                onChange?.({
                  enabled: isEnabled,
                  maxReplies,
                  tone,
                  brandId: value?.brandId,
                  customPrompt: e.target.value,
                })
              }
              placeholder="VD: Mời khách vào nhóm Zalo https://zalo.me/... hoặc để lại SĐT nhận báo giá ưu đãi"
              className="w-full px-3 py-1.5 text-xs bg-background border border-border rounded-lg placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-foreground text-foreground"
            />
          </div>

          {/* Nhận diện thương hiệu (Brand DNA) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-foreground font-medium flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-foreground/70" />
                <span>Nhận diện thương hiệu (Brand DNA):</span>
              </span>
              <button
                type="button"
                onClick={() => setCreateBrandOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground hover:underline font-medium cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Thêm Brand mới</span>
              </button>
            </div>

            {brands.length > 0 ? (
              <div className="flex items-center gap-2">
                <select
                  value={value?.brandId || ''}
                  onChange={e =>
                    onChange?.({
                      enabled: isEnabled,
                      maxReplies,
                      tone,
                      customPrompt: value?.customPrompt,
                      brandId: e.target.value || undefined,
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-foreground cursor-pointer"
                >
                  <option value="none">Không dùng Brand (Trả lời trung lập / Persona tác giả)</option>
                  <option value="">Dùng Brand mặc định của tài khoản</option>
                  {brands.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.tagline ? `— ${b.tagline}` : ''} {b.isDefault ? '(Mặc định)' : ''}
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCreateBrandOpen(true)}
                  className="h-7.5 px-2 text-xs shrink-0 gap-1 border-border text-foreground hover:bg-muted cursor-pointer rounded-lg"
                  title="Tạo thêm thương hiệu mới"
                >
                  <Plus className="w-3 h-3" />
                  <span className="hidden sm:inline">Tạo mới</span>
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-between p-2 rounded-lg bg-muted/30 border border-border text-xs">
                <span className="text-muted-foreground text-[11px]">Chưa có Brand nào được thiết lập</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCreateBrandOpen(true)}
                  className="h-6.5 px-2 text-xs gap-1 border-border text-foreground cursor-pointer rounded-md"
                >
                  <Plus className="w-3 h-3" />
                  <span>Tạo Brand DNA</span>
                </Button>
              </div>
            )}
          </div>

          {/* Context AI Hint */}
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground bg-muted/30 p-2.5 rounded-lg border border-border/50 leading-relaxed">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>
              AI tự động phân tích <strong>nội dung bài viết</strong> và áp dụng <strong>Brand DNA</strong> để phản hồi thông minh, linh hoạt lồng ghép kịch bản chuyển đổi của bạn.
            </span>
          </div>

          {/* Reassuring Footnote - Chú thích bảo vệ ngân sách & lọc tương tác ảo */}
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-card border border-border/70 text-xs text-muted-foreground leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold text-foreground flex items-center gap-1.5">
                <span>Cơ chế bảo vệ ngân sách & lọc tương tác ảo</span>
              </div>
              <p className="text-[11px] text-muted-foreground/90">
                AI sẽ tự động nhận diện và bỏ qua các bình luận spam hoặc tương tác ảo (hoàn toàn không tính phí). Chỉ phản hồi khách hàng tiềm năng thực tế để bảo toàn ngân sách.
              </p>
              <div className="text-[10px] text-muted-foreground/80 flex items-center gap-3 pt-0.5 flex-wrap font-mono">
                <span>• Đơn giá: 50 credits (= 50 VNĐ) / reply</span>
                <span>• Tự động tạm dừng khi đạt ngưỡng ngân sách</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tone Config Modal */}
      <AutoReplyConfigModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        initialSettings={{
          globalTone: tone,
          customPrompt: value?.customPrompt,
          platformTones: {},
          maxReplies,
          brandId: value?.brandId,
        }}
        onSave={handleSaveModal}
      />

      {/* Create Brand Modal */}
      <CreateBrandModal
        open={createBrandOpen}
        onClose={() => setCreateBrandOpen(false)}
        onSuccess={handleBrandCreated}
      />
    </div>
  )
}

export default PublishAutoReplyControl
