/**
 * SupportTab - Tab Hỗ trợ & Liên hệ trực tiếp trong SettingsModal
 * Giao diện chuyên nghiệp, hiện đại, tối giản.
 */

'use client'

import { useState } from 'react'
import { Headphones, ExternalLink, Copy, Check, MessageSquare, Clock, ShieldCheck } from 'lucide-react'
import { ZaloIcon, TelegramIcon } from '@/components/common/SocialIcons'
import { toast } from '@/utils/ui/toast'

export function SupportTab() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const handleCopy = (text: string, key: string, label: string) => {
    navigator.clipboard.writeText(text)
    setCopiedKey(key)
    toast.success(`Đã sao chép ${label}`)
    setTimeout(() => {
      setCopiedKey(null)
    }, 2000)
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Headphones className="w-5 h-5 text-primary" />
          <h3 className="text-base font-semibold text-foreground">Trung tâm Hỗ trợ & Tư vấn</h3>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Đội ngũ kỹ thuật và CSKH của 36Flow luôn sẵn sàng hỗ trợ bạn 24/7. Hãy chọn kênh kết nối thuận tiện nhất với bạn bên dưới.
        </p>
      </div>

      {/* 2 Main Support Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Zalo Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-card/60 p-5 shadow-xs transition-all hover:border-blue-500/40 hover:shadow-md">
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 border border-blue-500/20">
                  <ZaloIcon className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-foreground">Hỗ trợ Zalo</h4>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Đang trực tuyến
                  </span>
                </div>
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Tư vấn đăng ký gói cước, xuất hóa đơn, nâng hạn mức đăng bài và hỗ trợ kỹ thuật trực tiếp.
            </p>

            <div className="flex items-center justify-between rounded-xl bg-muted/40 px-3 py-2 border border-border/60">
              <div className="min-w-0">
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Số điện thoại / Zalo</span>
                <span className="text-xs font-mono font-medium text-foreground">0865 811 722</span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('0865811722', 'zalo', 'số điện thoại Zalo')}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                title="Sao chép số điện thoại"
              >
                {copiedKey === 'zalo' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="pt-4 mt-2">
            <a
              href="https://zalo.me/0865811722"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-blue-700 active:scale-[0.99]"
            >
              <span>Nhắn tin qua Zalo</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-80" />
            </a>
          </div>
        </div>

        {/* Telegram Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-card/60 p-5 shadow-xs transition-all hover:border-sky-500/40 hover:shadow-md">
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/10 border border-sky-500/20">
                  <TelegramIcon className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-foreground">Hỗ trợ Telegram</h4>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Đang trực tuyến
                  </span>
                </div>
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Kênh trao đổi kỹ thuật chuyên sâu, hỗ trợ tích hợp Relay API Key, phản ánh sự cố khẩn cấp.
            </p>

            <div className="flex items-center justify-between rounded-xl bg-muted/40 px-3 py-2 border border-border/60">
              <div className="min-w-0">
                <span className="text-[10px] text-muted-foreground block uppercase font-medium">Telegram ID</span>
                <span className="text-xs font-mono font-medium text-foreground">@cuong99871</span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('@cuong99871', 'telegram', 'Telegram ID')}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                title="Sao chép Telegram ID"
              >
                {copiedKey === 'telegram' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="pt-4 mt-2">
            <a
              href="https://t.me/cuong99871"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#229ED9] px-4 py-2.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[#1e8ec3] active:scale-[0.99]"
            >
              <span>Nhắn tin qua Telegram</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-80" />
            </a>
          </div>
        </div>
      </div>

      {/* Info Footnote */}
      <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-foreground">
          <Clock className="w-3.5 h-3.5 text-muted-foreground" />
          <span>Thời gian phản hồi</span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Đội ngũ thường phản hồi trong vòng <strong>1 — 5 phút</strong>. Trong trường hợp cần hỗ trợ khẩn cấp ngoài giờ hành chính, vui lòng nhắn tin trực tiếp qua Telegram hoặc Zalo với tiêu đề <code>[Khẩn cấp]</code>.
        </p>
      </div>
    </div>
  )
}
