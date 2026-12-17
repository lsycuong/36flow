'use client'

import type { ChannelCandidateVo } from '@/api/campaign/campaign.api'
import type { CampaignMilestoneItem, CampaignVo } from '@/api/campaign/campaign.types'
import dayjs from 'dayjs'
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpDown,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Filter,
  Layers,
  Loader2,
  Lock,
  Megaphone,
  Pencil,
  Plus,
  Rocket,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useParams, useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  apiGetCampaignById,
  apiGetCampaignChannelCandidates,
  apiLaunchCampaign,
  apiUpdateCampaign,

} from '@/api/campaign/campaign.api'
import { useTransClient } from '@/app/i18n/client'
import { PlatformIcon } from '@/components/common/PlatformIcon'
import { Button } from '@/components/ui/button'
import { NumberInput } from '@/components/ui/number-input'
import { cn } from '@/utils/className'
import { calculateMediaCredits, IMAGE_MODEL_OPTIONS, VIDEO_MODEL_OPTIONS } from '@/utils/credit'
import { toast } from '@/utils/ui/toast'

const ASSET_TYPE_OPTIONS = [
  { value: 'SINGLE_IMAGE', label: '📷 Một ảnh' },
  { value: 'MULTI_IMAGE', label: '🖼️ Nhiều ảnh' },
  { value: 'VIDEO', label: '🎬 Video' },
] as const

const CONTENT_TYPE_OPTIONS = [
  { value: 'SHORT_FORM', label: 'Nội dung ngắn' },
  { value: 'LONG_FORM', label: 'Nội dung dài' },
  { value: 'STORYTELLING', label: 'Câu chuyện' },
  { value: 'DIRECT_PRODUCT_SALES', label: 'Bán hàng trực tiếp' },
] as const

const selectClass
  = 'w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary'
const inputClass = selectClass

function Field({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label className="block text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  )
}

export function CampaignDetailCore() {
  const { lng, campaignId } = useParams() as { lng: string, campaignId: string }
  const router = useRouter()
  const { t } = useTransClient(['campaign'])

  const [campaign, setCampaign] = useState<CampaignVo | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [launching, setLaunching] = useState(false)

  const [editingIndex, setEditingIndex] = useState<number>(-1)
  const [editTopic, setEditTopic] = useState('')
  const [editBrief, setEditBrief] = useState('')
  const [editPostTime, setEditPostTime] = useState('19:00')
  const [editContentType, setEditContentType] = useState<CampaignMilestoneItem['contentType']>('SHORT_FORM')
  const [editAssetType, setEditAssetType] = useState<CampaignMilestoneItem['assetType']>('SINGLE_IMAGE')
  const [editImageCount, setEditImageCount] = useState<number>(1)
  const [editVideoCount, setEditVideoCount] = useState<number>(0)

  const fetchCampaign = useCallback(() => {
    setLoading(true)
    apiGetCampaignById(campaignId)
      .then((res: any) => {
        const data = res?.data || res
        if (data?.id || data?._id) {
          const id = String(data.id || data._id)
          const dailyMilestones = data.dailyMilestones || data.milestones || []
          setCampaign({ ...data, id, dailyMilestones })
        }
        else {
          toast.error(t('toast.campaignLoadError'))
        }
      })
      .catch(() => {
        toast.error(t('toast.campaignLoadError'))
      })
      .finally(() => {
        setLoading(false)
      })
  }, [campaignId, t])

  const [candidates, setCandidates] = useState<ChannelCandidateVo[]>([])
  const [showAddChannel, setShowAddChannel] = useState(false)

  const fetchCandidates = useCallback(() => {
    apiGetCampaignChannelCandidates(campaignId)
      .then((res: any) => {
        const list = res?.data || res || []
        if (Array.isArray(list)) {
          setCandidates(list)
        }
      })
      .catch(() => {})
  }, [campaignId])

  useEffect(() => {
    fetchCampaign()
    fetchCandidates()
  }, [fetchCampaign, fetchCandidates])

  const handleRemoveChannel = (pageId: string) => {
    if (!campaign)
      return
    const currentPages = campaign.pages || []
    if (currentPages.length <= 1) {
      toast.warning('Chiến dịch cần ít nhất 1 kênh phân phối!')
      return
    }
    const updated = currentPages.filter((p: any) => (typeof p === 'string' ? p : p?.id) !== pageId)
    setCampaign({ ...campaign, pages: updated })
    toast.success('Đã gỡ kênh khỏi chiến dịch. Nhấn "Lưu thay đổi" để áp dụng.')
  }

  const handleAddChannel = (cand: ChannelCandidateVo) => {
    if (!campaign)
      return
    if (cand.isBusy) {
      toast.error(`Kênh "${cand.title}" đã đạt giới hạn tối đa 2 chiến dịch đang chạy (${cand.runningCampaignName || '2/2'}). Mỗi kênh chỉ được chạy tối đa 2 chiến dịch đồng thời!`)
      return
    }
    const currentPages = campaign.pages || []
    const exists = currentPages.some((p: any) => (typeof p === 'string' ? p : p?.id) === cand.id)
    if (exists) {
      toast.info('Kênh này đã có trong chiến dịch')
      return
    }
    setCampaign({ ...campaign, pages: [...currentPages, cand.id] })
    setShowAddChannel(false)
    toast.success(`Đã thêm kênh "${cand.title}". Nhấn "Lưu thay đổi" để áp dụng.`)
  }

  const isMilestoneLocked = (m: CampaignMilestoneItem) => {
    if (m.status === 'PUBLISHED' || m.status === 'SCHEDULED' || m.status === 'GENERATING')
      return true
    if (m.scheduledDate && new Date(m.scheduledDate).getTime() <= Date.now())
      return true
    return false
  }

  const milestones = campaign?.dailyMilestones || []
  const MILESTONES_PER_PAGE = 12
  const [milestonePage, setMilestonePage] = useState<number>(1)

  // Filter & Sort State
  const [filterStatus, setFilterStatus] = useState<string>('ALL')
  const [filterStartDate, setFilterStartDate] = useState<string>('')
  const [filterEndDate, setFilterEndDate] = useState<string>('')
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('ASC')
  const [filterKeyword, setFilterKeyword] = useState<string>('')

  const getMilestoneDayjs = useCallback((m: CampaignMilestoneItem) => {
    if (m.scheduledDate) {
      const d = dayjs(m.scheduledDate)
      if (d.isValid())
        return d
    }
    if (campaign?.startDate && m.dayNumber) {
      const d = dayjs(campaign.startDate).add(m.dayNumber - 1, 'day')
      if (d.isValid())
        return d
    }
    return null
  }, [campaign?.startDate])

  const filteredAndSortedMilestones = useMemo(() => {
    let list = milestones.map((m, originalIndex) => ({
      milestone: m,
      originalIndex,
    }))

    // 1. Status Filter
    if (filterStatus !== 'ALL') {
      list = list.filter(({ milestone: m }) => {
        const d = getMilestoneDayjs(m)
        const isPast = d ? d.valueOf() < Date.now() : false
        if (filterStatus === 'ACTIVE')
          return m.status === 'SCHEDULED' || m.status === 'GENERATING'
        if (filterStatus === 'PUBLISHED')
          return m.status === 'PUBLISHED'
        if (filterStatus === 'SCHEDULED')
          return m.status === 'SCHEDULED'
        if (filterStatus === 'GENERATING')
          return m.status === 'GENERATING'
        if (filterStatus === 'PENDING')
          return m.status === 'PENDING' || !m.status
        if (filterStatus === 'FAILED')
          return m.status === 'FAILED'
        if (filterStatus === 'PAST')
          return isPast && m.status !== 'PUBLISHED'
        return true
      })
    }

    // 2. Date Range Filter
    if (filterStartDate) {
      const startMs = dayjs(filterStartDate).startOf('day').valueOf()
      list = list.filter(({ milestone: m }) => {
        const d = getMilestoneDayjs(m)
        return d ? d.valueOf() >= startMs : true
      })
    }
    if (filterEndDate) {
      const endMs = dayjs(filterEndDate).endOf('day').valueOf()
      list = list.filter(({ milestone: m }) => {
        const d = getMilestoneDayjs(m)
        return d ? d.valueOf() <= endMs : true
      })
    }

    // 3. Keyword Search
    if (filterKeyword.trim()) {
      const kw = filterKeyword.trim().toLowerCase()
      list = list.filter(({ milestone: m }) => {
        return (
          (m.topic || '').toLowerCase().includes(kw)
          || (m.brief || '').toLowerCase().includes(kw)
        )
      })
    }

    // 4. Sort Order: ASC (từ trên xuống: Ngày 1 -> Ngày N), DESC (từ dưới lên: Ngày N -> Ngày 1)
    list.sort((a, b) => {
      const dayA = a.milestone.dayNumber ?? 0
      const dayB = b.milestone.dayNumber ?? 0
      if (dayA !== dayB) {
        return sortOrder === 'ASC' ? dayA - dayB : dayB - dayA
      }
      const timeA = a.milestone.postTime || '00:00'
      const timeB = b.milestone.postTime || '00:00'
      return sortOrder === 'ASC' ? timeA.localeCompare(timeB) : timeB.localeCompare(timeA)
    })

    return list
  }, [milestones, filterStatus, filterStartDate, filterEndDate, filterKeyword, sortOrder, getMilestoneDayjs])

  const totalPages = Math.ceil(filteredAndSortedMilestones.length / MILESTONES_PER_PAGE) || 1
  const paginatedMilestones = useMemo(() => {
    const start = (milestonePage - 1) * MILESTONES_PER_PAGE
    return filteredAndSortedMilestones.slice(start, start + MILESTONES_PER_PAGE)
  }, [filteredAndSortedMilestones, milestonePage])

  const isFiltered = filterStatus !== 'ALL' || !!filterStartDate || !!filterEndDate || !!filterKeyword || sortOrder !== 'ASC'
  const resetFilters = () => {
    setFilterStatus('ALL')
    setFilterStartDate('')
    setFilterEndDate('')
    setFilterKeyword('')
    setSortOrder('ASC')
    setMilestonePage(1)
  }

  const [editMediaModel, setEditMediaModel] = useState<string>('')
  const [editAspectRatio, setEditAspectRatio] = useState<string>('9:16')
  const [editResolution, setEditResolution] = useState<string>('')
  const [editDurationSeconds, setEditDurationSeconds] = useState<number>(5)
  const [editDraftQuantity, setEditDraftQuantity] = useState<number>(1)

  const startEditMilestone = (index: number, m: CampaignMilestoneItem) => {
    setEditingIndex(index)
    setEditTopic(m.topic || '')
    setEditBrief(m.brief || '')
    setEditPostTime(m.postTime || '19:00')
    setEditContentType(m.contentType || 'SHORT_FORM')
    setEditAssetType(m.assetType || 'SINGLE_IMAGE')
    setEditImageCount(m.imageCount ?? (m.assetType === 'MULTI_IMAGE' ? 3 : m.assetType === 'VIDEO' ? 0 : 1))
    setEditVideoCount(m.videoCount ?? (m.assetType === 'VIDEO' ? 1 : 0))
    setEditMediaModel(m.mediaModel || (m.assetType === 'VIDEO' ? 'seedance_2.5' : 'gpt-image-2'))
    setEditAspectRatio(m.aspectRatio || (m.assetType === 'VIDEO' ? '9:16' : '1:1'))
    setEditResolution(m.resolution || (m.assetType === 'VIDEO' ? '720p' : '1K'))
    setEditDurationSeconds(m.durationSeconds ?? 5)
    setEditDraftQuantity(m.draftQuantity ?? 1)
  }

  const saveMilestone = (index: number) => {
    if (!campaign)
      return
    const nextMilestones = [...milestones]
    const target = nextMilestones[index]
    const mediaModel = editMediaModel || (editAssetType === 'VIDEO' ? 'seedance_2.5' : 'gpt-image-2')
    const aspectRatio = editAspectRatio || (editAssetType === 'VIDEO' ? '9:16' : '1:1')
    const resolution = editResolution || (editAssetType === 'VIDEO' ? '720p' : '1K')
    const durationSeconds = editAssetType === 'VIDEO' ? (editDurationSeconds || 5) : undefined
    const draftQuantity = Math.max(1, editDraftQuantity || 1)
    const imageCount = editAssetType === 'VIDEO' ? 0 : editImageCount
    const videoCount = editAssetType === 'VIDEO' ? editVideoCount : 0

    const estimatedCredits = calculateMediaCredits({
      assetType: editAssetType,
      mediaModel,
      aspectRatio,
      resolution,
      durationSeconds,
      draftQuantity,
      imageCount,
      videoCount,
    })

    nextMilestones[index] = {
      ...target,
      topic: editTopic.trim() || target.topic,
      brief: editBrief,
      postTime: editPostTime || '19:00',
      contentType: editContentType,
      assetType: editAssetType,
      imageCount,
      videoCount,
      mediaModel,
      aspectRatio,
      resolution,
      durationSeconds,
      draftQuantity,
      estimatedCredits,
    }
    setCampaign({ ...campaign, dailyMilestones: nextMilestones })
    setEditingIndex(-1)
    toast.success(t('toast.milestoneSaved'))
  }

  const deleteMilestone = (index: number) => {
    if (!campaign)
      return
    const nextMilestones = milestones.filter((_, i) => i !== index)
    setCampaign({ ...campaign, dailyMilestones: nextMilestones })
    setEditingIndex(-1)
  }

  const addMilestone = () => {
    if (!campaign)
      return
    const nextDay = milestones.length + 1
    const newItem: CampaignMilestoneItem = {
      dayNumber: nextDay,
      postTime: '19:00',
      topic: '',
      brief: '',
      contentType: 'SHORT_FORM',
      assetType: 'SINGLE_IMAGE',
      imageCount: 1,
      videoCount: 0,
      mediaModel: 'gpt-image-2',
      aspectRatio: '1:1',
      resolution: '1K',
      draftQuantity: 1,
      estimatedCredits: 1,
    }
    setCampaign({ ...campaign, dailyMilestones: [...milestones, newItem] })
  }

  const handleSave = async () => {
    if (!campaign)
      return
    setSaving(true)
    try {
      const pageIds = (campaign.pages || []).map((p: any) => (typeof p === 'string' ? p : p?.id))
      const payload = {
        name: campaign.name,
        objective: campaign.objective,
        pages: pageIds,
        dailyMilestones: milestones.map((m) => {
          const { dayNumber, postTime, topic, brief, contentType, assetType, imageCount, videoCount, mediaModel, aspectRatio, resolution, durationSeconds, draftQuantity, estimatedCredits } = m
          return { dayNumber, postTime, topic, brief, contentType, assetType, imageCount, videoCount, mediaModel, aspectRatio, resolution, durationSeconds, draftQuantity, estimatedCredits }
        }),
      }
      const res: any = await apiUpdateCampaign(campaign.id, payload)
      if (res && typeof res === 'object' && 'code' in res && res.code !== 0) {
        return
      }
      toast.success(isDraft ? t('toast.saved') : 'Đã cập nhật thay đổi chiến dịch thành công!')
      fetchCampaign()
      fetchCandidates()
    }
    catch (e: any) {
      toast.error(e?.message || t('toast.saveError'))
    }
    finally {
      setSaving(false)
    }
  }

  const handleLaunch = async () => {
    if (!campaign)
      return
    setLaunching(true)
    try {
      const res: any = await apiLaunchCampaign(campaign.id)
      if (res && typeof res === 'object' && 'code' in res && res.code !== 0) {
        return
      }
      toast.success(t('toast.launchSuccess'))
      fetchCampaign()
    }
    catch (e: any) {
      toast.error(e?.message || t('toast.launchError'))
    }
    finally {
      setLaunching(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-brand-cyan" />
      </div>
    )
  }

  if (!campaign) {
    return (
      <div className="mx-auto max-w-3xl p-6 text-center space-y-4">
        <h2 className="text-lg font-semibold text-foreground">{t('detail.notFound')}</h2>
        <Button onClick={() => router.push(`/${lng}/campaigns`)} className="cursor-pointer">
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          {t('detail.backToCampaigns')}
        </Button>
      </div>
    )
  }

  const isDraft = campaign.status === 'DRAFT'
  const statusKey
    = campaign.status === 'RUNNING'
      ? 'campaign.statusRunning'
      : campaign.status === 'PAUSED'
        ? 'campaign.statusPaused'
        : campaign.status === 'COMPLETED'
          ? 'detail.statusCompleted'
          : 'detail.statusDraft'

  return (
    <div className="mx-auto max-w-5xl p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/50 pb-5">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push(`/${lng}/campaigns`)}
            className="cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground">{campaign.name}</h1>
              <span
                className={cn(
                  'px-2.5 py-0.5 rounded-full text-[11px] font-medium border',
                  isDraft
                    ? 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20'
                    : campaign.status === 'RUNNING'
                      ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                      : 'bg-amber-500/10 text-amber-600 border-amber-500/20',
                )}
              >
                {t(statusKey)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {campaign.objective}
              {' '}
              ·
              {campaign.durationDays}
              {t('modal.durationUnit')}
              {' '}
              ·
              {' '}
              {milestones.length}
              {t('campaign.postsUnit')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" onClick={handleSave} disabled={saving} className="cursor-pointer">
            {saving
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <Save className="w-4 h-4" />}
            <span className="ml-1.5">{isDraft ? t('detail.saveDraft') : 'Lưu thay đổi chiến dịch'}</span>
          </Button>
          {isDraft && (
            <Button onClick={handleLaunch} disabled={launching} className="cursor-pointer">
              {launching
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Rocket className="w-4 h-4" />}
              <span className="ml-1.5">{t('detail.launchCampaign')}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Draft notice */}
      {isDraft && (
        <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-foreground flex items-start gap-2.5">
          <Megaphone className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-indigo-600 dark:text-indigo-400">{t('detail.draftNoticeTitle')}</p>
            <p className="text-muted-foreground">{t('detail.draftNoticeDesc')}</p>
          </div>
        </div>
      )}

      {/* Running notice */}
      {!isDraft && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-foreground flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-emerald-600 dark:text-emerald-400">Chế độ điều chỉnh chiến dịch đang chạy</p>
            <p className="text-muted-foreground">
              Bạn có thể thêm/bớt kênh phân phối và cập nhật nội dung cho các ngày chưa phát hành. Các bài viết đã đăng hoặc đang xử lý được giữ nguyên cố định.
            </p>
          </div>
        </div>
      )}

      {/* Channels Section */}
      <div className="p-4 rounded-2xl border border-border/60 bg-card space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-brand-cyan" />
            <h2 className="text-sm font-semibold text-foreground">
              Kênh phân phối (
              {(campaign.pages || []).length}
              {' '}
              kênh)
            </h2>
          </div>

          <div className="relative">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowAddChannel(!showAddChannel)}
              className="cursor-pointer text-xs"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              <span>Thêm kênh</span>
            </Button>

            {showAddChannel && (
              <div className="absolute right-0 top-full mt-2 w-72 max-h-64 overflow-y-auto rounded-2xl border border-border bg-popover shadow-xl p-2 z-50 space-y-1">
                <div className="px-2 py-1 text-[11px] font-semibold text-muted-foreground border-b border-border/40 mb-1 flex items-center justify-between">
                  <span>Chọn kênh kết nối</span>
                  <button
                    type="button"
                    onClick={() => setShowAddChannel(false)}
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {candidates.length === 0 ? (
                  <p className="p-3 text-center text-xs text-muted-foreground">Chưa có kênh nào sẵn sàng</p>
                ) : (
                  candidates.map((cand) => {
                    const isSelected = (campaign.pages || []).some((p: any) => (typeof p === 'string' ? p : p?.id) === cand.id)
                    return (
                      <div
                        key={cand.id}
                        className={cn(
                          'p-2 rounded-xl flex items-center justify-between gap-2 text-xs transition-all',
                          isSelected
                            ? 'bg-muted/40 opacity-60 cursor-not-allowed'
                            : cand.isBusy
                              ? 'bg-amber-500/10 border border-amber-500/20 cursor-not-allowed'
                              : 'hover:bg-accent cursor-pointer text-foreground',
                        )}
                        onClick={() => {
                          if (isSelected || cand.isBusy)
                            return
                          handleAddChannel(cand)
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <PlatformIcon platform={cand.platform as any} className="w-4 h-4 shrink-0" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="font-medium truncate">{cand.title}</p>
                              {cand.isBusy ? (
                                <span className="shrink-0 px-1.5 py-0.2 rounded text-[9px] font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                                  Đạt giới hạn (2/2)
                                </span>
                              ) : cand.runningCampaignName ? (
                                <span className="shrink-0 px-1.5 py-0.2 rounded text-[9px] font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/30">
                                  Đang chạy 1/2
                                </span>
                              ) : null}
                            </div>
                            {cand.runningCampaignName && (
                              <p className="text-[10px] text-muted-foreground truncate">
                                {cand.runningCampaignName}
                              </p>
                            )}
                          </div>
                        </div>
                        {isSelected ? (
                          <span className="text-[10px] text-muted-foreground font-medium shrink-0">Đã gán</span>
                        ) : cand.isBusy ? (
                          <span className="text-[10px] text-amber-500 font-medium shrink-0">Bận (2/2)</span>
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-brand-cyan shrink-0" />
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            )}
          </div>
        </div>

        {/* Assigned channel chips */}
        <div className="flex flex-wrap gap-2 pt-1">
          {(campaign.pages || []).length === 0 ? (
            <p className="text-xs text-muted-foreground italic">Chưa gán kênh nào cho chiến dịch này</p>
          ) : (
            (campaign.pages || []).map((page: any) => {
              const pageId = typeof page === 'string' ? page : page?.id
              const cand = candidates.find(c => c.id === pageId)
              const title = cand?.title || (typeof page === 'object' ? page?.name : null) || pageId
              let platform = cand?.platform || (typeof page === 'object' ? page?.platform : null)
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
                else if (lowerId.includes('threads'))
                  platform = 'threads'
                else if (lowerId.includes('twitter') || lowerId.includes('x_'))
                  platform = 'twitter'
                else if (lowerId.includes('kwai'))
                  platform = 'KWAI'
                else if (lowerId.includes('bilibili'))
                  platform = 'bilibili'
                else if (lowerId.includes('douyin'))
                  platform = 'douyin'
                else if (lowerId.includes('xhs'))
                  platform = 'xhs'
              }

              return (
                <div
                  key={pageId}
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-border/60 bg-muted/30 text-xs text-foreground group"
                >
                  {platform ? (
                    <PlatformIcon platform={platform as any} className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Layers className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  )}
                  <span className="font-medium max-w-[140px] truncate">{title}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveChannel(pageId)}
                    className="p-0.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                    title="Xóa kênh khỏi chiến dịch"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Milestones */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            {t('detail.milestonesTitle')}
            {' '}
            (
            {milestones.length}
            )
          </h2>
          <Button variant="outline" size="sm" onClick={addMilestone} className="cursor-pointer">
            <Pencil className="w-3.5 h-3.5 mr-1" />
            {t('modal.addMilestone')}
          </Button>
        </div>

        {/* Bộ lọc & Sắp xếp mốc bài đăng - Thiết kế hiện đại, tối giản */}
        {milestones.length > 0 && (
          <div className="p-3 rounded-2xl border border-border/80 bg-card/50 backdrop-blur-xs space-y-2.5">
            {/* Hàng 1: Tìm kiếm từ khóa + Bộ đếm & Nút đặt lại */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                <input
                  type="text"
                  placeholder="Tìm kiếm theo chủ đề, tiêu đề hoặc nội dung tóm tắt..."
                  value={filterKeyword}
                  onChange={(e) => {
                    setFilterKeyword(e.target.value)
                    setMilestonePage(1)
                  }}
                  className="w-full h-8 pl-8 pr-3 text-xs rounded-xl border border-border/70 bg-background/80 focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary/50 transition-all placeholder:text-muted-foreground/60 text-foreground"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                <span className="text-xs text-muted-foreground font-mono">
                  Hiển thị
                  {' '}
                  <strong>{filteredAndSortedMilestones.length}</strong>
                  {' '}
                  /
                  {' '}
                  {milestones.length}
                  {' '}
                  mốc
                </span>

                {isFiltered && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={resetFilters}
                    className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer flex items-center gap-1.5 rounded-xl border-border/70"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Đặt lại</span>
                  </Button>
                )}
              </div>
            </div>

            {/* Hàng 2: Trạng thái, Khoảng ngày & Thứ tự hiển thị */}
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/40 text-xs">
              {/* Lọc Trạng thái */}
              <div className="relative flex items-center min-w-[170px]">
                <Filter className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
                <select
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value)
                    setMilestonePage(1)
                  }}
                  className="w-full h-8 pl-8 pr-6 text-xs rounded-xl border border-border/70 bg-background/80 text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary/50 cursor-pointer"
                >
                  <option value="ALL">
                    Tất cả trạng thái (
                    {milestones.length}
                    )
                  </option>
                  <option value="ACTIVE">Đang xử lý / Hoạt động</option>
                  <option value="PUBLISHED">Đã phát hành (Published)</option>
                  <option value="SCHEDULED">Đã lên lịch (Scheduled)</option>
                  <option value="GENERATING">Đang tạo nội dung</option>
                  <option value="PENDING">Chờ phát hành (Pending)</option>
                  <option value="FAILED">Lỗi / Chưa tạo được</option>
                  <option value="PAST">Quá hạn chưa đăng</option>
                </select>
              </div>

              {/* Lọc Khoảng Ngày */}
              <div className="flex items-center gap-1.5 px-2.5 h-8 rounded-xl border border-border/70 bg-background/80 text-muted-foreground">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span className="text-[11px] text-muted-foreground shrink-0">Từ</span>
                <input
                  type="date"
                  value={filterStartDate}
                  onChange={(e) => {
                    setFilterStartDate(e.target.value)
                    setMilestonePage(1)
                  }}
                  className="bg-transparent text-xs text-foreground focus:outline-none cursor-pointer"
                />
                <span className="text-[11px] text-muted-foreground shrink-0">đến</span>
                <input
                  type="date"
                  value={filterEndDate}
                  onChange={(e) => {
                    setFilterEndDate(e.target.value)
                    setMilestonePage(1)
                  }}
                  className="bg-transparent text-xs text-foreground focus:outline-none cursor-pointer"
                />
              </div>

              {/* Lọc Thứ tự */}
              <div className="relative flex items-center min-w-[190px]">
                <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
                <select
                  value={sortOrder}
                  onChange={(e) => {
                    setSortOrder(e.target.value as 'ASC' | 'DESC')
                    setMilestonePage(1)
                  }}
                  className="w-full h-8 pl-8 pr-6 text-xs rounded-xl border border-border/70 bg-background/80 text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary/50 cursor-pointer"
                >
                  <option value="ASC">
                    Ngày 1 → Ngày
                    {milestones.length}
                    {' '}
                    (Tăng dần)
                  </option>
                  <option value="DESC">
                    Ngày
                    {milestones.length}
                    {' '}
                    → Ngày 1 (Mới nhất)
                  </option>
                </select>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {filteredAndSortedMilestones.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-border/80 bg-card text-center space-y-2">
              <p className="text-xs text-muted-foreground">
                {isFiltered ? 'Không có mốc nội dung nào phù hợp với bộ lọc hiện tại' : t('detail.noMilestones')}
              </p>
              {isFiltered && (
                <Button variant="outline" size="sm" onClick={resetFilters} className="text-xs cursor-pointer">
                  <RotateCcw className="w-3.5 h-3.5 mr-1" />
                  Xóa bộ lọc
                </Button>
              )}
            </div>
          ) : (
            paginatedMilestones.map(({ milestone: m, originalIndex: index }) => (
              <div
                key={`${m.dayNumber}-${index}`}
                className="p-4 rounded-2xl border border-border/60 bg-card text-sm"
              >
                {editingIndex === index ? (() => {
                  const editMilestoneDate = (() => {
                    if (m.scheduledDate) {
                      const d = dayjs(m.scheduledDate)
                      if (d.isValid())
                        return d.format('DD/MM/YYYY')
                    }
                    if (campaign?.startDate && m.dayNumber) {
                      const d = dayjs(campaign.startDate).add(m.dayNumber - 1, 'day')
                      if (d.isValid())
                        return d.format('DD/MM/YYYY')
                    }
                    return null
                  })()
                  return (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-border/40 pb-2">
                        <span className="text-xs font-semibold text-primary">
                          Chỉnh sửa:
                          {' '}
                          {t('modal.milestoneDay')}
                          {' '}
                          {m.dayNumber}
                          {editMilestoneDate ? ` · ${editMilestoneDate}` : ''}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Field label={t('modal.editTimeLabel')}>
                          <input
                            type="time"
                            value={editPostTime}
                            onChange={e => setEditPostTime(e.target.value)}
                            className={inputClass}
                          />
                        </Field>
                        <Field label={t('modal.editAssetLabel')}>
                          <select
                            value={editAssetType}
                            onChange={(e) => {
                              const assetType = e.target.value as CampaignMilestoneItem['assetType']
                              setEditAssetType(assetType)
                              if (assetType === 'VIDEO') {
                                setEditImageCount(0)
                                setEditVideoCount(1)
                              }
                              else if (assetType === 'MULTI_IMAGE') {
                                setEditImageCount(3)
                                setEditVideoCount(0)
                              }
                              else {
                                setEditImageCount(1)
                                setEditVideoCount(0)
                              }
                            }}
                            className={selectClass}
                          >
                            {ASSET_TYPE_OPTIONS.map(option => (
                              <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                          </select>
                        </Field>
                        <Field label={t('detail.contentTypeLabel')}>
                          <select
                            value={editContentType}
                            onChange={e => setEditContentType(e.target.value as CampaignMilestoneItem['contentType'])}
                            className={selectClass}
                          >
                            {CONTENT_TYPE_OPTIONS.map(option => (
                              <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                          </select>
                        </Field>
                        {editAssetType !== 'VIDEO' && (
                          <Field label={t('modal.editImageCountLabel')}>
                            <NumberInput
                              value={editImageCount}
                              onValueChange={value => setEditImageCount(value ?? 1)}
                              min={1}
                              max={10}
                              className="w-24"
                            />
                          </Field>
                        )}
                      </div>
                      <Field label={t('modal.editTopicLabel')}>
                        <input
                          type="text"
                          value={editTopic}
                          onChange={e => setEditTopic(e.target.value)}
                          placeholder={t('modal.editTopicPlaceholder')}
                          className={inputClass}
                        />
                      </Field>
                      <Field label={t('modal.editBriefLabel')}>
                        <textarea
                          rows={2}
                          value={editBrief}
                          onChange={e => setEditBrief(e.target.value)}
                          placeholder={t('modal.editBriefPlaceholder')}
                          className={cn(inputClass, 'resize-none')}
                        />
                      </Field>
                      {/* Media Model Configuration */}
                      <div className="p-3 rounded-xl border border-border/60 bg-muted/30 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-foreground">Cấu hình Mô hình Media & Độ phân giải</span>
                          <span className="font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded">
                            ~
                            {calculateMediaCredits({
                              assetType: editAssetType,
                              mediaModel: editMediaModel,
                              aspectRatio: editAspectRatio,
                              resolution: editResolution,
                              durationSeconds: editDurationSeconds,
                              draftQuantity: editDraftQuantity,
                              imageCount: editAssetType === 'VIDEO' ? 0 : editImageCount,
                              videoCount: editAssetType === 'VIDEO' ? 1 : 0,
                            }).toLocaleString('vi-VN')}
                            {' '}
                            credits
                          </span>
                        </div>
                        {editAssetType === 'VIDEO' ? (
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            <Field label="Mô hình Video">
                              <select
                                value={editMediaModel}
                                onChange={(e) => {
                                  const modelVal = e.target.value
                                  setEditMediaModel(modelVal)
                                  const modelObj = VIDEO_MODEL_OPTIONS.find(m => m.value === modelVal)
                                  if (modelObj) {
                                    setEditAspectRatio(modelObj.ratios[0])
                                    setEditResolution(modelObj.resolutions[0].value)
                                  }
                                }}
                                className={selectClass}
                              >
                                {VIDEO_MODEL_OPTIONS.map(m => (
                                  <option key={m.value} value={m.value}>{m.label}</option>
                                ))}
                              </select>
                            </Field>
                            <Field label="Tỷ lệ khung hình">
                              <select
                                value={editAspectRatio}
                                onChange={e => setEditAspectRatio(e.target.value)}
                                className={selectClass}
                              >
                                {(VIDEO_MODEL_OPTIONS.find(m => m.value === editMediaModel) || VIDEO_MODEL_OPTIONS[0]).ratios.map(r => (
                                  <option key={r} value={r}>{r}</option>
                                ))}
                              </select>
                            </Field>
                            <Field label="Độ phân giải">
                              <select
                                value={editResolution}
                                onChange={e => setEditResolution(e.target.value)}
                                className={selectClass}
                              >
                                {(VIDEO_MODEL_OPTIONS.find(m => m.value === editMediaModel) || VIDEO_MODEL_OPTIONS[0]).resolutions.map(res => (
                                  <option key={res.value} value={res.value}>{res.label}</option>
                                ))}
                              </select>
                            </Field>
                            <Field label="Thời lượng (s)">
                              <NumberInput
                                value={editDurationSeconds}
                                onValueChange={v => setEditDurationSeconds(v ?? 5)}
                                min={4}
                                max={15}
                                className="w-full"
                              />
                            </Field>
                            <Field label="Số bản nháp">
                              <NumberInput
                                value={editDraftQuantity}
                                onValueChange={v => setEditDraftQuantity(v ?? 1)}
                                min={1}
                                max={10}
                                className="w-full"
                              />
                            </Field>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <Field label="Mô hình Ảnh">
                              <select
                                value={editMediaModel}
                                onChange={e => setEditMediaModel(e.target.value)}
                                className={selectClass}
                              >
                                {IMAGE_MODEL_OPTIONS.map(m => (
                                  <option key={m.value} value={m.value}>{m.label}</option>
                                ))}
                              </select>
                            </Field>
                            <Field label="Tỷ lệ khung hình">
                              <select
                                value={editAspectRatio}
                                onChange={e => setEditAspectRatio(e.target.value)}
                                className={selectClass}
                              >
                                {IMAGE_MODEL_OPTIONS[0].ratios.map(r => (
                                  <option key={r} value={r}>{r}</option>
                                ))}
                              </select>
                            </Field>
                            <Field label="Độ phân giải">
                              <select
                                value={editResolution}
                                onChange={e => setEditResolution(e.target.value)}
                                className={selectClass}
                              >
                                {IMAGE_MODEL_OPTIONS[0].resolutions.map(res => (
                                  <option key={res.value} value={res.value}>{res.label}</option>
                                ))}
                              </select>
                            </Field>
                            <Field label="Số bản nháp">
                              <NumberInput
                                value={editDraftQuantity}
                                onValueChange={v => setEditDraftQuantity(v ?? 1)}
                                min={1}
                                max={10}
                                className="w-full"
                              />
                            </Field>
                          </div>
                        )}
                      </div>

                      <div className="flex justify-end gap-2 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingIndex(-1)}
                          className="cursor-pointer"
                        >
                          {t('modal.cancel')}
                        </Button>
                        <Button type="button" size="sm" onClick={() => saveMilestone(index)} className="cursor-pointer">
                          <Check className="w-3.5 h-3.5 mr-1" />
                          {t('modal.save')}
                        </Button>
                      </div>
                    </div>
                  )
                })() : (() => {
                  const locked = isMilestoneLocked(m)
                  const milestoneDate = (() => {
                    if (m.scheduledDate) {
                      const d = dayjs(m.scheduledDate)
                      if (d.isValid())
                        return d.format('DD/MM/YYYY')
                    }
                    if (campaign?.startDate && m.dayNumber) {
                      const d = dayjs(campaign.startDate).add(m.dayNumber - 1, 'day')
                      if (d.isValid())
                        return d.format('DD/MM/YYYY')
                    }
                    return null
                  })()

                  return (
                    <div className="flex items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-foreground">
                            {t('modal.milestoneDay')}
                            {' '}
                            {m.dayNumber}
                            {milestoneDate ? ` · ${milestoneDate}` : ''}
                            {' '}
                            (
                            {m.postTime}
                            )
                          </span>
                          {locked ? (
                            <span
                              className={cn(
                                'px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1',
                                m.status === 'PUBLISHED'
                                  ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                                  : m.status === 'SCHEDULED'
                                    ? 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                                    : m.status === 'GENERATING'
                                      ? 'bg-blue-500/10 text-blue-400 border-blue-500/20 animate-pulse'
                                      : m.status === 'FAILED'
                                        ? 'bg-red-500/10 text-red-400 border-red-500/20'
                                        : 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20',
                              )}
                            >
                              <Lock className="w-2.5 h-2.5" />
                              {m.status === 'PUBLISHED'
                                ? 'Đã đăng bài'
                                : m.status === 'SCHEDULED'
                                  ? 'Đã lên lịch đăng'
                                  : m.status === 'GENERATING'
                                    ? 'Đang tạo bài'
                                    : m.status === 'FAILED'
                                      ? 'Chưa tạo được bài'
                                      : 'Đã qua giờ / Cố định'}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                              Chờ phát hành
                            </span>
                          )}
                          <span className="px-1.5 py-0.5 rounded bg-muted text-[10px] text-muted-foreground">
                            {ASSET_TYPE_OPTIONS.find(o => o.value === m.assetType)?.label ?? m.assetType}
                            {m.assetType !== 'VIDEO' && m.imageCount ? ` ×${m.imageCount}` : ''}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-brand-cyan/10 text-brand-cyan text-[10px] font-medium">
                            {m.mediaModel || (m.assetType === 'VIDEO' ? 'Seedance 2.0' : 'GPT Image 2')}
                            {m.resolution ? ` · ${m.resolution}` : ''}
                            {m.aspectRatio ? ` (${m.aspectRatio})` : ''}
                            {m.durationSeconds ? ` ${m.durationSeconds}s` : ''}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 text-[10px] font-semibold">
                            {Number((m.estimatedCredits ?? calculateMediaCredits(m)) || 0).toLocaleString('vi-VN')}
                            {' '}
                            credits
                          </span>
                        </div>
                        <p className="font-medium text-foreground">{m.topic}</p>
                        <p className="text-[11px] text-muted-foreground line-clamp-1">{m.brief}</p>

                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {locked ? (
                          <div
                            className="p-1.5 rounded-lg text-muted-foreground/40 cursor-not-allowed"
                            title="Cột mốc này đã đăng hoặc đang xử lý, không thể chỉnh sửa"
                          >
                            <Lock className="w-3.5 h-3.5" />
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEditMilestone(index, m)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors"
                              title="Chỉnh sửa cột mốc"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteMilestone(index)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer transition-colors"
                              title="Xóa cột mốc"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )
                })()}
              </div>
            ))
          )}
        </div>

        {/* Milestones Pagination Bar (12 rows / page) */}
        {filteredAndSortedMilestones.length > MILESTONES_PER_PAGE && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 px-1 border-t border-border/60 text-xs">
            <span className="text-muted-foreground">
              Hiển thị
              {' '}
              <strong className="text-foreground">
                {(milestonePage - 1) * MILESTONES_PER_PAGE + 1}
              </strong>
              {' - '}
              <strong className="text-foreground">
                {Math.min(milestonePage * MILESTONES_PER_PAGE, filteredAndSortedMilestones.length)}
              </strong>
              {' / '}
              <strong className="text-foreground">{filteredAndSortedMilestones.length}</strong>
              {' '}
              cột mốc (12 cột mốc / trang)
            </span>

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMilestonePage(p => Math.max(1, p - 1))}
                disabled={milestonePage <= 1}
                className="h-8 px-2.5 cursor-pointer disabled:cursor-not-allowed"
                title="Trang trước"
              >
                <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                Trước
              </Button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setMilestonePage(p)}
                    className={cn(
                      'w-8 h-8 rounded-lg text-xs font-medium transition-all cursor-pointer border',
                      p === milestonePage
                        ? 'bg-foreground text-background font-bold border-foreground shadow-xs'
                        : 'bg-card text-muted-foreground hover:text-foreground hover:bg-muted border-border/60',
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setMilestonePage(p => Math.min(totalPages, p + 1))}
                disabled={milestonePage >= totalPages}
                className="h-8 px-2.5 cursor-pointer disabled:cursor-not-allowed"
                title="Trang kế tiếp"
              >
                Sau
                <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default CampaignDetailCore
