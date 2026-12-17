'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  CreditCard,
  Eye,
  Filter,
  History,
  Info,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Video,
  Wallet,
  Zap,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { getCreditAnalyticsApi, getCreditLogsApi } from '@/api/credits/credits.api'
import type {
  CreditAnalyticsResponse,
  CreditLogItem,
  CreditLogsResponse,
} from '@/api/credits/credits.types'
import { Button } from '@/components/ui/button'
import { useTransClient } from '@/app/i18n/client'
import { useSettingsModalStore } from '@/store/settingsModal'
import { useUserStore } from '@/store/user'
import { cn } from '@/utils/className'
import { toast } from '@/utils/ui/toast'

type TimeframeFilter = '7d' | '30d' | 'this_month'
type BreakdownView = 'model' | 'category'
type LogTypeFilter = 'ALL' | 'TOP_UP' | 'AI_VIDEO' | 'AI_IMAGE'

export function PointsTab() {
  const { t } = useTransClient('settings')
  const router = useRouter()
  const closeSettings = useSettingsModalStore(state => state.closeSettings)
  const creditsBalance = useUserStore(state => state.creditsBalance)
  const fetchCreditsBalance = useUserStore(state => state.fetchCreditsBalance)
  const userInfo = useUserStore(state => state.userInfo)

  const [timeframe, setTimeframe] = useState<TimeframeFilter>('30d')
  const [breakdownView, setBreakdownView] = useState<BreakdownView>('model')
  const [logTypeFilter, setLogTypeFilter] = useState<LogTypeFilter>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)

  // Data states
  const [analytics, setAnalytics] = useState<CreditAnalyticsResponse | null>(null)
  const [logsData, setLogsData] = useState<CreditLogsResponse | null>(null)
  const [loadingAnalytics, setLoadingAnalytics] = useState(true)
  const [loadingLogs, setLoadingLogs] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [hoveredTrendIndex, setHoveredTrendIndex] = useState<number | null>(null)

  // 1. Fetch live analytics from backend
  const loadAnalytics = useCallback(async (tf: TimeframeFilter) => {
    try {
      setLoadingAnalytics(true)
      const data = await getCreditAnalyticsApi(tf)
      if (data) {
        setAnalytics(data)
      }
    } catch (err) {
      console.error('Failed loading credit analytics:', err)
    } finally {
      setLoadingAnalytics(false)
    }
  }, [])

  // 2. Fetch live logs from backend
  const loadLogs = useCallback(async (type: LogTypeFilter, page: number) => {
    try {
      setLoadingLogs(true)
      const data = await getCreditLogsApi({
        type: type === 'ALL' ? undefined : type,
        page,
        pageSize: 15,
        timeframe,
      })
      if (data) {
        setLogsData(data)
      }
    } catch (err) {
      console.error('Failed loading credit logs:', err)
    } finally {
      setLoadingLogs(false)
    }
  }, [timeframe])

  useEffect(() => {
    loadAnalytics(timeframe)
  }, [timeframe, loadAnalytics])

  useEffect(() => {
    loadLogs(logTypeFilter, currentPage)
  }, [logTypeFilter, currentPage, loadLogs])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await Promise.all([
      fetchCreditsBalance?.(),
      loadAnalytics(timeframe),
      loadLogs(logTypeFilter, currentPage),
    ])
    setIsRefreshing(false)
    toast.success('Đã làm mới dữ liệu thống kê số dư!')
  }

  // Filter logs locally by search query if any
  const filteredLogs = useMemo(() => {
    if (!logsData?.items) return []
    if (!searchQuery.trim()) return logsData.items
    const q = searchQuery.toLowerCase()
    return logsData.items.filter(
      item =>
        item.title.toLowerCase().includes(q)
        || item.description.toLowerCase().includes(q)
        || item.id.toLowerCase().includes(q),
    )
  }, [logsData?.items, searchQuery])

  // Chuẩn bị SVG Points cho Consumption Trend
  const trendPoints = analytics?.consumptionTrend || []
  const maxTrendVal = useMemo(() => {
    if (trendPoints.length === 0) return 100
    const max = Math.max(...trendPoints.map(p => p.total), 100)
    return Math.ceil(max * 1.15)
  }, [trendPoints])

  return (
    <div className="space-y-6 text-foreground pb-6">
      {/* ── Top Header Toolbar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-border/40">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-500" />
            {t('pointsTab.title') || 'Trung Tâm Quản Lý & Nhật Ký Credits'}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t('pointsTab.desc') || 'Theo dõi chi tiết số dư, tỷ trọng phân bổ mô hình AI và lịch sử tiêu thụ theo thời gian thực.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="h-8 text-xs font-medium cursor-pointer border-border/60 hover:bg-muted/40"
          >
            <RefreshCw className={cn('w-3.5 h-3.5 mr-1.5', isRefreshing && 'animate-spin')} />
            {t('pointsTab.refresh') || 'Làm mới'}
          </Button>

          <Button
            size="sm"
            onClick={() => {
              closeSettings()
              router.push('/pricing')
            }}
            className="h-8 text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 cursor-pointer shadow-xs"
          >
            <Wallet className="w-3.5 h-3.5 mr-1.5" />
            {t('pointsTab.topup') || 'Nạp Credit'}
            <ArrowUpRight className="w-3 h-3 ml-0.5" />
          </Button>
        </div>
      </div>

      {/* ── Monthly Post Quota Highlight Banner ── */}
      <div className="p-3.5 sm:p-4 rounded-2xl border border-blue-500/25 bg-blue-50/50 dark:bg-blue-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Send className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-bold text-foreground">Hạn Mức Đăng Bài MXH Miễn Phí</span>
              <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-500/15 px-2 py-0.5 rounded-full">
                Làm mới vào ngày 1 hàng tháng
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Đã dùng: <strong className="text-foreground font-mono">{Number((userInfo as any)?.publishedThisMonth ?? 0)}</strong> / <strong className="text-foreground font-mono">{Number((userInfo as any)?.monthlyQuota ?? 300)}</strong> bài (Còn lại <span className="text-emerald-500 font-bold font-mono">{Number((userInfo as any)?.remainingFreePosts ?? 300)}</span> bài miễn phí)
            </p>
          </div>
        </div>
      </div>

      {/* ── Top 4 Key Metric Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Card 1: Số dư hiện tại */}
        <div className="p-4 rounded-2xl border border-border/60 bg-card flex flex-col justify-between space-y-2 relative overflow-hidden group hover:border-border transition-all">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              {t('pointsTab.availableBalance') || 'Số dư khả dụng'}
            </span>
            <span className="text-[10px] font-semibold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              {t('pointsTab.rateUnit') || '1 cr = 1 VNĐ'}
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold font-mono tracking-tight text-foreground">
              {(analytics?.summary.currentBalance ?? creditsBalance ?? 0).toLocaleString('vi-VN')}
            </span>
            <span className="text-xs text-muted-foreground font-mono">cr</span>
          </div>
          <p className="text-[10px] text-muted-foreground">
            {t('pointsTab.neverExpires') || 'Vĩnh viễn không hết hạn sử dụng'}
          </p>
        </div>

        {/* Card 2: Tiêu thụ tháng này */}
        <div className="p-4 rounded-2xl border border-border/60 bg-card flex flex-col justify-between space-y-2 group hover:border-border transition-all">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-brand-cyan" />
              {t('pointsTab.spentThisMonth') || 'Đã tiêu tháng này'}
            </span>
            <span className="text-[10px] text-muted-foreground font-medium">
              {t('pointsTab.monthPrefix') ? `${t('pointsTab.monthPrefix')} ${new Date().getMonth() + 1}` : `Tháng ${new Date().getMonth() + 1}`}
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold font-mono tracking-tight text-foreground">
              {(analytics?.summary.thisMonthSpent ?? 0).toLocaleString('vi-VN')}
            </span>
            <span className="text-xs text-muted-foreground font-mono">cr</span>
          </div>
          <div className="flex items-center gap-1 text-[11px]">
            {(analytics?.summary.growthPercent ?? 0) >= 0 ? (
              <span className="text-emerald-500 flex items-center font-semibold">
                <ArrowUpRight className="w-3 h-3 mr-0.5" />
                +{analytics?.summary.growthPercent}%
              </span>
            ) : (
              <span className="text-rose-500 flex items-center font-semibold">
                <ArrowDownRight className="w-3 h-3 mr-0.5" />
                {analytics?.summary.growthPercent}%
              </span>
            )}
            <span className="text-muted-foreground text-[10px]">
              {t('pointsTab.vsLastMonth') || 'so với tháng trước'} ({analytics?.summary.lastMonthSpent?.toLocaleString('vi-VN') || 0} cr)
            </span>
          </div>
        </div>

        {/* Card 3: Tổng nạp qua VietQR */}
        <div className="p-4 rounded-2xl border border-border/60 bg-card flex flex-col justify-between space-y-2 group hover:border-border transition-all">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
              {t('pointsTab.totalDeposited') || 'Tổng nạp tích lũy'}
            </span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500/80" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold font-mono tracking-tight text-emerald-400">
              {(analytics?.summary.totalTopUp ?? 0).toLocaleString('vi-VN')}
            </span>
            <span className="text-xs text-muted-foreground font-mono">cr</span>
          </div>
          <p className="text-[10px] text-muted-foreground">
            {t('pointsTab.autoVietQR') || 'Khớp lệnh tự động NAPAS 24/7'}
          </p>
        </div>

        {/* Card 4: Tổng tác vụ AI */}
        <div className="p-4 rounded-2xl border border-border/60 bg-card flex flex-col justify-between space-y-2 group hover:border-border transition-all">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              {t('pointsTab.totalTasks') || 'Tổng tác vụ AI'}
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold font-mono tracking-tight text-foreground">
              {(analytics?.summary.totalCalls ?? 0).toLocaleString('vi-VN')}
            </span>
            <span className="text-xs text-muted-foreground">lượt</span>
          </div>
          <p className="text-[10px] text-muted-foreground">
            {analytics?.summary.totalCalls || 0} AI calls
          </p>
        </div>
      </div>

      {/* ── Consumption Trend Interactive Chart ── */}
      <div className="p-5 rounded-2xl border border-border/60 bg-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-brand-cyan" />
              <h3 className="text-sm font-semibold text-foreground">
                {t('pointsTab.consumptionTrend') || 'Biểu Đồ Tiêu Thụ Theo Ngày'}
              </h3>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {t('pointsTab.consumptionTrendDesc') || 'Phân tích xu hướng dùng credit theo từng ngày dựa trên dữ liệu tác vụ thực tế'}
            </p>
          </div>

          {/* Timeframe Selector */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-background border border-border/60 text-xs">
            {[
              { id: '7d', label: t('pointsTab.days7') || '7 ngày qua' },
              { id: '30d', label: t('pointsTab.days30') || '30 ngày qua' },
              { id: 'this_month', label: t('pointsTab.thisMonth') || 'Tháng này' },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTimeframe(tab.id as TimeframeFilter)}
                className={cn(
                  'px-3 py-1.5 rounded-lg transition-all cursor-pointer text-xs font-medium',
                  timeframe === tab.id
                    ? 'bg-foreground text-background shadow-xs font-semibold'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Categories Legend */}
        <div className="flex items-center gap-4 text-xs flex-wrap pt-1">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-pink-500" />
            <span className="text-muted-foreground text-[11px]">AI Video</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
            <span className="text-muted-foreground text-[11px]">AI Image</span>
          </div>
          <div className="flex items-center gap-1.5 ml-auto">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 rounded-full shadow-xs">
              <Sparkles className="w-3 h-3 text-emerald-400" />
              {t('pointsTab.freeChat') || 'Chat AI & Agent Tools: Miễn phí 100%'}
            </span>
          </div>
        </div>

        {/* Dynamic SVG Chart */}
        <div className="w-full relative pt-2">
          {loadingAnalytics ? (
            <div className="w-full h-44 flex items-center justify-center text-xs text-muted-foreground gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-foreground" />
              <span>{t('pointsTab.loadingData') || 'Đang tính toán dữ liệu tiêu thụ...'}</span>
            </div>
          ) : trendPoints.length === 0 ? (
            <div className="w-full h-44 flex flex-col items-center justify-center text-xs text-muted-foreground">
              <span>{t('pointsTab.noData') || 'Chưa có phát sinh tiêu thụ credit trong khoảng thời gian này.'}</span>
            </div>
          ) : (
            <div className="w-full h-48 relative">
              <svg className="w-full h-full overflow-visible" viewBox="0 0 600 140" preserveAspectRatio="none">
                {/* Horizontal Grid lines */}
                <line x1="0" y1="20" x2="600" y2="20" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 3" />
                <line x1="0" y1="65" x2="600" y2="65" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 3" />
                <line x1="0" y1="110" x2="600" y2="110" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 3" />

                {/* Bars or Interactive Points for Each Day */}
                {trendPoints.map((item, idx) => {
                  const x = (idx / (trendPoints.length - 1 || 1)) * 580 + 10
                  const height = Math.min(100, Math.max(4, (item.total / maxTrendVal) * 100))
                  const y = 115 - height

                  return (
                    <g
                      key={item.date}
                      className="cursor-pointer group"
                      onMouseEnter={() => setHoveredTrendIndex(idx)}
                      onMouseLeave={() => setHoveredTrendIndex(null)}
                    >
                      {/* Vertical Hover Column */}
                      <rect
                        x={x - 8}
                        y="10"
                        width="16"
                        height="115"
                        fill="currentColor"
                        fillOpacity={hoveredTrendIndex === idx ? '0.08' : '0'}
                        rx="4"
                      />

                      {/* Bar Item */}
                      <rect
                        x={x - 4}
                        y={y}
                        width="8"
                        height={height}
                        className={cn(
                          'transition-all',
                          hoveredTrendIndex === idx ? 'fill-amber-400' : 'fill-foreground/40',
                        )}
                        rx="3"
                      />
                    </g>
                  )
                })}
              </svg>

              {/* Hover Tooltip Overlay */}
              {hoveredTrendIndex !== null && trendPoints[hoveredTrendIndex] && (
                <div
                  className="absolute -top-12 z-20 pointer-events-none px-3 py-1.5 rounded-xl bg-popover border border-border/80 text-xs shadow-xl text-foreground font-mono"
                  style={{
                    left: `${(hoveredTrendIndex / (trendPoints.length - 1 || 1)) * 90 + 5}%`,
                    transform: 'translateX(-50%)',
                  }}
                >
                  <span className="font-bold block text-foreground">
                    {trendPoints[hoveredTrendIndex].date}: {trendPoints[hoveredTrendIndex].total.toLocaleString('vi-VN')} cr
                  </span>
                  <div className="text-[10px] text-muted-foreground flex gap-2 font-normal">
                    <span>Video: {trendPoints[hoveredTrendIndex].video}</span>
                    <span>Ảnh: {trendPoints[hoveredTrendIndex].image}</span>
                  </div>
                </div>
              )}

              {/* X Axis Date Labels */}
              <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-2 font-mono">
                {trendPoints.filter((_, idx) => idx % Math.ceil(trendPoints.length / 6) === 0).map(p => (
                  <span key={p.date}>{p.date}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Credit Usage Breakdown (By Model vs By Category) ── */}
      <div className="p-5 rounded-2xl border border-border/60 bg-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-semibold text-foreground">Phân Bổ Tỷ Trọng Tiêu Thụ</h3>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Minh bạch 100% từng mô hình AI đã phát sinh lệnh
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-background border border-border/60 text-xs">
              <button
                type="button"
                onClick={() => setBreakdownView('model')}
                className={cn(
                  'px-3 py-1.5 rounded-lg transition-all cursor-pointer text-xs font-medium',
                  breakdownView === 'model'
                    ? 'bg-foreground text-background shadow-xs font-semibold'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t('pointsTab.byModel') || 'Theo Model AI'}
              </button>
              <button
                type="button"
                onClick={() => setBreakdownView('category')}
                className={cn(
                  'px-3 py-1.5 rounded-lg transition-all cursor-pointer text-xs font-medium',
                  breakdownView === 'category'
                    ? 'bg-foreground text-background shadow-xs font-semibold'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t('pointsTab.byCategory') || 'Theo Danh Mục'}
              </button>
            </div>
          </div>
        </div>

        {/* View Mode 1: Theo Model AI */}
        {breakdownView === 'model' && (
          <div className="overflow-x-auto">
            {analytics?.modelUsage && analytics.modelUsage.length > 0 ? (
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-border/60 text-muted-foreground font-semibold">
                    <th className="py-2.5 px-3">{t('pointsTab.thModel') || 'Mô Hình / Dịch Vụ'}</th>
                    <th className="py-2.5 px-3">{t('pointsTab.thCategory') || 'Phân Loại'}</th>
                    <th className="py-2.5 px-3 text-center">{t('pointsTab.thCalls') || 'Số Lượt'}</th>
                    <th className="py-2.5 px-3 text-right">{t('pointsTab.thPointsUsed') || 'Points Tiêu Thụ'}</th>
                    <th className="py-2.5 px-3 text-right">{t('pointsTab.thShare') || 'Tỷ Trọng'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {analytics.modelUsage.map((item, i) => (
                    <tr key={i} className="hover:bg-muted/20 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-foreground">{item.displayName}</div>
                        <div className="text-[10px] text-muted-foreground font-mono">{item.model}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className={cn(
                          'px-2 py-0.5 rounded-md text-[10px] font-semibold border',
                          item.category === 'AI Video' && 'bg-pink-500/10 text-pink-400 border-pink-500/20',
                          item.category === 'AI Image' && 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
                          item.category === 'AI Agent' && 'bg-purple-500/10 text-purple-400 border-purple-500/20',
                        )}>
                          {item.category}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-medium text-foreground">
                        {item.calls}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-amber-500">
                        {item.pointsUsed.toLocaleString('vi-VN')} cr
                      </td>
                      <td className="py-3 px-3 text-right w-44">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-20 h-2 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-foreground rounded-full"
                              style={{ width: `${Math.min(100, Math.max(5, item.sharePercent))}%` }}
                            />
                          </div>
                          <span className="font-mono font-semibold text-foreground text-[11px] w-8">
                            {item.sharePercent}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="text-center py-8 text-xs text-muted-foreground">
                {t('pointsTab.emptyModelData') || 'Chưa có dữ liệu gọi model AI trong tài khoản này.'}
              </div>
            )}
          </div>
        )}

        {/* View Mode 2: Theo Danh Mục */}
        {breakdownView === 'category' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            {/* AI Video */}
            <div className="p-4 rounded-xl border border-border/60 bg-muted/20 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-pink-400">
                  <Video className="w-3.5 h-3.5" />
                  AI Video
                </span>
                <span className="font-mono">{analytics?.categories?.video?.percent || 0}%</span>
              </div>
              <div className="text-xl font-bold font-mono text-foreground">
                {(analytics?.categories?.video?.points || 0).toLocaleString('vi-VN')} cr
              </div>
              <p className="text-[10px] text-muted-foreground">
                {analytics?.categories?.video?.calls || 0} {t('pointsTab.videoCalls') || 'lần tạo video AI'}
              </p>
            </div>

            {/* AI Image */}
            <div className="p-4 rounded-xl border border-border/60 bg-muted/20 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-cyan-400">
                  <Eye className="w-3.5 h-3.5" />
                  AI Image
                </span>
                <span className="font-mono">{analytics?.categories?.image?.percent || 0}%</span>
              </div>
              <div className="text-xl font-bold font-mono text-foreground">
                {(analytics?.categories?.image?.points || 0).toLocaleString('vi-VN')} cr
              </div>
              <p className="text-[10px] text-muted-foreground">
                {analytics?.categories?.image?.calls || 0} {t('pointsTab.imageCalls') || 'lần tạo hình ảnh AI'}
              </p>
            </div>

            {/* AI Agent / Copywriting */}
            <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  AI Agent & Chat
                </span>
                <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Free
                </span>
              </div>
              <div className="text-xl font-bold font-mono text-emerald-400">
                0 cr
              </div>
              <p className="text-[10px] text-muted-foreground">
                {t('pointsTab.agentFreeDesc') || 'Giao tiếp, viết bài, phân tích và gọi công cụ AI hoàn toàn miễn phí'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ── Unified Credit Logs (Nhật Ký Giao Dịch & Tiêu Thụ Thực Tế) ── */}
      <div className="p-5 rounded-2xl border border-border/60 bg-card space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-foreground">
                {t('pointsTab.history') || 'Nhật Ký Biến Động Số Dư'}
              </h3>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {t('pointsTab.historyDesc') || 'Toàn bộ lịch sử nạp tiền VietQR và trừ credit khi sinh ảnh/video'}
            </p>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={t('pointsTab.searchPlaceholder') || 'Tìm theo nội dung, mã GD...'}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-border/60 bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-border"
            />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {[
            { id: 'ALL', label: t('pointsTab.all') || 'Tất cả' },
            { id: 'TOP_UP', label: t('pointsTab.typeTopup') || 'Nạp tiền VietQR' },
            { id: 'AI_VIDEO', label: t('pointsTab.typeVideo') || 'AI Video' },
            { id: 'AI_IMAGE', label: t('pointsTab.typeImage') || 'AI Image' },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setLogTypeFilter(tab.id as LogTypeFilter)
                setCurrentPage(1)
              }}
              className={cn(
                'px-3 py-1 rounded-lg transition-all cursor-pointer text-xs shrink-0',
                logTypeFilter === tab.id
                  ? 'bg-foreground text-background font-semibold shadow-xs'
                  : 'bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted/60',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Logs Table */}
        <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-zinc-700/60 hover:scrollbar-thumb-zinc-500 pb-2">
          {loadingLogs ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin text-foreground" />
              <span>{t('pointsTab.loadingLogs') || 'Đang tải lịch sử giao dịch...'}</span>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-xs text-muted-foreground gap-1">
              <span>{t('pointsTab.emptyLogs') || 'Không tìm thấy giao dịch nào phù hợp.'}</span>
            </div>
          ) : (
            <table className="w-full text-xs text-left min-w-[680px]">
              <thead>
                <tr className="border-b border-border/60 text-muted-foreground font-semibold">
                  <th className="py-2.5 px-3">{t('pointsTab.thActivity') || 'Hoạt Động'}</th>
                  <th className="py-2.5 px-3">{t('pointsTab.thDetail') || 'Chi Tiết'}</th>
                  <th className="py-2.5 px-3">{t('pointsTab.thTime') || 'Thời Gian'}</th>
                  <th className="py-2.5 px-3 text-center">{t('pointsTab.thStatus') || 'Trạng Thái'}</th>
                  <th className="py-2.5 px-3 text-right">{t('pointsTab.thAmount') || 'Biến Động Số Dư'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredLogs.map(item => {
                  const isPositive = item.amount > 0

                  return (
                    <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-foreground flex items-center gap-1.5">
                          {item.type === 'TOP_UP' && <CreditCard className="w-3.5 h-3.5 text-emerald-400" />}
                          {item.type === 'AI_VIDEO' && <Video className="w-3.5 h-3.5 text-pink-400" />}
                          {item.type === 'AI_IMAGE' && <Eye className="w-3.5 h-3.5 text-cyan-400" />}
                          {item.type === 'AI_AGENT' && <Sparkles className="w-3.5 h-3.5 text-purple-400" />}
                          <span>{item.title}</span>
                        </div>
                      </td>

                      <td className="py-3 px-3 max-w-xs text-muted-foreground truncate text-[11px]">
                        {item.description}
                      </td>

                      <td className="py-3 px-3 text-muted-foreground font-mono text-[11px] whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3 h-3 text-muted-foreground/70 shrink-0" />
                          <span>
                            {(() => {
                              try {
                                const d = new Date(item.createdAt)
                                const timeStr = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                                const dateStr = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
                                return `${timeStr} · ${dateStr}`
                              } catch {
                                return item.createdAt
                              }
                            })()}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span className={cn(
                          'px-2 py-0.5 rounded-md text-[10px] font-semibold border',
                          item.status === 'PROCESSED' || item.status === 'COMPLETED' || item.status === 'Success'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/25',
                        )}>
                          {item.status}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold">
                        <span className={cn(
                          'text-xs',
                          isPositive ? 'text-emerald-400' : 'text-foreground',
                        )}>
                          {isPositive ? `+${item.amount.toLocaleString('vi-VN')}` : item.amount.toLocaleString('vi-VN')} cr
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Controls */}
        {logsData && logsData.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 border-t border-border/40 text-xs">
            <span className="text-muted-foreground">
              {t('pointsTab.page') || 'Trang'} <strong>{logsData.page}</strong> / <strong>{logsData.totalPages}</strong> ({logsData.total})
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="h-8 text-xs cursor-pointer border-border/60"
              >
                {t('pointsTab.prev') || 'Trang trước'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= logsData.totalPages}
                onClick={() => setCurrentPage(p => Math.min(logsData.totalPages, p + 1))}
                className="h-8 text-xs cursor-pointer border-border/60"
              >
                {t('pointsTab.next') || 'Trang sau'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default PointsTab
