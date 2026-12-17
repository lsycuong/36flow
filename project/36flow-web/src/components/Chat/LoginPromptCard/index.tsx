/**
 * LoginPromptCard - Thẻ thông báo đăng nhập trong giao diện Chat
 * Thiết kế chuẩn Zinc Cinematic / Dark Minimal theo cảm hứng Grok
 */
'use client'

import { Bot, CalendarCheck, Send, TrendingUp, Video } from 'lucide-react'
import { useCallback } from 'react'
import { useTransClient } from '@/app/i18n/client'
import { useLoginDialogStore } from '@/store/login-dialog'
import { cn } from '@/utils/className'

export interface LoginPromptCardProps {
  redirectUrl?: string
  className?: string
  onLoginClick?: () => void
}

export function LoginPromptCard({
  redirectUrl = '/chat/new',
  className,
  onLoginClick,
}: LoginPromptCardProps) {
  const { t } = useTransClient('chat')

  const handleOpenLogin = useCallback(() => {
    if (onLoginClick) {
      onLoginClick()
      return
    }
    useLoginDialogStore.getState().openLoginDialog({ redirectUrl })
  }, [onLoginClick, redirectUrl])

  const features = [
    {
      id: 'strategy',
      label: t('loginPrompt.features.strategy') || 'Lên chiến dịch & Nuôi kênh tự động',
      icon: CalendarCheck,
    },
    {
      id: 'distribution',
      label: t('loginPrompt.features.distribution') || 'Đăng bài đa kênh hàng loạt & Tự động tương tác',
      icon: Send,
    },
    {
      id: 'creative',
      label: t('loginPrompt.features.creative') || 'Tự động tạo Video ngắn & Hình ảnh bài đăng',
      icon: Video,
    },
    {
      id: 'intel',
      label: t('loginPrompt.features.intel') || 'Săn chủ đề hot & Bắt trend đối thủ',
      icon: TrendingUp,
    },
  ]

  return (
    <div
      className={cn(
        'w-full max-w-4xl mx-auto rounded-2xl bg-[#141416]/95 border border-zinc-800/80 p-5 sm:p-7 shadow-2xl backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-bottom-3',
        className,
      )}
    >
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 md:gap-10">
        {/* Cột trái: Lời gọi hành động */}
        <div className="flex-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-zinc-800/70 border border-zinc-700/50 text-[11px] font-medium text-zinc-300 mb-2.5">
            <Bot className="w-3.5 h-3.5 text-emerald-400" />
            <span>AI Agent Tự Động Vận Hành Kênh</span>
          </div>

          <h3 className="text-lg sm:text-xl font-semibold text-white tracking-tight leading-snug">
            {t('loginPrompt.title') || 'Tiếp tục cùng AI Agent của bạn'}
          </h3>

          <p className="mt-1.5 text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-md font-light">
            {t('loginPrompt.subtitle') || 'Đăng nhập để AI Agent tự động lên chiến dịch, nuôi kênh và tăng tương tác đa nền tảng thay bạn 24/7.'}
          </p>

          <button
            type="button"
            onClick={handleOpenLogin}
            className="mt-4 sm:mt-5 inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-white hover:bg-zinc-100 text-zinc-950 font-semibold text-sm transition-all duration-200 shadow-md hover:scale-[1.02] active:scale-[0.98] cursor-pointer select-none"
          >
            {t('loginPrompt.loginButton') || 'Đăng nhập để bắt đầu'}
          </button>
        </div>

        {/* Cột phải: 4 tính năng chuẩn hóa từ AutonomousGrowthEngine */}
        <div className="w-full md:w-auto shrink-0 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-zinc-800/70 md:pl-8">
          <ul className="space-y-3">
            {features.map((feature) => {
              const Icon = feature.icon
              return (
                <li
                  key={feature.id}
                  className="flex items-center gap-3 text-xs sm:text-sm font-medium text-zinc-300 select-none group"
                >
                  <div className="w-7 h-7 rounded-lg bg-zinc-800/60 border border-zinc-700/40 flex items-center justify-center shrink-0 group-hover:border-zinc-500/50 group-hover:bg-zinc-800 transition-colors">
                    <Icon className="w-3.5 h-3.5 text-zinc-300 group-hover:text-white transition-colors" />
                  </div>
                  <span className="group-hover:text-zinc-100 transition-colors whitespace-nowrap">
                    {feature.label}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </div>
  )
}

export default LoginPromptCard
