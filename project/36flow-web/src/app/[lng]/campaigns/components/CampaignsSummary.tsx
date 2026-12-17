'use client'

import React from 'react'
import { BarChart2, Calendar, CheckCircle2, Layers } from 'lucide-react'
import { useTransClient } from '@/app/i18n/client'

interface CampaignsSummaryProps {
  totalCampaigns: number
  scheduledPosts: number
  publishedPosts: number
  connectedPages: number
}

export function CampaignsSummary({
  totalCampaigns,
  scheduledPosts,
  publishedPosts,
  connectedPages,
}: CampaignsSummaryProps) {
  const { t } = useTransClient('campaign')

  const stats = [
    {
      title: t('summary.runningCampaigns') || 'Chiến dịch hoạt động',
      value: totalCampaigns,
      icon: Layers,
      subtitle: 'Chiến dịch đang vận hành',
    },
    {
      title: t('summary.pendingPosts') || 'Bài đăng chờ lịch',
      value: scheduledPosts,
      icon: Calendar,
      subtitle: 'Đã lên lịch phát hành',
    },
    {
      title: t('summary.publishedPosts') || 'Bài viết đã đăng',
      value: publishedPosts,
      icon: CheckCircle2,
      subtitle: 'Hoàn thành xuất bản',
    },
    {
      title: t('summary.growingChannels') || 'Kênh đang kết nối',
      value: connectedPages,
      icon: BarChart2,
      subtitle: 'Fanpage, TikTok, YouTube...',
    },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      {stats.map((stat, idx) => {
        const Icon = stat.icon
        return (
          <div
            key={idx}
            className="group relative p-4 rounded-xl border border-border/70 bg-card/60 hover:bg-card/90 hover:border-foreground/20 transition-all shadow-2xs overflow-hidden"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                  {stat.title}
                </p>
                <h3 className="text-2xl font-bold text-foreground tracking-tight tabular-nums">
                  {stat.value.toLocaleString('vi-VN')}
                </h3>
                <p className="text-[11px] text-muted-foreground/80">
                  {stat.subtitle}
                </p>
              </div>

              <div className="p-2 rounded-lg bg-muted/60 border border-border/60 text-muted-foreground group-hover:text-foreground group-hover:bg-muted transition-colors shrink-0">
                <Icon className="w-4 h-4" />
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default CampaignsSummary