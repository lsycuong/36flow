'use client'

import type { CampaignMilestoneItem, CampaignPlanResult } from '@/api/campaign/campaign.types'
import {
  AlertTriangle,
  Calendar,
  Check,
  Clock,
  Coins,
  CreditCard,
  Layers,
  Loader2,
  Palette,
  Pencil,
  Plus,
  Rocket,
  Save,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTransClient } from '@/app/i18n/client'
import AvatarPlat from '@/components/common/AvatarPlat'
import { PlatformIcon } from '@/components/common/PlatformIcon'
import { Button } from '@/components/ui/button'
import { useBrandStore } from '@/store/brandStore'
import { usePricingStore } from '@/store/pricingStore'
import { useUserStore } from '@/store/user'
import { cn } from '@/utils/className'
import {
  calculateMediaCredits,
  calculateMilestoneTotalCredits,
  IMAGE_MODEL_OPTIONS,
  VIDEO_MODEL_OPTIONS,
} from '@/utils/credit'
import { toast } from '@/utils/ui/toast'

const ASSET_TYPE_OPTIONS = [
  { value: 'SINGLE_IMAGE', label: 'Hình ảnh đơn' },
  { value: 'MULTI_IMAGE', label: 'Bộ nhiều ảnh (Carousel)' },
  { value: 'VIDEO', label: 'Video ngắn (Shorts/Reels)' },
] as const

const inputClass = 'w-full px-3 py-2 text-xs rounded-xl border border-border/70 bg-background text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-foreground transition-all'
const selectClass = 'w-full px-3 py-2 text-xs rounded-xl border border-border/70 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-foreground transition-all cursor-pointer'

const DAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

function getActualDate(startDate: Date, dayNumber: number): string {
  const d = new Date(startDate)
  d.setDate(d.getDate() + (dayNumber - 1))
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dow = DAY_LABELS[d.getDay()]
  return `${dd}/${mm} ${dow}`
}

function Field({
  label,
  required,
  children,
  className,
}: {
  label: string
  required?: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label className="block text-[11px] font-medium text-muted-foreground">
        {label}
        {required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}

interface Step3PreviewProps {
  planResult: CampaignPlanResult | null
  milestonesList: CampaignMilestoneItem[]
  campaignStartDate: Date
  userAccounts: any[]
  selectedPages: string[]
  setSelectedPages?: (v: string[]) => void
  togglePageSelection?: (id: string) => void
  editingIndex: number
  setEditingIndex: (v: number) => void
  editTopic: string
  setEditTopic: (v: string) => void
  editBrief: string
  setEditBrief: (v: string) => void
  editPostTime: string
  setEditPostTime: (v: string) => void
  editAssetType: CampaignMilestoneItem['assetType']
  setEditAssetType: (v: CampaignMilestoneItem['assetType']) => void
  editImageCount: number
  setEditImageCount: (v: number) => void
  editVideoCount: number
  setEditVideoCount: (v: number) => void
  editMediaModel?: string
  setEditMediaModel?: (v: string) => void
  editAspectRatio?: string
  setEditAspectRatio?: (v: string) => void
  editResolution?: string
  setEditResolution?: (v: string) => void
  editDurationSeconds?: number
  setEditDurationSeconds?: (v: number) => void
  editDraftQuantity?: number
  setEditDraftQuantity?: (v: number) => void
  totalCampaignDurationDays?: number
  startEditMilestone: (index: number, m: CampaignMilestoneItem) => void
  saveMilestone: (index: number) => void
  deleteMilestone: (index: number) => void
  addMilestone: () => void
  setStep: (v: 1 | 2 | 3) => void
  handleConfirmSave: () => void
  handleSaveDraftOnly?: () => void
  submitting: boolean
  savingDraft?: boolean
}

export function Step3Preview({
  planResult,
  milestonesList,
  campaignStartDate,
  userAccounts,
  selectedPages,
  setSelectedPages,
  togglePageSelection,
  editingIndex,
  setEditingIndex,
  editTopic,
  setEditTopic,
  editBrief,
  setEditBrief,
  editPostTime,
  setEditPostTime,
  editAssetType,
  setEditAssetType,
  editImageCount,
  setEditImageCount,
  editVideoCount,
  setEditVideoCount,
  editMediaModel,
  setEditMediaModel,
  editAspectRatio,
  setEditAspectRatio,
  editResolution,
  setEditResolution,
  editDurationSeconds,
  setEditDurationSeconds,
  editDraftQuantity,
  setEditDraftQuantity,
  totalCampaignDurationDays,
  startEditMilestone,
  saveMilestone,
  deleteMilestone,
  addMilestone,
  setStep,
  handleConfirmSave,
  handleSaveDraftOnly,
  submitting,
  savingDraft,
}: Step3PreviewProps) {
  const { t } = useTransClient(['campaign'])

  // Group milestones by dayNumber
  const groupedMilestones = useMemo(() => {
    const groups: { dayNumber: number, actualDate: string, items: { milestone: CampaignMilestoneItem, originalIndex: number }[] }[] = []
    milestonesList.forEach((m, originalIndex) => {
      const existing = groups.find(g => g.dayNumber === m.dayNumber)
      if (existing) {
        existing.items.push({ milestone: m, originalIndex })
      }
      else {
        const actualDate = getActualDate(campaignStartDate, m.dayNumber)
        groups.push({
          dayNumber: m.dayNumber,
          actualDate,
          items: [{ milestone: m, originalIndex }],
        })
      }
    })
    return groups
  }, [milestonesList, campaignStartDate])

  const handleStartEdit = (index: number, m: CampaignMilestoneItem) => {
    startEditMilestone(index, m)
  }

  const handleSave = (index: number) => {
    saveMilestone(index)
  }

  const handleCancelEdit = () => {
    setEditingIndex(-1)
  }

  const [showAddChannel, setShowAddChannel] = useState(false)

  // Calculate Media Credits totals
  const userCredits = useUserStore(state => state.userInfo?.score ?? state.creditsBalance ?? 0)
  const batchTotalCredits = Math.round(
    milestonesList.reduce((sum, m) => {
      const cr = m.estimatedCredits ?? calculateMilestoneTotalCredits(m)
      return sum + cr
    }, 0) * 100,
  ) / 100
  const batchGrandTotalCredits = batchTotalCredits
  const fullDays = totalCampaignDurationDays || 60
  const currentBatchCount = Math.max(1, milestonesList.length)
  const avgCreditsPerPost = batchGrandTotalCredits / currentBatchCount
  const estimatedTotalPosts = fullDays * (currentBatchCount / 15)
  const isInsufficientCredit = userCredits < batchGrandTotalCredits

  // Current editing live calculated media credits
  const currentEditingCredits = calculateMediaCredits({
    assetType: editAssetType,
    mediaModel: editMediaModel,
    aspectRatio: editAspectRatio,
    resolution: editResolution,
    durationSeconds: editDurationSeconds,
    draftQuantity: editDraftQuantity,
    imageCount: editAssetType === 'VIDEO' ? 0 : editImageCount,
    videoCount: editAssetType === 'VIDEO' ? 1 : 0,
  })

  if (!planResult)
    return null

  // Selected media model options
  const isVideo = editAssetType === 'VIDEO'
  const videoModelObj = VIDEO_MODEL_OPTIONS.find(m => m.value === editMediaModel) || VIDEO_MODEL_OPTIONS[0]
  const imageModelObj = IMAGE_MODEL_OPTIONS.find(m => m.value === editMediaModel) || IMAGE_MODEL_OPTIONS[0]

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#060507] text-white">
      <div className="flex-1 p-4 sm:p-6 space-y-5 overflow-y-auto scrollbar-thin scrollbar-thumb-white/10">

        {/* 1. Header Control Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/25 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">Kế Hoạch & Lịch Đăng AI</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-zinc-300 border border-white/15">
                  {milestonesList.length}
                  {' '}
                  bài ·
                  {groupedMilestones.length}
                  {' '}
                  ngày
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  ~
                  {batchTotalCredits.toLocaleString('vi-VN')}
                  {' '}
                  credits
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">Tự động tối ưu khung giờ vàng & định dạng nội dung cho từng ngày.</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => useBrandStore.getState().openModal()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-white/10 bg-white/5 text-zinc-300 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5 text-brand-cyan" />
              <span>Quản lý Thương hiệu</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border border-white/10 bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
            >
              Sửa cấu hình
            </button>
          </div>
        </div>

        {/* 2. Channel Distribution Management in Step 3 Preview */}
        <div className="p-4 rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-xl space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-brand-cyan" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Kênh phân phối (
                {selectedPages.length}
                {' '}
                kênh đã gán)
              </h3>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowAddChannel(!showAddChannel)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-brand-cyan/15 text-brand-cyan border border-brand-cyan/30 hover:bg-brand-cyan/25 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm kênh</span>
              </button>

              {/* Add Channel Dropdown Popover */}
              {showAddChannel && (
                <div className="absolute right-0 top-full mt-2 w-72 max-h-64 overflow-y-auto rounded-2xl border border-white/15 bg-[#0e0d12] shadow-2xl p-2 z-50 space-y-1">
                  <div className="px-2 py-1 text-[11px] font-semibold text-zinc-400 border-b border-white/10 mb-1 flex items-center justify-between">
                    <span>Chọn kênh kết nối</span>
                    <button
                      type="button"
                      onClick={() => setShowAddChannel(false)}
                      className="text-zinc-500 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {userAccounts.length === 0 ? (
                    <p className="p-3 text-center text-xs text-zinc-500">Chưa có tài khoản kênh nào</p>
                  ) : (
                    userAccounts.map((acc: any) => {
                      const id = acc.id || acc.accountId || acc._id
                      const isSelected = selectedPages.includes(id)
                      const platform = acc.type || acc.platform || 'channel'
                      const isBusy = Boolean(acc.isBusy)

                      return (
                        <button
                          key={id}
                          type="button"
                          disabled={isSelected}
                          onClick={() => {
                            if (isBusy && !isSelected) {
                              toast.error(`Kênh "${acc.nickname || acc.name}" đã đạt giới hạn tối đa 2 chiến dịch đang chạy (${acc.runningCampaignName || '2/2'}). Mỗi kênh chỉ được chạy tối đa 2 chiến dịch cùng lúc.`)
                              return
                            }
                            if (togglePageSelection) {
                              togglePageSelection(id)
                            }
                            else if (setSelectedPages) {
                              setSelectedPages([...selectedPages, id])
                            }
                            setShowAddChannel(false)
                          }}
                          className={cn(
                            'w-full flex items-center gap-2 p-2 rounded-xl text-left text-xs transition-all cursor-pointer',
                            isSelected
                              ? 'opacity-40 cursor-not-allowed bg-white/5'
                              : 'hover:bg-white/10 text-zinc-200',
                          )}
                        >
                          <AvatarPlat account={{ ...acc, type: platform }} size="small" className="shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-medium text-white truncate">
                                {acc.nickname || acc.name || 'Channel Account'}
                              </p>
                              {isBusy ? (
                                <span className="shrink-0 px-1.5 py-0.2 rounded text-[9px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                  2/2
                                </span>
                              ) : acc.runningCampaignName ? (
                                <span className="shrink-0 px-1.5 py-0.2 rounded text-[9px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/40">
                                  1/2
                                </span>
                              ) : null}
                            </div>
                            <p className="text-[10px] text-zinc-400 capitalize flex items-center gap-1">
                              <span>{platform}</span>
                              {acc.runningCampaignName && (
                                <span className="text-amber-400/90 truncate">
                                  •
                                  {acc.runningCampaignName}
                                </span>
                              )}
                            </p>
                          </div>
                          {isSelected ? (
                            <span className="text-[10px] text-zinc-500 font-semibold">Đã gán</span>
                          ) : (
                            <Plus className="w-3.5 h-3.5 text-zinc-400" />
                          )}
                        </button>
                      )
                    })
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Selected Channels List */}
          {selectedPages.length === 0 ? (
            <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
              <span>
                Chưa có kênh nào được gán! Vui lòng bấm
                <strong>Thêm kênh</strong>
                {' '}
                ở trên để chọn ít nhất 1 kênh phát hành.
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 pt-1">
              {selectedPages.map((pageId) => {
                const acc = userAccounts.find((a: any) => (a.id || a.accountId || a._id) === pageId)
                const channelName = acc?.nickname || acc?.name || pageId
                let platform = acc?.type || acc?.platform
                if (!platform && typeof pageId === 'string') {
                  const lowerId = pageId.toLowerCase()
                  if (lowerId.includes('tiktok'))
                    platform = 'tiktok'
                  else if (lowerId.includes('facebook'))
                    platform = 'facebook'
                  else if (lowerId.includes('youtube'))
                    platform = 'youtube'
                  else if (lowerId.includes('instagram'))
                    platform = 'instagram'
                }

                return (
                  <div
                    key={pageId}
                    className="inline-flex items-center gap-2 pl-2.5 pr-1.5 py-1.5 rounded-xl border border-white/10 bg-white/5 text-xs text-white group"
                  >
                    {platform ? (
                      <PlatformIcon platform={platform as any} width={13} height={13} />
                    ) : (
                      <Layers className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    )}
                    <span className="font-medium max-w-[140px] truncate">{channelName}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (togglePageSelection) {
                          togglePageSelection(pageId)
                        }
                        else if (setSelectedPages) {
                          setSelectedPages(selectedPages.filter(p => p !== pageId))
                        }
                      }}
                      className="p-1 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer"
                      title="Xóa kênh này khỏi chiến dịch"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* 3. Credits Summary Cards (Media AI + Total + Available) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl border border-border/70 bg-card/70 backdrop-blur-md flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-muted/60 border border-border/60 flex items-center justify-center shrink-0 text-foreground">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-muted-foreground font-medium">Chi phí Media AI</div>
              <div className="text-sm font-bold text-foreground font-mono">
                {batchTotalCredits.toLocaleString('vi-VN')}
                {' '}
                credits
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-border/70 bg-card/70 backdrop-blur-md flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-foreground/10 border border-border/80 flex items-center justify-center shrink-0 text-foreground">
              <Coins className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-muted-foreground font-medium">Tổng chi phí dự toán</div>
              <div className="text-sm font-bold text-foreground font-mono">
                {batchGrandTotalCredits.toLocaleString('vi-VN')}
                {' '}
                credits
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-border/70 bg-card/70 backdrop-blur-md flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shrink-0 text-emerald-500">
              <Wallet className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-muted-foreground font-medium">Credit khả dụng</div>
              <div className={cn('text-sm font-bold font-mono', isInsufficientCredit ? 'text-rose-500 font-extrabold' : 'text-emerald-500')}>
                {userCredits.toLocaleString('vi-VN')}
                {' '}
                credits
              </div>
            </div>
          </div>
        </div>

        {/* Smart Rolling Balance Advisor & Pay-As-You-Go Notice */}
        {isInsufficientCredit && (
          (() => {
            const avgCreditPerDay = Math.ceil(batchGrandTotalCredits / Math.max(1, groupedMilestones.length))
            const supportedDays = Math.floor(userCredits / Math.max(1, avgCreditPerDay))
            const canRunInitialDays = userCredits >= 2000

            if (canRunInitialDays) {
              return (
                <div className="p-3.5 rounded-xl border border-amber-500/25 bg-amber-500/5 text-foreground flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-2.5 text-xs">
                    <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                    <div className="space-y-0.5">
                      <p className="font-semibold text-foreground">
                        Cơ chế Pay-As-You-Go cuốn chiếu: Số dư hiện tại (
                        {userCredits.toLocaleString('vi-VN')}
                        {' '}
                        cr) đủ chạy suôn sẻ khoảng
                        {' '}
                        {supportedDays > 0 ? `${supportedDays} ngày đầu` : '1-2 ngày đầu'}
                        !
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Hệ thống trừ tiền theo từng bài phát hành chứ không khóa toàn bộ ngân sách. Bạn có thể khởi chạy ngay hôm nay; hệ thống sẽ tự động nhắc nạp thêm trước khi cạn số dư.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => usePricingStore.getState().openModal('credits')}
                    className="px-3.5 py-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 font-semibold text-xs transition-all cursor-pointer shrink-0 flex items-center gap-1.5"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    Nạp thêm dự phòng
                  </button>
                </div>
              )
            }

            return (
              <div className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/5 text-rose-600 dark:text-rose-400 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2.5 text-xs">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>
                    <strong>Cảnh báo số dư:</strong>
                    {' '}
                    Số credit hiện tại (
                    {userCredits.toLocaleString('vi-VN')}
                    {' '}
                    cr) gần như đã cạn. Vui lòng nạp thêm tối thiểu 2.000 credits để AI có đủ ngân sách sinh nội dung và khởi chạy bài viết đầu tiên.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => usePricingStore.getState().openModal('credits')}
                  className="px-4 py-1.5 rounded-xl bg-foreground text-background font-semibold text-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer shrink-0 shadow-sm flex items-center gap-1.5"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  Nạp credit ngay
                </button>
              </div>
            )
          })()
        )}

        {/* 3. Daily Milestones Schedule */}
        <div className="space-y-4">
          {groupedMilestones.map(group => (
            <div key={group.dayNumber} className="rounded-2xl border border-border/70 bg-card/60 p-4 space-y-3">

              {/* Day Header Bar */}
              <div className="flex items-center justify-between pb-3 border-b border-border/50 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-foreground/10 border border-border text-foreground font-bold text-xs">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      Ngày
                      {group.dayNumber}
                    </span>
                  </div>
                  <span className="font-semibold text-foreground text-xs sm:text-sm">{group.actualDate}</span>
                </div>
                <span className="text-[11px] font-medium text-muted-foreground bg-muted/50 border border-border/50 px-2.5 py-0.5 rounded-full">
                  {group.items.length}
                  {' '}
                  bài đăng / ngày
                </span>
              </div>

              {/* Posts for this day */}
              <div className="space-y-2.5">
                {group.items.map(({ milestone: m, originalIndex: index }) => {
                  const assetMeta = ASSET_TYPE_OPTIONS.find(o => o.value === m.assetType)
                  const itemCredit = m.estimatedCredits ?? calculateMediaCredits(m)

                  return (
                    <div
                      key={`${m.dayNumber}-${index}`}
                      className="rounded-xl border border-border/60 bg-card text-xs overflow-hidden transition-all hover:border-border"
                    >
                      {editingIndex === index ? (
                        <div className="p-4 space-y-4 bg-muted/20 border-l-2 border-foreground">
                          <div className="grid grid-cols-2 gap-3">
                            <Field label={t('modal.editTimeLabel') || 'Giờ đăng'}>
                              <div className="flex gap-2">
                                <div className="flex-1 px-3 py-2 text-xs rounded-xl border border-border/60 bg-background text-muted-foreground font-medium">
                                  {group.actualDate}
                                </div>
                                <input
                                  type="time"
                                  value={editPostTime}
                                  onChange={e => setEditPostTime(e.target.value)}
                                  className="w-24 px-2.5 py-2 text-xs rounded-xl border border-border/60 bg-background text-foreground focus:outline-none focus:border-border"
                                />
                              </div>
                            </Field>

                            <Field label={t('modal.editAssetLabel') || 'Định dạng'}>
                              <select
                                value={editAssetType}
                                onChange={(e) => {
                                  const assetType = e.target.value as CampaignMilestoneItem['assetType']
                                  setEditAssetType(assetType)
                                  if (assetType === 'VIDEO') {
                                    setEditImageCount(0)
                                    setEditVideoCount(1)
                                    setEditMediaModel?.('seedance_2.5')
                                    setEditAspectRatio?.('9:16')
                                    setEditResolution?.('720p')
                                  }
                                  else {
                                    setEditImageCount(assetType === 'MULTI_IMAGE' ? 3 : 1)
                                    setEditVideoCount(0)
                                    setEditMediaModel?.('gpt-image-2')
                                    setEditAspectRatio?.('1:1')
                                    setEditResolution?.('1K')
                                  }
                                }}
                                className={selectClass}
                              >
                                {ASSET_TYPE_OPTIONS.map(option => (
                                  <option key={option.value} value={option.value}>
                                    {option.label}
                                  </option>
                                ))}
                              </select>
                            </Field>
                          </div>

                          <Field label={t('modal.editTopicLabel') || 'Chủ đề bài đăng'}>
                            <input
                              type="text"
                              value={editTopic}
                              onChange={e => setEditTopic(e.target.value)}
                              placeholder={t('modal.editTopicPlaceholder') || 'Nhập chủ đề...'}
                              className={inputClass}
                            />
                          </Field>

                          <Field label={t('modal.editBriefLabel') || 'Tóm tắt nội dung'}>
                            <textarea
                              rows={2}
                              value={editBrief}
                              onChange={e => setEditBrief(e.target.value)}
                              placeholder={t('modal.editBriefPlaceholder') || 'Mô tả nội dung bài đăng...'}
                              className={cn(inputClass, 'resize-none')}
                            />
                          </Field>

                          {/* Media Model Config Card */}
                          <div className="p-3 rounded-xl border border-border/60 bg-background space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-foreground" />
                                Cấu hình Mô hình Media
                              </span>
                              <span className="text-xs font-bold text-foreground bg-muted border border-border/60 px-2.5 py-0.5 rounded-lg">
                                ~
                                {currentEditingCredits.toLocaleString('vi-VN')}
                                {' '}
                                credits
                              </span>
                            </div>

                            {isVideo ? (
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <Field label="Mô hình Video">
                                  <select
                                    value={editMediaModel}
                                    onChange={(e) => {
                                      const modelVal = e.target.value
                                      setEditMediaModel?.(modelVal)
                                      const modelObj = VIDEO_MODEL_OPTIONS.find(m => m.value === modelVal)
                                      if (modelObj) {
                                        setEditAspectRatio?.(modelObj.ratios[0])
                                        setEditResolution?.(modelObj.resolutions[0].value)
                                      }
                                    }}
                                    className={selectClass}
                                  >
                                    {VIDEO_MODEL_OPTIONS.map(m => (
                                      <option key={m.value} value={m.value}>{m.label}</option>
                                    ))}
                                  </select>
                                </Field>

                                <Field label="Tỷ lệ">
                                  <select
                                    value={editAspectRatio}
                                    onChange={e => setEditAspectRatio?.(e.target.value)}
                                    className={selectClass}
                                  >
                                    {videoModelObj.ratios.map(r => (
                                      <option key={r} value={r}>{r}</option>
                                    ))}
                                  </select>
                                </Field>

                                <Field label="Độ phân giải">
                                  <select
                                    value={editResolution}
                                    onChange={e => setEditResolution?.(e.target.value)}
                                    className={selectClass}
                                  >
                                    {videoModelObj.resolutions.map(res => (
                                      <option key={res.value} value={res.value}>{res.label}</option>
                                    ))}
                                  </select>
                                </Field>
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <Field label="Mô hình Ảnh">
                                  <select
                                    value={editMediaModel}
                                    onChange={e => setEditMediaModel?.(e.target.value)}
                                    className={selectClass}
                                  >
                                    {IMAGE_MODEL_OPTIONS.map(m => (
                                      <option key={m.value} value={m.value}>{m.label}</option>
                                    ))}
                                  </select>
                                </Field>

                                <Field label="Tỷ lệ">
                                  <select
                                    value={editAspectRatio}
                                    onChange={e => setEditAspectRatio?.(e.target.value)}
                                    className={selectClass}
                                  >
                                    {imageModelObj.ratios.map(r => (
                                      <option key={r} value={r}>{r}</option>
                                    ))}
                                  </select>
                                </Field>

                                <Field label="Độ phân giải">
                                  <select
                                    value={editResolution}
                                    onChange={e => setEditResolution?.(e.target.value)}
                                    className={selectClass}
                                  >
                                    {imageModelObj.resolutions.map(res => (
                                      <option key={res.value} value={res.value}>{res.label}</option>
                                    ))}
                                  </select>
                                </Field>
                              </div>
                            )}
                          </div>

                          <div className="flex justify-end gap-2 pt-1">
                            <Button type="button" variant="outline" size="sm" onClick={handleCancelEdit} className="cursor-pointer border-border/60 text-muted-foreground hover:text-foreground">
                              {t('modal.cancel') || 'Hủy'}
                            </Button>
                            <Button type="button" size="sm" onClick={() => handleSave(index)} className="cursor-pointer bg-foreground text-background hover:bg-foreground/90 font-medium">
                              <Check className="w-3.5 h-3.5 mr-1" />
                              {t('modal.save') || 'Lưu bài viết'}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 p-3 sm:p-3.5">
                          {/* Post Time Badge */}
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-muted border border-border/60 text-foreground font-semibold text-xs shrink-0">
                            <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                            <span>{m.postTime}</span>
                          </div>

                          {/* Content Details */}
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded-lg bg-muted/60 border border-border/40 text-[10px] font-medium text-foreground">
                                {assetMeta ? assetMeta.label : m.assetType}
                                {m.assetType !== 'VIDEO' && m.imageCount ? ` ×${m.imageCount}` : ''}
                              </span>

                              <span className="px-2 py-0.5 rounded-lg bg-foreground/5 border border-border/50 text-foreground text-[10px] font-medium">
                                {itemCredit.toLocaleString('vi-VN')}
                                {' '}
                                cr Media
                              </span>
                            </div>

                            <p className="text-xs font-semibold text-foreground truncate">{m.topic}</p>
                            <p className="text-[11px] text-muted-foreground line-clamp-1">{m.brief}</p>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(index, m)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors"
                              title="Chỉnh sửa"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteMilestone(index)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors"
                              title="Xóa"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addMilestone}
            className="w-full border-dashed border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground hover:bg-muted/40 cursor-pointer py-3 rounded-2xl text-xs font-semibold"
          >
            <Plus className="w-4 h-4 mr-1" />
            Thêm bài viết mới
          </Button>
        </div>
      </div>

      {/* Footer Bar */}
      <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-border/60 shrink-0 bg-card/90 backdrop-blur-md">
        <div className="text-xs text-muted-foreground hidden sm:block">
          Tổng cộng
          {' '}
          <strong className="text-foreground font-semibold">
            {milestonesList.length}
            {' '}
            bài viết
          </strong>
          {' '}
          · Dự toán
          {' '}
          <strong className="text-foreground font-semibold">
            {batchTotalCredits.toLocaleString('vi-VN')}
            {' '}
            credits
          </strong>
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          <button
            type="button"
            onClick={() => setStep(1)}
            className="px-3.5 py-2 text-xs font-medium rounded-xl border border-border/60 bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all cursor-pointer"
          >
            Quay lại Step 1
          </button>
          {handleSaveDraftOnly && (
            <button
              type="button"
              onClick={handleSaveDraftOnly}
              disabled={savingDraft || submitting}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl border border-border/70 bg-card text-foreground hover:bg-muted/70 active:scale-[0.98] disabled:opacity-60 transition-all cursor-pointer shadow-xs"
            >
              {savingDraft ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5 text-muted-foreground" />}
              <span>Lưu bản nháp</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleConfirmSave}
            disabled={submitting || savingDraft}
            className="flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-xl bg-foreground text-background hover:opacity-90 active:scale-[0.98] disabled:opacity-60 transition-all cursor-pointer shadow-xs"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Rocket className="w-3.5 h-3.5" />}
            <span>{t('modal.launch') || 'Khởi Chạy Chiến Dịch'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
