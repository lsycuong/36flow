'use client'

import type { BrandVo } from '@/api/brand/brand.types'
import { useEffect, useMemo, useState } from 'react'
import {
  Award,
  BarChart2,
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Filter,
  Globe,
  HelpCircle,
  Layers,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Square,
  Target,
  Trash2,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react'
import { useTransClient } from '@/app/i18n/client'
import AvatarPlat from '@/components/common/AvatarPlat'
import { PlatformIcon } from '@/components/common/PlatformIcon'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/utils/className'
import { toast } from '@/utils/ui/toast'
import { useBrandStore } from '@/store/brandStore'

export const DURATION_PRESETS = [3, 7, 10, 15] as const
export type DurationPreset = (typeof DURATION_PRESETS)[number] | 'custom'

const POSTS_PER_DAY_OPTIONS = [
  { value: 1, label: '1 bài / ngày', tag: 'Cố định 1' },
  { value: 2, label: '2 bài / ngày', tag: 'Cố định 2' },
  { value: 3, label: '3 bài / ngày', tag: 'Cố định 3' },
  { value: 12, label: '1–2 bài / ngày', tag: 'Ngẫu nhiên' },
  { value: 23, label: '2–3 bài / ngày', tag: 'Ngẫu nhiên' },
  { value: 0, label: '1–3 bài / ngày', tag: 'AI tự điều chỉnh' },
] as const

const OBJECTIVE_OPTIONS = [
  { value: 'ENGAGEMENT', labelKey: 'modal.objectiveEngagement', icon: TrendingUp },
  { value: 'BRANDING', labelKey: 'modal.objectiveBranding', icon: Award },
  { value: 'HYBRID', labelKey: 'modal.objectiveHybrid', icon: Target },
]

const inputClass = 'w-full px-3 py-2 text-xs rounded-xl border border-border/60 bg-background text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-brand-cyan/20 focus:border-brand-cyan/50 transition-all'
const selectClass = 'w-full px-3 py-2 text-xs rounded-xl border border-border/60 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-cyan/20 focus:border-brand-cyan/50 transition-all cursor-pointer'

interface Step1FormProps {
  name: string
  setName: (v: string) => void
  startDate: string
  setStartDate: (v: string) => void
  startTime?: string
  setStartTime?: (v: string) => void
  language?: string
  setLanguage?: (v: string) => void
  objective: string
  setObjective: (v: string) => void
  useBrand: boolean
  setUseBrand: (v: boolean) => void
  brandId: string
  setBrandId: (v: string) => void
  brands: BrandVo[]
  loadingBrands: boolean
  durationPreset: DurationPreset
  setDurationPreset: (v: DurationPreset) => void
  customDuration: number
  setCustomDuration: (v: number) => void
  productDetails: string
  setProductDetails: (v: string) => void
  useWebsite: boolean
  setUseWebsite: (v: boolean) => void
  websiteUrl: string
  setWebsiteUrl: (v: string) => void
  newCrawlUrl: string
  setNewCrawlUrl: (v: string) => void
  crawlUrls: string[]
  setCrawlUrls: (v: string[]) => void
  autoPublish: boolean
  setAutoPublish: (v: boolean) => void
  preScheduleHours: number
  setPreScheduleHours: (v: number) => void
  enableAgentReach?: boolean
  setEnableAgentReach?: (v: boolean) => void
  agentReachSources?: string[]
  setAgentReachSources?: (v: string[]) => void
  researchQuery?: string
  setResearchQuery?: (v: string) => void
  postsPerDay?: number
  setPostsPerDay?: (v: number) => void
  mediaTypeFilter?: 'ALL' | 'IMAGE_ONLY' | 'VIDEO_ONLY' | string
  setMediaTypeFilter?: (v: 'ALL' | 'IMAGE_ONLY' | 'VIDEO_ONLY' | string) => void
  userAccounts: any[]
  selectedPages: string[]
  togglePageSelection: (id: string) => void
  loadingAccounts: boolean
  planning: boolean
  planProgressMessage?: string
  planProgressPercent?: number
  onClose: () => void
  onSubmit: (e: React.FormEvent) => void
}

const AGENT_REACH_SOURCES = [
  { id: 'gnews', label: 'Google News (Real-time)' },
  { id: 'rss', label: 'Báo chí & RSS' },
  { id: 'youtube', label: 'YouTube Trend' },
  { id: 'reddit', label: 'Diễn đàn & Reddit' },
  { id: 'exa', label: 'Exa AI Search' },
  { id: 'github', label: 'GitHub Trend' },
]

export function Step1Form({
  name,
  setName,
  startDate,
  setStartDate,
  startTime = '',
  setStartTime,
  language = 'vi',
  setLanguage,
  objective,
  setObjective,
  useBrand,
  setUseBrand,
  brandId,
  setBrandId,
  brands,
  loadingBrands,
  durationPreset,
  setDurationPreset,
  customDuration,
  setCustomDuration,
  productDetails,
  setProductDetails,
  useWebsite,
  setUseWebsite,
  websiteUrl,
  setWebsiteUrl,
  newCrawlUrl,
  setNewCrawlUrl,
  crawlUrls,
  setCrawlUrls,
  autoPublish,
  setAutoPublish,
  preScheduleHours,
  setPreScheduleHours,
  enableAgentReach = true,
  setEnableAgentReach,
  agentReachSources = ['rss', 'exa', 'reddit', 'youtube', 'v2ex'],
  setAgentReachSources,
  researchQuery = '',
  setResearchQuery,
  postsPerDay = 1,
  setPostsPerDay,
  mediaTypeFilter = 'ALL',
  setMediaTypeFilter,
  userAccounts,
  selectedPages,
  togglePageSelection,
  loadingAccounts,
  planning,
  planProgressMessage,
  planProgressPercent,
  onClose,
  onSubmit,
}: Step1FormProps) {
  const { t } = useTransClient(['campaign'])

  // Channel filter & search state
  const [searchQuery, setSearchQuery] = useState('')
  const [activePlatform, setActivePlatform] = useState<string>('all')

  // Extract platform list & count
  const platformStats = useMemo(() => {
    const counts: Record<string, number> = {}
    userAccounts.forEach((acc: any) => {
      const p = (acc.type || acc.platform || 'other').toLowerCase()
      counts[p] = (counts[p] || 0) + 1
    })
    return counts
  }, [userAccounts])

  const platformKeys = useMemo(() => Object.keys(platformStats), [platformStats])

  // Filter accounts
  const filteredAccounts = useMemo(() => {
    return userAccounts.filter((acc: any) => {
      const pType = (acc.type || acc.platform || '').toLowerCase()
      const accName = (acc.nickname || acc.name || '').toLowerCase()
      const matchesPlatform = activePlatform === 'all' || pType === activePlatform.toLowerCase()
      const matchesSearch = !searchQuery.trim() || accName.includes(searchQuery.trim().toLowerCase())
      return matchesPlatform && matchesSearch
    })
  }, [userAccounts, activePlatform, searchQuery])

  // Check if all filtered are selected
  const isAllFilteredSelected = useMemo(() => {
    if (filteredAccounts.length === 0) return false
    return filteredAccounts.every((acc: any) => {
      const id = acc.id || acc.accountId || acc._id
      return selectedPages.includes(id)
    })
  }, [filteredAccounts, selectedPages])

  const handleToggleSelectAllFiltered = () => {
    if (isAllFilteredSelected) {
      filteredAccounts.forEach((acc: any) => {
        const id = acc.id || acc.accountId || acc._id
        if (selectedPages.includes(id)) togglePageSelection(id)
      })
    } else {
      filteredAccounts.forEach((acc: any) => {
        const id = acc.id || acc.accountId || acc._id
        if (!selectedPages.includes(id)) togglePageSelection(id)
      })
    }
  }

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], [])
  const isToday = startDate === todayStr
  const minAllowedTime = useMemo(() => {
    const d = new Date()
    const h = String(d.getHours()).padStart(2, '0')
    const m = String(d.getMinutes()).padStart(2, '0')
    return `${h}:${m}`
  }, [])

  return (
    <form onSubmit={onSubmit} className="flex-1 overflow-y-auto flex flex-col min-h-0">
      <div className="flex-1 p-4 md:p-5 overflow-y-auto pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full">

          {/* ══ LEFT COLUMN: AI Prompt, Campaign Details & Config (7 cols) ══ */}
          <div className="lg:col-span-7 flex flex-col gap-4">

            {/* 1. HERO AI CONTEXT & PROMPT SECTION */}
            <div className="space-y-2.5">
              {/* Header with Title & Context Source Chips */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-brand-cyan/15 text-brand-cyan flex items-center justify-center">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-semibold text-foreground">
                    Mô tả sản phẩm & Ý tưởng
                  </span>
                </div>

                {/* Context Source Toggles */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setUseBrand(!useBrand)}
                    title="Bật/Tắt sử dụng dữ liệu thương hiệu đã lưu"
                    className={cn(
                      'flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer',
                      useBrand
                        ? 'bg-amber-500/15 text-amber-500 border-amber-500/40 font-semibold'
                        : 'bg-muted/30 text-muted-foreground border-border/40 hover:text-foreground',
                    )}
                  >
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>Thương hiệu</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setUseWebsite(!useWebsite)}
                    title="Bật/Tắt đọc nội dung từ Website / Fanpage"
                    className={cn(
                      'flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer',
                      useWebsite
                        ? 'bg-sky-500/15 text-sky-400 border-sky-500/40 font-semibold'
                        : 'bg-muted/30 text-muted-foreground border-border/40 hover:text-foreground',
                    )}
                  >
                    <Globe className="w-3 h-3 shrink-0" />
                    <span>Nguồn Web</span>
                  </button>

                  {setEnableAgentReach && (
                    <button
                      type="button"
                      onClick={() => setEnableAgentReach(!enableAgentReach)}
                      title="AI tự động quét xu hướng tin tức & hot trend trên Internet"
                      className={cn(
                        'flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer',
                        enableAgentReach
                          ? 'bg-purple-500/15 text-purple-400 border-purple-500/40 font-semibold'
                          : 'bg-muted/30 text-muted-foreground border-border/40 hover:text-foreground',
                      )}
                    >
                      <Zap className="w-3 h-3 shrink-0" />
                      <span>Nghiên cứu Web (AI)</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Main Product Context Area */}
              <textarea
                rows={3}
                value={productDetails}
                onChange={e => setProductDetails(e.target.value)}
                placeholder="Mô tả sản phẩm/dịch vụ và định hướng nội dung của bạn. VD: Khóa học AI Marketing dành cho người đi làm. Mục tiêu nuôi kênh 14 ngày đăng 1-3 bài/ngày, chia sẻ mẹo dùng AI, kéo tương tác và nhắn tin tư vấn..."
                className="w-full text-xs bg-background border border-border/60 focus:border-brand-cyan/50 p-3 rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:outline-none resize-y leading-relaxed min-h-[105px]"
              />

              {/* Brand Selector Dropdown & Profile Card */}
              {useBrand && (
                <div className="pt-2 animate-in fade-in duration-200 space-y-2 p-3 rounded-xl border border-amber-500/20 bg-amber-500/5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-amber-500 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> Hồ sơ thương hiệu AI áp dụng
                    </label>
                    <button
                      type="button"
                      onClick={() => useBrandStore.getState().openModal()}
                      className="text-[10px] text-amber-500/80 hover:text-amber-400 hover:underline cursor-pointer"
                    >
                      + Quản lý thương hiệu
                    </button>
                  </div>
                  <select
                    value={brandId}
                    onChange={e => setBrandId(e.target.value)}
                    className={selectClass}
                  >
                    {loadingBrands
                      ? <option value="">Đang tải thương hiệu...</option>
                      : brands.length === 0
                        ? <option value="">Chưa tạo thương hiệu nào (bấm Quản lý để tạo)</option>
                        : brands.map(b => <option key={b.id} value={b.id}>{b.name} {b.isDefault ? '⭐ (Mặc định)' : ''}</option>)}
                  </select>

                  {/* Rich Brand Details Preview */}
                  {(() => {
                    const selectedBrand = brands.find(b => b.id === brandId) || brands.find(b => b.isDefault) || brands[0]
                    if (!selectedBrand) return null
                    return (
                      <div className="mt-2 pt-2 border-t border-amber-500/15 text-[11px] space-y-1 text-muted-foreground">
                        {selectedBrand.tagline && (
                          <p><strong className="text-amber-400/90 font-medium">Slogan:</strong> {selectedBrand.tagline}</p>
                        )}
                        {selectedBrand.toneOfVoice && (
                          <p><strong className="text-amber-400/90 font-medium">Tone giọng:</strong> {selectedBrand.toneOfVoice}</p>
                        )}
                        {selectedBrand.targetAudience && (
                          <p><strong className="text-amber-400/90 font-medium">Đối tượng:</strong> {selectedBrand.targetAudience}</p>
                        )}
                        {selectedBrand.prohibitedWords && selectedBrand.prohibitedWords.length > 0 && (
                          <p><strong className="text-rose-400 font-medium">Tránh dùng từ:</strong> {selectedBrand.prohibitedWords.join(', ')}</p>
                        )}
                      </div>
                    )
                  })()}
                </div>
              )}

              {/* Website & Multi-Link Section */}
              {useWebsite && (
                <div className="pt-2 space-y-2.5 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-sky-400 flex items-center gap-1">
                      <Globe className="w-3 h-3" /> Website / Fanpage chính
                    </label>
                    <span className="text-[10px] text-muted-foreground">AI cào dữ liệu để học ngữ cảnh</span>
                  </div>

                  <input
                    type="text"
                    value={websiteUrl}
                    onChange={e => setWebsiteUrl(e.target.value)}
                    placeholder="https://yourwebsite.com hoặc https://facebook.com/yourpage"
                    className={inputClass}
                  />

                  {/* Multi-Link Sub-Inputs */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-foreground">Link phụ bổ sung (Blog / Landing Page)</span>
                      <button
                        type="button"
                        onClick={() => setCrawlUrls([...crawlUrls, ''])}
                        className="flex items-center gap-1 text-[11px] font-semibold text-sky-400 hover:underline cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Thêm link phụ #{crawlUrls.length + 2}
                      </button>
                    </div>

                    {crawlUrls.map((url, index) => (
                      <div key={index} className="flex gap-2 items-center animate-in fade-in duration-150">
                        <input
                          type="text"
                          value={url}
                          onChange={(e) => {
                            const next = [...crawlUrls]
                            next[index] = e.target.value
                            setCrawlUrls(next)
                          }}
                          placeholder={`Link phụ #${index + 2}: https://...`}
                          className={inputClass}
                        />
                        <button
                          type="button"
                          onClick={() => setCrawlUrls(crawlUrls.filter((_, i) => i !== index))}
                          className="p-2 rounded-xl border border-border/60 text-muted-foreground hover:text-rose-400 hover:border-rose-400/40 shrink-0 cursor-pointer transition-all"
                          title="Xóa link này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* AgentReach Search Trend Sources */}
              {enableAgentReach && setAgentReachSources && (
                <div className="pt-2 space-y-2 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-purple-400 flex items-center gap-1">
                      <Zap className="w-3 h-3" /> Nguồn AI tìm kiếm xu hướng
                    </label>
                    <span className="text-[10px] text-muted-foreground">Chọn nguồn thông tin AI sẽ quét</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {AGENT_REACH_SOURCES.map((s) => {
                      const isSelected = agentReachSources.includes(s.id)
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setAgentReachSources(agentReachSources.filter(id => id !== s.id))
                            } else {
                              setAgentReachSources([...agentReachSources, s.id])
                            }
                          }}
                          className={cn(
                            'px-2.5 py-1 rounded-xl text-[11px] font-medium border transition-all cursor-pointer',
                            isSelected
                              ? 'bg-purple-500/15 text-purple-400 border-purple-500/40 font-semibold shadow-xs'
                              : 'bg-background text-muted-foreground border-border/50 hover:text-foreground',
                          )}
                        >
                          {s.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 2. CAMPAIGN CONFIGURATION SECTION */}
            <div className="space-y-3 pt-3 border-t border-border/40">

              {/* Name Row (Full Row) */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                  Tên chiến dịch <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="VD: Nuôi kênh Fanpage Facebook Tháng 9"
                  className={inputClass}
                />
              </div>

              {/* 4 Selects in 2 Columns x 2 Rows Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-brand-cyan shrink-0" /> Ngôn ngữ
                  </label>
                  <select
                    value={language}
                    onChange={e => setLanguage?.(e.target.value)}
                    className={selectClass}
                  >
                    <option value="vi">🇻🇳 Tiếng Việt</option>
                    <option value="en">🇺🇸 English</option>
                    <option value="zh">🇨🇳 中文</option>
                    <option value="ja">🇯🇵 日本語</option>
                    <option value="ko">🇰🇷 한국어</option>
                    <option value="fr">🇫🇷 Français</option>
                    <option value="de">🇩🇪 Deutsch</option>
                    <option value="es">🇪🇸 Español</option>
                    <option value="th">🇹🇭 ไทย</option>
                    <option value="id">🇮🇩 Bahasa Indonesia</option>
                    <option value="ru">🇷🇺 Русский</option>
                    <option value="pt">🇧🇷 Português</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                    <BarChart2 className="w-3.5 h-3.5 text-purple-400 shrink-0" /> Mục tiêu chiến dịch
                  </label>
                  <select
                    value={objective}
                    onChange={e => setObjective(e.target.value)}
                    className={selectClass}
                  >
                    {OBJECTIVE_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {t(opt.labelKey)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" /> Tần suất đăng / ngày
                  </label>
                  <select
                    value={postsPerDay ?? 1}
                    onChange={e => setPostsPerDay?.(parseInt(e.target.value))}
                    className={selectClass}
                  >
                    <option value={1}>1 bài / ngày (Cố định 1)</option>
                    <option value={2}>2 bài / ngày (Cố định 2)</option>
                    <option value={3}>3 bài / ngày (Cố định 3)</option>
                    <option value={12}>1–2 bài / ngày (Ngẫu nhiên)</option>
                    <option value={23}>2–3 bài / ngày (Ngẫu nhiên)</option>
                    <option value={0}>1–3 bài / ngày (AI tự điều chỉnh)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-sky-400 shrink-0" /> Định dạng Media
                  </label>
                  <select
                    value={mediaTypeFilter}
                    onChange={e => setMediaTypeFilter?.(e.target.value)}
                    className={selectClass}
                  >
                    <option value="ALL">Hình ảnh & Video (Tự động cân đối)</option>
                    <option value="IMAGE_ONLY">Chỉ tạo hình ảnh (Single / Carousel)</option>
                    <option value="VIDEO_ONLY">Chỉ sản xuất video AI</option>
                  </select>
                </div>
              </div>

              {/* Start Date, Start Time & Duration Select Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border/40">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-blue-400 shrink-0" /> Ngày bắt đầu <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    min={todayStr}
                    value={startDate}
                    onChange={e => {
                      const newDate = e.target.value
                      setStartDate(newDate)
                      if (newDate === todayStr && startTime && startTime < minAllowedTime) {
                        setStartTime?.(minAllowedTime)
                      }
                    }}
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-sky-400 shrink-0" /> Giờ bắt đầu <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    min={isToday ? minAllowedTime : undefined}
                    onChange={e => {
                      const val = e.target.value
                      if (isToday && val < minAllowedTime) {
                        toast.warning('Không thể chọn giờ đã qua trong ngày hôm nay!')
                        setStartTime?.(minAllowedTime)
                      } else {
                        setStartTime?.(val)
                      }
                    }}
                    className={inputClass}
                  />
                  {isToday && (
                    <p className="text-[10px] text-muted-foreground">Không thể chọn giờ đã qua hôm nay</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-purple-400 shrink-0" /> Thời gian nuôi (tối đa 15 ngày)
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={durationPreset}
                      onChange={e => setDurationPreset(e.target.value as DurationPreset)}
                      className={selectClass}
                    >
                      {DURATION_PRESETS.map(days => (
                        <option key={days} value={days}>{days} ngày</option>
                      ))}
                      <option value="custom">Tự nhập số ngày...</option>
                    </select>

                    {durationPreset === 'custom' && (
                      <input
                        type="number"
                        min={1}
                        max={15}
                        value={customDuration || ''}
                        onChange={e => setCustomDuration(Math.max(1, Math.min(15, parseInt(e.target.value) || 1)))}
                        placeholder="Max 15"
                        className={cn(inputClass, 'w-24 shrink-0 font-semibold text-purple-400')}
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Auto Publish Toggle (Directly exposed inline) */}
              <div className="flex items-center justify-between pt-2.5 border-t border-border/40">
                <div>
                  <p className="text-xs font-semibold text-foreground">Tự động xuất bản bài viết</p>
                  <p className="text-[10px] text-muted-foreground">Tự động đẩy bài lên các kênh xã hội theo đúng lịch trình</p>
                </div>
                <Switch checked={autoPublish} onCheckedChange={setAutoPublish} />
              </div>
            </div>

          </div>

          {/* ══ RIGHT COLUMN: Channel Selection (5 cols) ══ */}
          <div className="lg:col-span-5 flex flex-col h-full space-y-3 min-h-[380px]">
            <div className="flex-1 rounded-2xl border border-border/70 bg-card p-3.5 flex flex-col min-h-0 shadow-xs">

              {/* Header & Search */}
              <div className="space-y-2.5 pb-2.5 border-b border-border/40 shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-brand-cyan" />
                    <span className="text-xs font-semibold text-foreground">Chọn kênh xuất bản</span>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    Đã chọn: <strong className="text-brand-cyan font-bold">{selectedPages.length}</strong> kênh
                  </span>
                </div>

                {/* Search & Select All Row */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Tìm tên kênh..."
                      className={cn(inputClass, 'pl-8 py-1.5 text-[11px]')}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleSelectAllFiltered}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-border/60 text-[11px] font-medium hover:bg-muted/50 cursor-pointer shrink-0"
                  >
                    {isAllFilteredSelected ? <CheckSquare className="w-3.5 h-3.5 text-brand-cyan" /> : <Square className="w-3.5 h-3.5 text-muted-foreground" />}
                    <span>{isAllFilteredSelected ? 'Bỏ chọn' : 'Tất cả'}</span>
                  </button>
                </div>

                {/* Platform Filter Tabs */}
                {userAccounts.length > 0 && (
                  <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setActivePlatform('all')}
                      className={cn(
                        'px-2 py-0.5 rounded-md text-[10px] font-medium shrink-0 border cursor-pointer',
                        activePlatform === 'all'
                          ? 'bg-foreground text-background border-foreground font-semibold'
                          : 'bg-background text-muted-foreground border-border/40 hover:text-foreground',
                      )}
                    >
                      Tất cả ({userAccounts.length})
                    </button>
                    {platformKeys.map(pKey => (
                      <button
                        key={pKey}
                        type="button"
                        onClick={() => setActivePlatform(pKey)}
                        className={cn(
                          'flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium shrink-0 border capitalize cursor-pointer',
                          activePlatform === pKey
                            ? 'bg-brand-cyan/15 text-brand-cyan border-brand-cyan/40 font-semibold'
                            : 'bg-background text-muted-foreground border-border/40 hover:text-foreground',
                        )}
                      >
                        <PlatformIcon platform={pKey as any} width={12} height={12} />
                        <span>{pKey}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Channel List Container */}
              <div className="flex-1 overflow-y-auto min-h-0 divide-y divide-border/40 max-h-[360px] lg:max-h-none pt-1">
                {loadingAccounts ? (
                  <div className="flex items-center justify-center gap-2 p-8 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin text-brand-cyan" />
                    <span className="text-xs">Đang tải danh sách kênh...</span>
                  </div>
                ) : userAccounts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-1.5 p-6 text-center">
                    <Layers className="w-6 h-6 text-muted-foreground" />
                    <p className="text-xs font-medium text-foreground">Chưa kết nối kênh nào</p>
                    <p className="text-[10px] text-muted-foreground">Kết nối trang Facebook/TikTok để bắt đầu lên lịch</p>
                  </div>
                ) : filteredAccounts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-1 p-6 text-center text-xs text-muted-foreground">
                    <Filter className="w-4 h-4 mb-1" />
                    <span>Không tìm thấy kênh phù hợp</span>
                  </div>
                ) : (
                  <div className="divide-y divide-border/40 min-h-0">
                    {filteredAccounts.map((acc: any) => {
                      const id = acc.id || acc.accountId || acc._id
                      const isSelected = selectedPages.includes(id)
                      const platform = acc.type || acc.platform || 'channel'
                      const isBusy = Boolean(acc.isBusy)

                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            if (isBusy && !isSelected) {
                              toast.error(`Kênh "${acc.nickname || acc.name}" đã đạt giới hạn tối đa 2 chiến dịch đang chạy (${acc.runningCampaignName || '2/2'}). Mỗi kênh chỉ được chạy tối đa 2 chiến dịch đồng thời.`)
                              return
                            }
                            togglePageSelection(id)
                          }}
                          className={cn(
                            'w-full flex items-center gap-2.5 px-2.5 py-2.5 text-left transition-all cursor-pointer group rounded-xl my-0.5',
                            isSelected ? 'bg-brand-cyan/8' : 'hover:bg-muted/40',
                            isBusy && !isSelected && 'opacity-70 hover:opacity-100',
                          )}
                        >
                          <AvatarPlat account={{ ...acc, type: platform }} size="default" className="shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-medium text-foreground truncate group-hover:text-brand-cyan transition-colors">
                                {acc.nickname || acc.name || 'Channel Account'}
                              </p>
                              {isBusy ? (
                                <span className="shrink-0 px-1.5 py-0.2 rounded text-[9px] font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                                  Đạt giới hạn (2/2)
                                </span>
                              ) : acc.runningCampaignName ? (
                                <span className="shrink-0 px-1.5 py-0.2 rounded text-[9px] font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/30">
                                  Đang chạy 1/2
                                </span>
                              ) : null}
                            </div>
                            <p className="text-[10px] text-muted-foreground capitalize flex items-center gap-1">
                              <span>{platform}</span>
                              {acc.runningCampaignName && (
                                <span className="truncate text-amber-500/80 font-medium">• {acc.runningCampaignName}</span>
                              )}
                            </p>
                          </div>
                          <div className={cn(
                            'w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-all',
                            isSelected ? 'bg-brand-cyan border-brand-cyan text-white' : 'border-border/80 bg-background',
                          )}>
                            {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

            </div>
          </div>

        </div>
      </div>

      {/* Real-time Agent Progress Status Bar */}
      {planning && (
        <div className="mx-4 mb-2 p-3 rounded-xl border border-brand-cyan/30 bg-brand-cyan/5 space-y-2 animate-in fade-in duration-300">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="flex items-center gap-2 text-foreground truncate">
              <Loader2 className="w-3.5 h-3.5 text-brand-cyan animate-spin shrink-0" />
              {planProgressMessage || 'AI Agent đang lập kế hoạch chiến dịch...'}
            </span>
            <span className="text-brand-cyan font-bold">{planProgressPercent || 10}%</span>
          </div>
          <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-cyan transition-all duration-300 rounded-full"
              style={{ width: `${Math.max(5, Math.min(100, planProgressPercent || 10))}%` }}
            />
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="flex justify-end gap-2 px-4 py-3 border-t border-border/50 shrink-0 bg-card">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-1.5 text-xs font-medium rounded-xl border border-border/60 bg-background text-muted-foreground hover:text-foreground transition-all cursor-pointer"
        >
          {t('modal.cancel')}
        </button>
        <button
          type="submit"
          disabled={planning}
          className="flex items-center gap-1.5 px-5 py-1.5 text-xs font-semibold rounded-xl bg-foreground text-background hover:opacity-90 active:scale-[0.97] disabled:opacity-60 transition-all cursor-pointer shadow-xs"
        >
          {planning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          {t('modal.plan')}
        </button>
      </div>
    </form>
  )
}
