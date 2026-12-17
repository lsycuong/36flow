'use client'

import { Calendar, Clock, FileText, Image as ImageIcon, Video } from 'lucide-react'
import type { ScheduledPost } from '../CampaignsCore'
import { useTransClient } from '@/app/i18n/client'

interface PostsScheduleListProps {
  posts: ScheduledPost[]
}

export function PostsScheduleList({ posts }: PostsScheduleListProps) {
  const { t } = useTransClient('campaign')

  if (!posts || posts.length === 0) {
    return (
      <div className="p-10 rounded-2xl border border-dashed border-border/80 bg-card text-center space-y-3">
        <div className="w-10 h-10 rounded-xl bg-brand-cyan/10 text-brand-cyan flex items-center justify-center mx-auto">
          <Calendar className="w-5 h-5" />
        </div>
        <h3 className="text-base font-semibold text-foreground">{t('empty.postsTitle')}</h3>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
          {t('empty.postsDesc')}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {posts.map(post => (
        <div
          key={post.id}
          className="p-4 rounded-xl border border-border/60 bg-card hover:border-foreground/20 transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
        >
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground text-sm">{post.topic}</span>
              <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground text-[10px]">
                {post.platform || t('posts.platform')}
              </span>
            </div>
            <p className="text-muted-foreground line-clamp-2">{post.brief}</p>
          </div>

          <div className="flex items-center gap-4 text-muted-foreground shrink-0">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>{post.postTime}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {post.assetType === 'VIDEO' ? (
                <Video className="w-3.5 h-3.5 text-amber-500" />
              ) : (
                <ImageIcon className="w-3.5 h-3.5 text-blue-500" />
              )}
              <span>{post.assetType}</span>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium border ${
                post.status === 'PUBLISHED'
                  ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                  : post.status === 'FAILED'
                    ? 'bg-red-500/10 text-red-600 border-red-500/20'
                    : 'bg-blue-500/10 text-blue-600 border-blue-500/20'
              }`}
            >
              {post.status === 'PUBLISHED'
                ? t('posts.published')
                : post.status === 'FAILED'
                  ? t('posts.failed')
                  : t('posts.scheduled')}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}