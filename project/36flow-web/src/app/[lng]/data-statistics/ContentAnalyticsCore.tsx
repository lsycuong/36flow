'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  BarChart2,
  Calendar,
  Eye,
  FileText,
  Filter,
  Heart,
  Layers,
  Loader2,
  MessageCircle,
  RefreshCw,
  Share2,
  Star,
  TrendingUp,
  Zap,
} from 'lucide-react'
import type { ContentAnalyticsOverviewVo } from '@/api/analytics/analytics.types'
import type { PlatType } from '@/app/config/platConfig'
import { apiGetContentAnalyticsOverview } from '@/api/analytics/analytics.api'
import { useTransClient } from '@/app/i18n/client'
import { PlatformIcon } from '@/components/common/PlatformIcon'
import { useBusinessStore } from '@/store/business'
import { cn } from '@/utils/className'
import { toast } from '@/utils/ui/toast'

interface ContentAnalyticsCoreProps {
  lng: string
}

type MetricTab = 'views' | 'like' | 'comment' | 'share' | 'favorite'

export function ContentAnalyticsCore({ lng }: ContentAnalyticsCoreProps) {
  const { t } = useTransClient('dataStatistics')
  const activeBusinessId = useBusinessStore(state => state.activeBusinessId)
  const businesses = useBusinessStore(state => state.businesses)
  const activeBusiness = businesses.find(b => b.id === activeBusinessId) || businesses[0]

  const PLATFORM_OPTIONS = [
    { value: 'all', label: t('allPlatforms') || 'All Platforms' },
    { value: 'tiktok', label: 'TikTok' },
    { value: 'facebook', label: 'Facebook' },
    { value: 'youtube', label: 'YouTube' },
    { value: 'instagram', label: 'Instagram' },
    { value: 'douyin', label: 'Douyin' },
    { value: 'xhs', label: 'Rednote (XHS)' },
    { value: 'kwai', label: 'Kwai' },
    { value: 'bilibili', label: 'Bilibili' },
  ]

  const [platform, setPlatform] = useState<string>('all')
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date()
    d.setDate(d.getDate() - 30)
    return d.toISOString().split('T')[0]
  })
  const [endDate, setEndDate] = useState<string>(() => new Date().toISOString().split('T')[0])

  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<ContentAnalyticsOverviewVo | null>(null)
  const [activeTrendMetric, setActiveTrendMetric] = useState<MetricTab>('views')
  const [activeContributionMetric, setActiveContributionMetric] = useState<MetricTab>('views')
  const [activeTopWorksMetric, setActiveTopWorksMetric] = useState<MetricTab>('views')

  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      const res = await apiGetContentAnalyticsOverview({
        platform,
        startDate,
        endDate,
        businessId: activeBusinessId || undefined,
      })
      const resData = (res as any)?.data || res
      if (resData) {
        setData(resData as ContentAnalyticsOverviewVo)
      }
    } catch {
      toast.error(t('fetchError') || 'Không thể tải dữ liệu thống kê phân tích nội dung.')
    } finally {
      setLoading(false)
    }
  }, [platform, startDate, endDate, activeBusinessId, t])

  useEffect(() => {
    loadData()
  }, [loadData])

  const core = data?.coreOverview || {
    publishWork: 0,
    views: 0,
    like: 0,
    comment: 0,
    share: 0,
    favorite: 0,
  }

  const dailyTrend = data?.dailyTrend || []
  const dailyTrendStats = data?.dailyTrendStats || {
    totalGrowth: 0,
    dailyAverage: 0,
    highestGrowthDate: '--',
  }

  const platformContribution = data?.platformContribution || []
  const averageGrowthPerPost = data?.averageGrowthPerPost || []
  const topGrowingWorks = data?.topGrowingWorks || []

  return (
    <div className="min-h-screen w-full bg-background text-foreground p-4 md:p-8 space-y-6 pb-20">
      {/* Top Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-2xl border border-border/60 bg-card shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          {/* Platform Selector */}
          <div className="relative">
            <select
              value={platform}
              onChange={e => setPlatform(e.target.value)}
              className="pl-3.5 pr-8 py-2 text-xs rounded-xl border border-border/60 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand-cyan/20 focus:border-brand-cyan transition-all cursor-pointer font-medium"
            >
              {PLATFORM_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range Inputs */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border/60 bg-background text-xs text-muted-foreground font-medium">
            <Calendar className="w-3.5 h-3.5 text-brand-cyan shrink-0" />
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              className="bg-transparent outline-none text-foreground text-xs"
            />
            <span>—</span>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              className="bg-transparent outline-none text-foreground text-xs"
            />
          </div>

          {/* Query Data Button */}
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-gradient-back text-gradient-foreground font-semibold text-xs hover:opacity-90 active:scale-95 transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Filter className="w-3.5 h-3.5" />}
            <span>{t('queryData') || 'Truy vấn dữ liệu'}</span>
          </button>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="p-2 rounded-xl border border-border/60 bg-background hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
            title={t('refreshTooltip') || 'Tải lại dữ liệu'}
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          </button>
        </div>

        {/* Business Badge & Update Time Info */}
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          {activeBusiness && (
            <div className="px-2.5 py-1 rounded-full bg-brand-cyan/10 border border-brand-cyan/30 text-brand-cyan font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-cyan animate-pulse" />
              <span>{t('workspace') || 'Workspace'}: {activeBusiness.name}</span>
            </div>
          )}
          <span>{t('dataUpdated') || 'Dữ liệu cập nhật lúc'} {data?.updatedAt ? new Date(data.updatedAt).toLocaleTimeString() : (t('justNow') || 'Vừa xong')}</span>
        </div>
      </div>

      {/* SECTION 1: Core Overview */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Zap className="w-4 h-4 text-brand-cyan" />
          <span>{t('coreOverview') || 'Tổng quan chỉ số cốt lõi'}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Publish Work */}
          <div className="p-4 rounded-2xl border border-border/60 bg-card space-y-2 shadow-sm">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <FileText className="w-3.5 h-3.5 text-blue-400" />
              <span>{t('publishWork') || 'Tác phẩm xuất bản'}</span>
            </div>
            <div className="text-2xl font-bold text-foreground">{core.publishWork}</div>
          </div>

          {/* Views */}
          <div className="p-4 rounded-2xl border border-border/60 bg-card space-y-2 shadow-sm">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Eye className="w-3.5 h-3.5 text-purple-400" />
              <span>{t('views') || 'Lượt xem'}</span>
            </div>
            <div className="text-2xl font-bold text-foreground">{core.views.toLocaleString()}</div>
          </div>

          {/* Like */}
          <div className="p-4 rounded-2xl border border-border/60 bg-card space-y-2 shadow-sm">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Heart className="w-3.5 h-3.5 text-rose-400" />
              <span>{t('like') || 'Lượt thích'}</span>
            </div>
            <div className="text-2xl font-bold text-foreground">{core.like.toLocaleString()}</div>
          </div>

          {/* Comment */}
          <div className="p-4 rounded-2xl border border-border/60 bg-card space-y-2 shadow-sm">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('comment') || 'Bình luận'}</span>
            </div>
            <div className="text-2xl font-bold text-foreground">{core.comment.toLocaleString()}</div>
          </div>

          {/* Share */}
          <div className="p-4 rounded-2xl border border-border/60 bg-card space-y-2 shadow-sm">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Share2 className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('share') || 'Chia sẻ'}</span>
            </div>
            <div className="text-2xl font-bold text-foreground">{core.share.toLocaleString()}</div>
          </div>

          {/* Favorite */}
          <div className="p-4 rounded-2xl border border-border/60 bg-card space-y-2 shadow-sm">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Star className="w-3.5 h-3.5 text-yellow-400" />
              <span>{t('favorite') || 'Yêu thích'}</span>
            </div>
            <div className="text-2xl font-bold text-foreground">{core.favorite.toLocaleString()}</div>
          </div>
        </div>
      </div>

      {/* SECTION 2: Daily Growth Trend */}
      <div className="p-5 rounded-2xl border border-border/60 bg-card space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <TrendingUp className="w-4 h-4 text-brand-cyan" />
            <span>{t('dailyGrowthTrend') || 'Xu hướng tăng trưởng theo ngày'}</span>
          </div>

          {/* Metric Toggle Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/40 border border-border/40 text-xs">
            {[
              { id: 'views', label: 'Views', icon: Eye },
              { id: 'like', label: 'Like', icon: Heart },
              { id: 'comment', label: 'Comment', icon: MessageCircle },
              { id: 'share', label: 'Share', icon: Share2 },
              { id: 'favorite', label: 'Favorite', icon: Star },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTrendMetric(tab.id as MetricTab)}
                className={cn(
                  'px-3 py-1.5 rounded-lg transition-all cursor-pointer text-xs font-medium flex items-center gap-1.5',
                  activeTrendMetric === tab.id
                    ? 'bg-brand-cyan text-zinc-950 font-semibold shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <tab.icon className="w-3 h-3" />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Right Summary Badges */}
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <div>
              {t('totalGrowth') || 'Total growth'} <span className="font-bold text-foreground">{dailyTrendStats.totalGrowth}</span>
            </div>
            <div>
              {t('dailyAverage') || 'Daily average'} <span className="font-bold text-foreground">{dailyTrendStats.dailyAverage}</span>
            </div>
            <div>
              {t('highestGrowthDate') || 'Highest-growth date'} <span className="font-bold text-foreground">{dailyTrendStats.highestGrowthDate}</span>
            </div>
          </div>
        </div>

        {/* Daily Trend Chart (SVG Visualization) */}
        {dailyTrend.length === 0 ? (
          <div className="py-16 text-center text-xs text-muted-foreground">{t('noData') || 'No data'}</div>
        ) : (
          <div className="w-full h-52 relative pt-4">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 600 140" preserveAspectRatio="none">
              <line x1="0" y1="20" x2="600" y2="20" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 3" />
              <line x1="0" y1="70" x2="600" y2="70" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 3" />
              <line x1="0" y1="120" x2="600" y2="120" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 3" />

              {/* Trend Polyline */}
              <path
                d={dailyTrend.map((d, i) => {
                  const x = (i / Math.max(1, dailyTrend.length - 1)) * 600
                  const val = Number((d as any)[activeTrendMetric] || 0)
                  const maxVal = Math.max(1, ...dailyTrend.map(t => Number((t as any)[activeTrendMetric] || 0)))
                  const y = 120 - (val / maxVal) * 100
                  return `${i === 0 ? 'M' : 'L'} ${x} ${y}`
                }).join(' ')}
                fill="none"
                stroke="#06b6d4"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-2">
              {dailyTrend.map(d => (
                <span key={d.date}>{d.date}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* SECTION 3: Platform Contribution & Average Growth Per Post */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Platform Contribution */}
        <div className="p-5 rounded-2xl border border-border/60 bg-card space-y-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <BarChart2 className="w-4 h-4 text-purple-400" />
              <span>{t('platformContribution') || 'Platform contribution'}</span>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/40 border border-border/40 text-[11px]">
              {['views', 'like', 'comment', 'share'].map(tab => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveContributionMetric(tab as MetricTab)}
                  className={cn(
                    'px-2 py-1 rounded-lg transition-all cursor-pointer font-medium capitalize',
                    activeContributionMetric === tab
                      ? 'bg-foreground text-background font-semibold shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {platformContribution.length === 0 ? (
            <div className="py-16 text-center text-xs text-muted-foreground">{t('noData') || 'No data'}</div>
          ) : (
            <div className="space-y-3 pt-2">
              {platformContribution.map(item => (
                <div key={item.platform} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-medium">
                      <PlatformIcon platform={item.platform as PlatType} width={16} height={16} />
                      <span className="capitalize">{item.platform}</span>
                    </div>
                    <span className="font-bold text-foreground">{(item as any)[activeContributionMetric] || 0}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-brand-cyan to-purple-500 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, item.percent || 10)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Average Growth Per Post */}
        <div className="p-5 rounded-2xl border border-border/60 bg-card space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Layers className="w-4 h-4 text-emerald-400" />
              <span>{t('avgGrowthPerPost') || 'Average growth per post'}</span>
            </div>
          </div>

          {averageGrowthPerPost.length === 0 ? (
            <div className="py-16 text-center text-xs text-muted-foreground">{t('noData') || 'No data'}</div>
          ) : (
            <div className="space-y-4 pt-2">
              {averageGrowthPerPost.map(item => (
                <div key={item.platform} className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between font-medium">
                    <div className="flex items-center gap-2">
                      <PlatformIcon platform={item.platform as PlatType} width={16} height={16} />
                      <span className="capitalize">{item.platform}</span>
                    </div>
                    <span className="text-muted-foreground">Avg Views: <strong className="text-foreground">{item.avgViews}</strong></span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, item.avgViews * 2)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* SECTION 4: Top-Growing Works */}
      <div className="p-5 rounded-2xl border border-border/60 bg-card space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <TrendingUp className="w-4 h-4 text-amber-400" />
            <span>{t('topPerformingWorks') || 'Top-growing works'}</span>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/40 border border-border/40 text-xs">
            {[
              { id: 'views', label: t('views') || 'Views' },
              { id: 'like', label: t('like') || 'Like' },
              { id: 'comment', label: t('comment') || 'Comment' },
              { id: 'share', label: t('share') || 'Share' },
              { id: 'favorite', label: t('favorite') || 'Favorite' },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTopWorksMetric(tab.id as MetricTab)}
                className={cn(
                  'px-3 py-1.5 rounded-lg transition-all cursor-pointer font-medium capitalize',
                  activeTopWorksMetric === tab.id
                    ? 'bg-foreground text-background font-semibold shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {topGrowingWorks.length === 0 ? (
          <div className="py-16 text-center text-xs text-muted-foreground">{t('noWorks') || 'No published content found.'}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-border/60 text-muted-foreground font-semibold">
                  <th className="py-2.5 px-3">{t('publishWork') || 'Tác phẩm / Bài viết'}</th>
                  <th className="py-2.5 px-3">Kênh / Nền tảng</th>
                  <th className="py-2.5 px-3 text-center">Thời gian đăng</th>
                  <th className="py-2.5 px-3 text-right">{t('views') || 'Lượt xem'}</th>
                  <th className="py-2.5 px-3 text-right">{t('like') || 'Lượt thích'}</th>
                  <th className="py-2.5 px-3 text-right">{t('comment') || 'Bình luận'}</th>
                  <th className="py-2.5 px-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {topGrowingWorks.map((work) => (
                  <tr key={work.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        {work.coverUrl ? (
                          <img src={work.coverUrl} alt={work.title} className="w-10 h-10 rounded-lg object-cover border border-border/40 shrink-0" />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center text-muted-foreground font-bold shrink-0">
                            DOC
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate max-w-xs">{work.title}</p>
                          <p className="text-[11px] text-muted-foreground truncate max-w-xs">{work.desc || 'Nội dung đăng tự động'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <PlatformIcon platform={(work.accountType || 'tiktok') as PlatType} width={16} height={16} />
                        <span className="capitalize font-medium">{work.accountType}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center text-muted-foreground">
                      {work.publishTime ? new Date(work.publishTime).toLocaleDateString() : '--'}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-foreground">
                      {work.views.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-rose-400">
                      {work.like.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-emerald-400">
                      {work.comment.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {work.workLink ? (
                        <a
                          href={work.workLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-muted hover:bg-brand-cyan/20 hover:text-brand-cyan text-muted-foreground text-[11px] font-medium transition-all inline-block"
                        >
                          {t('view') || 'Xem bài đăng'}
                        </a>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">--</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default ContentAnalyticsCore
