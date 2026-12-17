/**
 * PublishRecordsCard - Publish Result Card Component
 * Displays per-channel publish results after directPublish tool execution.
 * Shows: platform icon, channel name, status badge, error message, work link.
 */

'use client'

import type { PublishRecordResult } from '@/store/agent/agent.types'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
} from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/utils/className'

// Platform icon map (using emoji as fallback — can swap for actual SVG icons)
const PLATFORM_ICONS: Record<string, string> = {
  facebook: '📘',
  tiktok: '🎵',
  youtube: '▶️',
  instagram: '📷',
  twitter: '🐦',
  threads: '🧵',
  pinterest: '📌',
  linkedin: '💼',
  bilibili: '📺',
  douyin: '🎶',
  xhs: '📕',
  wxSph: '📱',
  wxGzh: '📰',
  KWAI: '⚡',
  telegram: '✈️',
  shopee: '🛒',
  lazada: '🛍️',
  googlemaps: '🗺️',
}

const PLATFORM_NAMES: Record<string, string> = {
  facebook: 'Facebook',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  instagram: 'Instagram',
  twitter: 'Twitter / X',
  threads: 'Threads',
  pinterest: 'Pinterest',
  linkedin: 'LinkedIn',
  bilibili: 'Bilibili',
  douyin: '抖音',
  xhs: '小红书',
  wxSph: '微信视频号',
  wxGzh: '微信公众号',
  KWAI: '快手',
  telegram: 'Telegram',
  shopee: 'Shopee',
  lazada: 'Lazada',
  googlemaps: 'Google Maps',
}

interface PublishRecordRowProps {
  record: PublishRecordResult
  index: number
}

function PublishRecordRow({ record, index }: PublishRecordRowProps) {
  const platformIcon = PLATFORM_ICONS[record.platform || ''] || <Globe className="w-4 h-4" />
  const platformName = PLATFORM_NAMES[record.platform || ''] || record.platform || 'Unknown'
  const channelLabel = record.channelName || record.accountId?.slice(0, 8) + '...' || 'Unknown channel'

  const statusConfig = {
    success: {
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
      label: 'Đăng thành công',
      badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      rowClass: 'border-emerald-500/10',
    },
    failed: {
      icon: <AlertTriangle className="w-4 h-4 text-red-400" />,
      label: 'Đăng thất bại',
      badgeClass: 'bg-red-500/15 text-red-400 border-red-500/30',
      rowClass: 'border-red-500/10',
    },
    pending: {
      icon: <Loader2 className="w-4 h-4 text-zinc-400 animate-spin" />,
      label: 'Đang xử lý...',
      badgeClass: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
      rowClass: 'border-white/5',
    },
  }

  const cfg = statusConfig[record.status] || statusConfig.pending

  // Format publish time
  let publishTimeStr = ''
  if (record.publishTime) {
    try {
      const d = new Date(record.publishTime as string)
      publishTimeStr = d.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    }
    catch {
      publishTimeStr = String(record.publishTime)
    }
  }

  return (
    <div
      className={cn(
        'flex items-start gap-3 px-4 py-3 rounded-xl border transition-colors',
        'bg-white/[0.02] hover:bg-white/[0.04]',
        cfg.rowClass,
        index > 0 && 'mt-2',
      )}
    >
      {/* Platform icon */}
      <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-base">
        {typeof platformIcon === 'string' ? platformIcon : platformIcon}
      </div>

      {/* Channel info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-zinc-200 truncate">
            {channelLabel}
          </span>
          <span className="text-xs text-zinc-500">
            {platformName}
          </span>
        </div>

        {/* Post title (if any) */}
        {record.title && (
          <p className="text-xs text-zinc-400 mt-0.5 truncate flex items-center gap-1">
            <FileText className="w-3 h-3 flex-shrink-0" />
            {record.title}
          </p>
        )}

        {/* Error message */}
        {record.status === 'failed' && record.errorMsg && (
          <p className="text-xs text-red-400/80 mt-1 leading-relaxed line-clamp-2">
            {record.errorMsg}
          </p>
        )}

        {/* Publish time */}
        {record.status === 'success' && publishTimeStr && (
          <p className="text-xs text-zinc-500 mt-0.5">
            {publishTimeStr}
          </p>
        )}
      </div>

      {/* Right: status badge + link */}
      <div className="flex-shrink-0 flex flex-col items-end gap-1.5">
        {/* Status badge */}
        <span className={cn(
          'inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border whitespace-nowrap',
          cfg.badgeClass,
        )}
        >
          {cfg.icon}
          {cfg.label}
        </span>

        {/* Work link */}
        {record.workLink && (
          <Link
            href={record.workLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors"
            title="Xem bài đăng"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Xem bài</span>
          </Link>
        )}
      </div>
    </div>
  )
}

export interface PublishRecordsCardProps {
  records: PublishRecordResult[]
  className?: string
}

/**
 * PublishRecordsCard — shows the result of a directPublish operation
 * Renders success/fail/pending per channel with link to published post
 */
export function PublishRecordsCard({ records, className }: PublishRecordsCardProps) {
  if (!records || records.length === 0)
    return null

  const successCount = records.filter(r => r.status === 'success').length
  const failedCount = records.filter(r => r.status === 'failed').length
  const pendingCount = records.filter(r => r.status === 'pending').length

  const headerIcon = failedCount > 0 && successCount === 0
    ? <AlertTriangle className="w-4 h-4 text-red-400" />
    : successCount > 0
      ? <CheckCircle2 className="w-4 h-4 text-emerald-400" />
      : <Clock className="w-4 h-4 text-zinc-400" />

  const headerText = failedCount > 0 && successCount === 0
    ? `Đăng thất bại (${failedCount} kênh)`
    : successCount > 0 && failedCount > 0
      ? `Kết quả đăng bài — ${successCount} thành công, ${failedCount} thất bại`
      : successCount > 0
        ? `Đã đăng thành công (${successCount} kênh)`
        : `Đang xử lý (${pendingCount} kênh)...`

  return (
    <div className={cn(
      'rounded-xl border border-white/10 overflow-hidden',
      'bg-gradient-to-br from-zinc-900/80 to-zinc-950/80',
      'backdrop-blur-sm shadow-lg',
      className,
    )}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5">
        {headerIcon}
        <span className="text-sm font-semibold text-zinc-200">{headerText}</span>
        <span className="ml-auto text-xs text-zinc-500">
          {records.length}
          {' '}
          kênh
        </span>
      </div>

      {/* Records list */}
      <div className="p-3">
        {records.map((record, index) => (
          <PublishRecordRow
            key={`${record.accountId}-${index}`}
            record={record}
            index={index}
          />
        ))}
      </div>
    </div>
  )
}

export default PublishRecordsCard
