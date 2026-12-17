'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  BarChart2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  Loader2,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'
import { apiDeleteCampaign, apiGetCampaigns, apiToggleCampaign } from '@/api/campaign/campaign.api'
import { useTransClient } from '@/app/i18n/client'
import { cn } from '@/utils/className'
import { CampaignsSummary } from './components/CampaignsSummary'
import { CreateCampaignModal } from './components/CreateCampaignModal'
import { PostsScheduleList } from './components/PostsScheduleList'

export interface CampaignItem {
  id: string
  name: string
  objective: string
  status: 'RUNNING' | 'PAUSED' | 'DRAFT' | 'COMPLETED'
  publishedPosts: number
  totalPosts: number
  connectedPages: number
  nextPostTime: string
  createdAt: string
}

export interface ScheduledPost {
  id: string
  campaignName: string
  pageName: string
  platform: string
  topic: string
  brief: string
  postTime: string
  assetType: 'SINGLE_IMAGE' | 'MULTI_IMAGE' | 'VIDEO'
  status: 'SCHEDULED' | 'PUBLISHED' | 'FAILED'
}

export function CampaignsCore() {
  const { t } = useTransClient(['campaign'])
  const params = useParams() as { lng: string }
  const [activeTab, setActiveTab] = useState<'campaigns' | 'posts'>('campaigns')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([])
  const [loading, setLoading] = useState(true)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([])

  const fetchCampaigns = () => {
    setLoading(true)
    apiGetCampaigns()
      .then((res: any) => {
        let list: any[] = []
        if (Array.isArray(res)) list = res
        else if (res?.data && Array.isArray(res.data)) list = res.data
        else if (Array.isArray(res?.items)) list = res.items
        setCampaigns(list)

        // Flatten all milestones across campaigns into scheduledPosts
        const posts: ScheduledPost[] = []
        for (const camp of list) {
          const milestones = camp.dailyMilestones || []
          for (const m of milestones) {
            const mDate = m.scheduledDate ? new Date(m.scheduledDate) : null
            let timeStr = m.postTime || '19:00'
            if (mDate) {
              const dStr = mDate.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
              const tStr = m.postTime || mDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
              timeStr = `${dStr} ${tStr}`
            }

            const rawStatus = String(m.status || '').toUpperCase()
            const postStatus = rawStatus === 'PUBLISHED'
              ? 'PUBLISHED'
              : rawStatus === 'FAILED'
                ? 'FAILED'
                : 'SCHEDULED'

            posts.push({
              id: String(m.id || m._id || `${camp.id}-${m.dayNumber}`),
              campaignName: camp.name || 'Chiến dịch',
              pageName: camp.name || 'Kênh truyền thông',
              platform: Array.isArray(camp.pages) && camp.pages.some((p: string) => p.includes('tiktok')) ? 'TikTok & Facebook' : 'Đa kênh',
              topic: m.topic || 'Bài đăng chiến dịch',
              brief: m.brief || '',
              postTime: timeStr,
              assetType: m.assetType || 'SINGLE_IMAGE',
              status: postStatus,
            })
          }
        }
        setScheduledPosts(posts)
      })
      .catch(() => { })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchCampaigns()
  }, [])

  const handleCreateSuccess = (newCampaign: CampaignItem) => {
    setCampaigns(prev => [newCampaign, ...prev])
    fetchCampaigns()
  }

  const toggleCampaignStatus = async (id: string) => {
    setTogglingId(id)
    try {
      const res: any = await apiToggleCampaign(id)
      if (res && typeof res === 'object' && 'code' in res && res.code !== 0) return
      setCampaigns(prev =>
        prev.map((c) => {
          if (c.id === id) {
            const nextStatus = c.status === 'RUNNING' ? 'PAUSED' : 'RUNNING'
            toast.success(nextStatus === 'RUNNING' ? (t('toast.activated') || 'Chiến dịch đã được kích hoạt') : (t('toast.paused') || 'Chiến dịch đã tạm dừng'))
            return { ...c, status: nextStatus }
          }
          return c
        }),
      )
    }
    catch (e: any) {
      toast.error(e?.message || (t('toast.toggleError') || 'Có lỗi khi cập nhật trạng thái'))
    }
    finally {
      setTogglingId(null)
    }
  }

  const deleteCampaign = async (id: string) => {
    if (!confirm(t('campaign.deleteConfirm') || 'Bạn có chắc chắn muốn xóa chiến dịch này không?')) return
    setDeletingId(id)
    try {
      const res: any = await apiDeleteCampaign(id)
      if (res && typeof res === 'object' && 'code' in res && res.code !== 0) return
      setCampaigns(prev => prev.filter(c => c.id !== id))
      toast.success(t('toast.deleted') || 'Đã xóa chiến dịch thành công')
    }
    catch (e: any) {
      toast.error(e?.message || (t('toast.deleteError') || 'Không thể xóa chiến dịch'))
    }
    finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="mx-auto p-4 md:p-6 lg:p-8 space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {t('header.title') || 'Chiến Dịch Tự Động Hóa'}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-foreground/10 text-foreground border border-border">
              {t('header.badge') || 'AI Autopilot'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {t('header.subtitle') || 'Lập kế hoạch nội dung dài hạn, đồng bộ đa kênh và tự động phân phối tương tác.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchCampaigns}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-border/80 bg-background text-muted-foreground hover:text-foreground hover:bg-muted/50 disabled:opacity-50 transition-all cursor-pointer shadow-2xs"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
            <span>{t('actions.refresh') || 'Làm mới'}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-foreground text-background hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('actions.aiNewCampaign') || 'Tạo Chiến Dịch Mới'}</span>
          </button>
        </div>
      </div>

      {/* ── Summary Cards ── */}
      {(() => {
        const totalUniquePages = new Set(
          campaigns.flatMap((c: any) => (Array.isArray(c.pages) ? c.pages : [])),
        ).size
        const runningCount = campaigns.filter(c => c.status === 'RUNNING').length || campaigns.length
        const scheduledCount = scheduledPosts.filter(p => p.status === 'SCHEDULED').length
        const publishedCount = scheduledPosts.filter(p => p.status === 'PUBLISHED').length || campaigns.reduce((acc, c) => acc + (c.publishedPosts || 0), 0)

        return (
          <CampaignsSummary
            totalCampaigns={runningCount}
            scheduledPosts={scheduledCount}
            publishedPosts={publishedCount}
            connectedPages={totalUniquePages}
          />
        )
      })()}

      {/* ── Tab Bar ── */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/40 border border-border/60 w-fit">
        {(['campaigns', 'posts'] as const).map(tab => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={cn(
              'px-4 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-all',
              activeTab === tab
                ? 'bg-background text-foreground shadow-2xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {tab === 'campaigns'
              ? `${t('tabs.campaigns') || 'Danh Sách Chiến Dịch'} (${campaigns.length})`
              : `${t('tabs.posts') || 'Lịch Bài Đăng'} (${scheduledPosts.length})`}
          </button>
        ))}
      </div>

      {/* ── Campaigns Tab ── */}
      {activeTab === 'campaigns' && (
        <div className="space-y-3">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-32 rounded-2xl border border-border/50 bg-card/50 animate-pulse" />
              ))}
            </div>
          ) : campaigns.length === 0 ? (
            <div className="p-12 rounded-2xl border border-dashed border-border/80 bg-card/40 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-muted/60 border border-border/70 text-foreground flex items-center justify-center mx-auto">
                <Layers className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold text-foreground">
                  {t('empty.campaignsTitle') || 'Chưa có chiến dịch nào'}
                </h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
                  {t('empty.campaignsDesc') || 'Khởi tạo chiến dịch tự động đầu tiên để AI lên kế hoạch nội dung, sản xuất hình ảnh, video và quản lý lịch xuất bản.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-foreground text-background hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('actions.aiEmptyPlan') || 'Tạo Chiến Dịch Đầu Tiên'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {campaigns.map((camp) => {
                const total = camp.totalPosts || (camp as any).dailyMilestones?.length || 1
                const published = camp.publishedPosts || (camp as any).dailyMilestones?.filter((m: any) => m.status === 'PUBLISHED')?.length || 0
                const progress = Math.min(100, Math.round((published / total) * 100))
                const isRunning = camp.status === 'RUNNING'
                const isDraft = camp.status === 'DRAFT'
                const connectedCount = Array.isArray((camp as any).pages) ? (camp as any).pages.length : (camp.connectedPages || 0)

                let computedNextTime = camp.nextPostTime
                if (!computedNextTime && Array.isArray((camp as any).dailyMilestones)) {
                  const upcoming = (camp as any).dailyMilestones
                    .filter((m: any) => m.status === 'PENDING' || m.status === 'SCHEDULED')
                    .sort((a: any, b: any) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime())[0]

                  if (upcoming?.scheduledDate) {
                    const d = new Date(upcoming.scheduledDate)
                    const isToday = d.toDateString() === new Date().toDateString()
                    const timeOnly = upcoming.postTime || d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                    computedNextTime = isToday ? `Hôm nay ${timeOnly}` : `${d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })} ${timeOnly}`
                  }
                }

                return (
                  <div
                    key={camp.id}
                    className="relative p-5 rounded-2xl border border-border/70 bg-card/70 hover:bg-card/95 hover:border-foreground/20 transition-all shadow-2xs group"
                  >
                    {/* Clickable overlay */}
                    <Link
                      href={`/${params.lng}/campaigns/${camp.id}`}
                      className="absolute inset-0 z-0 rounded-2xl"
                      aria-label={`Chi tiết chiến dịch ${camp.name}`}
                    />

                    {/* Top row */}
                    <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-semibold text-foreground group-hover:text-foreground transition-colors truncate">
                            {camp.name || '(Chiến dịch chưa đặt tên)'}
                          </h3>
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border',
                              isDraft
                                ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
                                : isRunning
                                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
                            )}
                          >
                            <span
                              className={cn(
                                'w-1.5 h-1.5 rounded-full',
                                isDraft ? 'bg-indigo-500' : isRunning ? 'bg-emerald-500' : 'bg-amber-500',
                              )}
                            />
                            {isDraft
                              ? (t('detail.statusDraft') || 'Bản nháp')
                              : isRunning
                                ? (t('campaign.statusRunning') || 'Đang chạy')
                                : (t('campaign.statusPaused') || 'Tạm dừng')}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-1">{camp.objective}</p>
                      </div>

                      {/* Action buttons */}
                      <div className="relative z-10 flex items-center gap-1.5 shrink-0">
                        {isDraft ? (
                          <Link
                            href={`/${params.lng}/campaigns/${camp.id}`}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-lg border border-border bg-background hover:bg-muted text-foreground transition-all cursor-pointer"
                            onClick={e => e.stopPropagation()}
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Chỉnh sửa nháp</span>
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault()
                              toggleCampaignStatus(camp.id)
                            }}
                            disabled={togglingId === camp.id}
                            className={cn(
                              'flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-lg border transition-all cursor-pointer shadow-2xs',
                              isRunning
                                ? 'border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10'
                                : 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10',
                              togglingId === camp.id && 'opacity-60 cursor-not-allowed',
                            )}
                          >
                            {togglingId === camp.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : isRunning ? (
                              <Pause className="w-3 h-3" />
                            ) : (
                              <Play className="w-3 h-3" />
                            )}
                            <span>{isRunning ? (t('campaign.pause') || 'Tạm dừng') : (t('campaign.activate') || 'Kích hoạt')}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault()
                            deleteCampaign(camp.id)
                          }}
                          disabled={deletingId === camp.id}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer transition-colors disabled:opacity-60"
                          title="Xóa chiến dịch"
                        >
                          {deletingId === camp.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <Link
                          href={`/${params.lng}/campaigns/${camp.id}`}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors"
                          onClick={e => e.stopPropagation()}
                          title="Xem chi tiết"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="relative z-10 space-y-1.5 mb-4">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground font-medium">Tiến độ xuất bản</span>
                        <span className="font-mono font-semibold text-foreground">
                          {published}/{total} bài · {progress}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all duration-700',
                            isDraft ? 'bg-indigo-500' : isRunning ? 'bg-foreground' : 'bg-muted-foreground',
                          )}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Info row */}
                    <div className="relative z-10 flex flex-wrap gap-x-5 gap-y-1 text-[11px]">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        <span>Bài kế tiếp:</span>
                        <span className="font-medium text-foreground">
                          {computedNextTime || (t('campaign.infoNextDefault') || 'Chờ xếp lịch')}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <BarChart2 className="w-3 h-3" />
                        <span>Kênh kết nối:</span>
                        <span className="font-medium text-foreground">
                          {connectedCount} kênh
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Posts Tab ── */}
      {activeTab === 'posts' && <PostsScheduleList posts={scheduledPosts} />}

      {/* ── Create Modal ── */}
      <CreateCampaignModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleCreateSuccess}
      />
    </div>
  )
}

export default CampaignsCore