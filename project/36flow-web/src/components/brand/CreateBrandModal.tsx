/**
 * CreateBrandModal — Thiết lập & Quản lý Nhận diện Thương hiệu
 * Phong cách Zinc Cinematic tối giản, sang trọng, tinh gọn, loại bỏ hoàn toàn AI-slop
 */

'use client'

import { forwardRef, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Building2,
  Check,
  Globe,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  Palette,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  X,
} from 'lucide-react'
import type { BrandVo } from '@/api/brand/brand.types'
import { apiCreateBrand, apiUpdateBrand } from '@/api/brand/brand.api'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { loadBrandsIntoStore } from '@/store/brand'
import { cn } from '@/utils/className'
import { toast } from '@/utils/ui/toast'

export interface CreateBrandModalProps {
  open: boolean
  editing?: BrandVo | null
  defaultIsDefault?: boolean
  onClose: () => void
  onSuccess?: (savedBrand?: BrandVo) => void
}

interface FormState {
  name: string
  tagline: string
  description: string
  websiteUrl: string
  logoUrl: string
  toneOfVoice: string
  targetAudience: string
  colors: string[]
  allowedWords: string[]
  prohibitedWords: string[]
  isDefault: boolean
}

const INITIAL_STATE: FormState = {
  name: '',
  tagline: '',
  description: '',
  websiteUrl: '',
  logoUrl: '',
  toneOfVoice: 'Thân thiện, lịch sự và chuyên nghiệp',
  targetAudience: '',
  colors: ['#3b82f6', '#10b981'],
  allowedWords: [],
  prohibitedWords: [],
  isDefault: false,
}

const TONE_PRESETS = [
  'Thân thiện, lịch sự và chuyên nghiệp',
  'Trẻ trung, bắt trend, năng động (Gen Z)',
  'Chuyên gia uy tín, trang trọng, cô đọng',
  'Tư vấn bán hàng, kích thích hành động & chốt đơn',
  'Sang trọng, tinh tế, đẳng cấp',
]

const COLOR_PRESETS = [
  '#000000', '#2563eb', '#0d9488', '#059669',
  '#d97706', '#dc2626', '#7c3aed', '#db2777',
]

export const CreateBrandModal = forwardRef<HTMLDivElement, CreateBrandModalProps>(function CreateBrandModal(
  { open, editing, defaultIsDefault = false, onClose, onSuccess },
  _ref,
) {
  const [activeTab, setActiveTab] = useState<'general' | 'ai'>('general')
  const [form, setForm] = useState<FormState>(INITIAL_STATE)
  const [loading, setLoading] = useState(false)
  const [allowedInput, setAllowedInput] = useState('')
  const [prohibitedInput, setProhibitedInput] = useState('')

  useEffect(() => {
    if (editing) {
      setForm({
        name: editing.name || '',
        tagline: editing.tagline || '',
        description: editing.description || '',
        websiteUrl: editing.websiteUrl || '',
        logoUrl: editing.logoUrl || '',
        toneOfVoice: editing.toneOfVoice || INITIAL_STATE.toneOfVoice,
        targetAudience: editing.targetAudience || '',
        colors: editing.colors && editing.colors.length > 0 ? editing.colors : INITIAL_STATE.colors,
        allowedWords: editing.allowedWords || [],
        prohibitedWords: editing.prohibitedWords || [],
        isDefault: Boolean(editing.isDefault),
      })
    } else {
      setForm({
        ...INITIAL_STATE,
        isDefault: defaultIsDefault,
      })
    }
    setActiveTab('general')
    setAllowedInput('')
    setProhibitedInput('')
  }, [editing, open, defaultIsDefault])

  if (!open) return null

  const handleAddAllowedWord = () => {
    const trimmed = allowedInput.trim().replace(/^,+|,+$/g, '')
    if (!trimmed) return
    const words = trimmed.split(/[,;\n]+/).map(w => w.trim()).filter(Boolean)
    setForm(prev => ({
      ...prev,
      allowedWords: Array.from(new Set([...prev.allowedWords, ...words])),
    }))
    setAllowedInput('')
  }

  const handleRemoveAllowedWord = (word: string) => {
    setForm(prev => ({
      ...prev,
      allowedWords: prev.allowedWords.filter(w => w !== word),
    }))
  }

  const handleAddProhibitedWord = () => {
    const trimmed = prohibitedInput.trim().replace(/^,+|,+$/g, '')
    if (!trimmed) return
    const words = trimmed.split(/[,;\n]+/).map(w => w.trim()).filter(Boolean)
    setForm(prev => ({
      ...prev,
      prohibitedWords: Array.from(new Set([...prev.prohibitedWords, ...words])),
    }))
    setProhibitedInput('')
  }

  const handleRemoveProhibitedWord = (word: string) => {
    setForm(prev => ({
      ...prev,
      prohibitedWords: prev.prohibitedWords.filter(w => w !== word),
    }))
  }

  const handleToggleColor = (color: string) => {
    setForm(prev => {
      const exists = prev.colors.includes(color)
      if (exists) {
        if (prev.colors.length <= 1) return prev
        return { ...prev, colors: prev.colors.filter(c => c !== color) }
      }
      return { ...prev, colors: [...prev.colors.slice(0, 3), color] }
    })
  }

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!form.name.trim()) {
      toast.error('Vui lòng nhập tên thương hiệu')
      setActiveTab('general')
      return
    }

    setLoading(true)
    try {
      const payload = {
        name: form.name.trim(),
        tagline: form.tagline.trim() || undefined,
        description: form.description.trim() || undefined,
        websiteUrl: form.websiteUrl.trim() || undefined,
        logoUrl: form.logoUrl.trim() || undefined,
        toneOfVoice: form.toneOfVoice.trim() || undefined,
        targetAudience: form.targetAudience.trim() || undefined,
        colors: form.colors,
        allowedWords: form.allowedWords,
        prohibitedWords: form.prohibitedWords,
        isDefault: form.isDefault,
      }

      let savedBrand: BrandVo
      if (editing?.id) {
        const res: any = await apiUpdateBrand(editing.id, payload)
        savedBrand = (res?.data || res) as BrandVo
        toast.success('Đã cập nhật thương hiệu')
      } else {
        const res: any = await apiCreateBrand(payload)
        savedBrand = (res?.data || res) as BrandVo
        toast.success('Đã tạo thương hiệu mới thành công')
      }

      await loadBrandsIntoStore()
      onSuccess?.(savedBrand)
      onClose()
    } catch (err: any) {
      toast.error(err?.message || 'Có lỗi xảy ra khi lưu thương hiệu')
    } finally {
      setLoading(false)
    }
  }

  const modalElement = (
    <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl border border-border bg-background text-foreground shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                {editing ? 'Chỉnh Sửa Thương Hiệu' : 'Tạo Thương Hiệu Mới'}
              </h2>
              <p className="text-xs text-muted-foreground">
                Định hình nhận diện và giọng văn để AI tạo nội dung đồng bộ.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-border px-6 pt-2 bg-muted/10 gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={cn(
              'pb-3 text-xs sm:text-sm font-semibold transition-all border-b-2 cursor-pointer flex items-center gap-2',
              activeTab === 'general'
                ? 'border-foreground text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            <Building2 className="w-4 h-4" />
            <span>1. Nhận diện cơ bản</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ai')}
            className={cn(
              'pb-3 text-xs sm:text-sm font-semibold transition-all border-b-2 cursor-pointer flex items-center gap-2',
              activeTab === 'ai'
                ? 'border-foreground text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>2. Giọng văn & Từ khóa AI</span>
          </button>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {activeTab === 'general' ? (
            <div className="space-y-4">
              {/* Row 1: Name & Tagline */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Tên Thương Hiệu <span className="text-rose-500">*</span></span>
                    <span className="text-[10px] text-muted-foreground">Bắt buộc</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="VD: 36Flow Studio, Solifyn..."
                    className="w-full h-10 px-3 text-sm bg-background border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Slogan / Khẩu hiệu
                  </label>
                  <input
                    type="text"
                    value={form.tagline}
                    onChange={e => setForm(prev => ({ ...prev, tagline: e.target.value }))}
                    placeholder="VD: Tự động hóa sáng tạo nội dung đỉnh cao"
                    className="w-full h-10 px-3 text-sm bg-background border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
                  />
                </div>
              </div>

              {/* Row 2: Website & Logo URL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Website hoặc Fanpage</span>
                  </label>
                  <input
                    type="url"
                    value={form.websiteUrl}
                    onChange={e => setForm(prev => ({ ...prev, websiteUrl: e.target.value }))}
                    placeholder="https://example.com"
                    className="w-full h-10 px-3 text-sm bg-background border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>URL Logo</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      value={form.logoUrl}
                      onChange={e => setForm(prev => ({ ...prev, logoUrl: e.target.value }))}
                      placeholder="https://.../logo.png"
                      className="w-full h-10 px-3 text-sm bg-background border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
                    />
                    {form.logoUrl && (
                      <div className="w-10 h-10 rounded-xl border border-border overflow-hidden shrink-0 bg-muted/30 flex items-center justify-center">
                        <img
                          src={form.logoUrl}
                          alt="preview"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            ;(e.target as HTMLElement).style.display = 'none'
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Mô tả sản phẩm & Lĩnh vực kinh doanh
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Mô tả tóm tắt về ngành nghề, sản phẩm dịch vụ cốt lõi và thế mạnh độc quyền để AI lồng ghép chính xác..."
                  className="w-full p-3 text-xs bg-background border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-primary text-foreground resize-none"
                />
              </div>

              {/* Color Palette */}
              <div className="space-y-2 pt-1">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Màu sắc nhận diện chủ đạo</span>
                  </span>
                  <span className="text-[10px] text-muted-foreground">Chọn tối đa 4 màu</span>
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {COLOR_PRESETS.map(color => {
                    const selected = form.colors.includes(color)
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => handleToggleColor(color)}
                        className={cn(
                          'w-7 h-7 rounded-full border transition-transform cursor-pointer relative flex items-center justify-center',
                          selected
                            ? 'ring-2 ring-primary ring-offset-2 scale-110 border-white'
                            : 'border-border/60 hover:scale-105',
                        )}
                        style={{ backgroundColor: color }}
                      >
                        {selected && <Check className="w-3.5 h-3.5 text-white drop-shadow-md" />}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Live Mini Preview */}
              <div className="mt-2 p-3.5 rounded-xl border border-border/70 bg-muted/30 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-sm shrink-0 overflow-hidden">
                    {form.logoUrl ? (
                      <img src={form.logoUrl} alt="logo" className="w-full h-full object-cover" />
                    ) : (
                      form.name.slice(0, 2).toUpperCase() || '36'
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-foreground truncate">
                        {form.name || 'Tên Thương Hiệu'}
                      </span>
                      {form.isDefault && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                          Mặc định
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {form.tagline || 'Khẩu hiệu của bạn sẽ hiển thị ở đây'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {form.colors.map(c => (
                    <span
                      key={c}
                      className="w-3 h-3 rounded-full border border-border"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Target Audience */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Khách hàng mục tiêu (Target Persona)</span>
                </label>
                <input
                  type="text"
                  value={form.targetAudience}
                  onChange={e => setForm(prev => ({ ...prev, targetAudience: e.target.value }))}
                  placeholder="VD: Nam & Nữ từ 22-35 tuổi, làm văn phòng, yêu thích công nghệ và lối sống tiện ích..."
                  className="w-full h-10 px-3 text-sm bg-background border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
                />
              </div>

              {/* Tone of Voice */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Phong cách & Giọng văn AI (Tone of Voice)</span>
                </label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {TONE_PRESETS.map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setForm(prev => ({ ...prev, toneOfVoice: preset }))}
                      className={cn(
                        'px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer border',
                        form.toneOfVoice === preset
                          ? 'bg-primary text-primary-foreground border-primary font-semibold'
                          : 'bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground border-border',
                      )}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={form.toneOfVoice}
                  onChange={e => setForm(prev => ({ ...prev, toneOfVoice: e.target.value }))}
                  placeholder="Hoặc tùy chỉnh giọng văn riêng..."
                  className="w-full h-9 px-3 text-xs bg-background border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-primary text-foreground mt-1"
                />
              </div>

              {/* Allowed Keywords */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <Check className="w-3.5 h-3.5" />
                    <span>Từ khóa ưu tiên (AI nên dùng nhiều)</span>
                  </span>
                  <span className="text-[10px] text-muted-foreground">Nhấn Enter hoặc Thêm</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={allowedInput}
                    onChange={e => setAllowedInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddAllowedWord()
                      }
                    }}
                    placeholder="VD: chính hãng, bảo hành 1 đổi 1, miễn phí ship..."
                    className="flex-1 h-9 px-3 text-xs bg-background border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 text-foreground"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddAllowedWord}
                    className="h-9 px-3 text-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Thêm
                  </Button>
                </div>
                {form.allowedWords.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    {form.allowedWords.map(word => (
                      <span
                        key={word}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                      >
                        {word}
                        <button
                          type="button"
                          onClick={() => handleRemoveAllowedWord(word)}
                          className="hover:text-foreground cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Prohibited Keywords */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                    <X className="w-3.5 h-3.5" />
                    <span>Từ khóa cấm kỵ (AI tuyệt đối tránh)</span>
                  </span>
                  <span className="text-[10px] text-muted-foreground">Nhấn Enter hoặc Thêm</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={prohibitedInput}
                    onChange={e => setProhibitedInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddProhibitedWord()
                      }
                    }}
                    placeholder="VD: rẻ tiền, hàng nhái, bảo đảm 100%, đối thủ A..."
                    className="flex-1 h-9 px-3 text-xs bg-background border border-border rounded-xl focus:outline-none focus:ring-1 focus:ring-rose-500 text-foreground"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddProhibitedWord}
                    className="h-9 px-3 text-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Thêm
                  </Button>
                </div>
                {form.prohibitedWords.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    {form.prohibitedWords.map(word => (
                      <span
                        key={word}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
                      >
                        {word}
                        <button
                          type="button"
                          onClick={() => handleRemoveProhibitedWord(word)}
                          className="hover:text-foreground cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Default Brand Toggle */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted/20">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    <span>Đặt làm Thương hiệu mặc định</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Tự động ưu tiên áp dụng thương hiệu này cho tất cả bài viết và bot phản hồi mới.
                  </p>
                </div>
                <Switch
                  checked={form.isDefault}
                  onCheckedChange={checked => setForm(prev => ({ ...prev, isDefault: checked }))}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-border bg-muted/20 flex items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground hidden sm:flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Đồng bộ tự động vào kho Brand DNA của bạn</span>
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-9 px-4 text-xs cursor-pointer border-border text-foreground hover:bg-muted"
            >
              Hủy
            </Button>
            <Button
              type="button"
              onClick={() => handleSubmit()}
              disabled={loading || !form.name.trim()}
              className="h-9 px-5 text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 cursor-pointer gap-1.5"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{editing ? 'Cập Nhật Thương Hiệu' : 'Lưu Thương Hiệu'}</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )

  return typeof window !== 'undefined' ? createPortal(modalElement, document.body) : null
})
