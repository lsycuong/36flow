'use client'

import { Brain, CheckCircle2, Globe, Layers, Loader2, Sparkles, Target } from 'lucide-react'
import { cn } from '@/utils/className'

interface Step2WorkingProps {
  planProgressMessage?: string
  planProgressPercent?: number
  campaignName: string
  objective: string
  startDate: string
}

export function Step2Working({
  planProgressMessage,
  planProgressPercent = 10,
  campaignName,
  objective,
  startDate,
}: Step2WorkingProps) {
  // Determine current active step index based on progress percent
  const currentStepIdx =
    planProgressPercent >= 90 ? 3 : planProgressPercent >= 60 ? 2 : planProgressPercent >= 30 ? 1 : 0

  const STEPS = [
    {
      id: 'RESOLVING',
      title: 'Thu thập & Phân tích Nguồn dữ liệu',
      desc: 'Trích xuất nội dung Website, Fanpage và tài liệu sản phẩm',
      icon: Globe,
    },
    {
      id: 'ANALYZING',
      title: 'Hoạch định Chiến lược Content & Persona',
      desc: objective === 'ENGAGEMENT'
        ? 'Tập trung 70-80% bài viết kiến thức ngành & thảo luận kéo tương tác'
        : objective === 'BRANDING'
          ? 'Tập trung 70-80% định vị thương hiệu, USP & giới thiệu giải pháp'
          : 'Cân bằng 50% nội dung tương tác & 50% giới thiệu sản phẩm',
      icon: Target,
    },
    {
      id: 'GENERATING',
      title: 'Biên soạn 15 Ngày Kế hoạch Nội dung',
      desc: 'Tự động tính toán khung giờ vàng đăng bài & loại media tương thích',
      icon: Brain,
    },
    {
      id: 'COMPLETING',
      title: 'Hoàn thiện & Lưu Bản Nháp Chiến Dịch',
      desc: 'Tạo cấu trúc mốc bài đăng và chuyển tiếp sang bước tùy chỉnh',
      icon: Sparkles,
    },
  ]

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 md:p-10 overflow-y-auto bg-gradient-to-b from-background via-muted/10 to-background">
      <div className="w-full max-w-2xl space-y-8 animate-in fade-in zoom-in-95 duration-500">

        {/* ── Top Animated Header Card ── */}
        <div className="relative p-6 rounded-3xl border border-border/80 bg-card/90 backdrop-blur-xl shadow-xl overflow-hidden text-center space-y-4">
          {/* Subtle Ambient Orb */}
          <div className="absolute -top-12 -left-12 w-32 h-32 rounded-full bg-brand-cyan/10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-12 -right-12 w-32 h-32 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />

          {/* Central Animated Icon */}
          <div className="relative w-14 h-14 mx-auto rounded-2xl bg-brand-cyan/10 border border-brand-cyan/30 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-brand-cyan animate-pulse" />
          </div>

          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
              AI CMO Đang Lập Chiến Dịch Nội Dung
            </h2>
            <p className="text-xs text-muted-foreground font-medium">
              Chiến dịch: <span className="text-foreground font-semibold">"{campaignName || 'Chiến dịch Mới'}"</span> · Bắt đầu: <span className="text-brand-cyan font-semibold">{startDate}</span>
            </p>
          </div>

          {/* Linear Progress Bar */}
          <div className="space-y-1.5 max-w-md mx-auto">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground font-medium">
              <span>{planProgressMessage || 'Đang chuẩn bị kế hoạch nội dung...'}</span>
              <span className="font-mono font-bold text-brand-cyan">{planProgressPercent}%</span>
            </div>
            <div className="h-2 w-full bg-muted rounded-full overflow-hidden p-0.5 border border-border/50">
              <div
                className="h-full bg-gradient-to-r from-brand-cyan to-indigo-500 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${Math.max(5, Math.min(100, planProgressPercent))}%` }}
              />
            </div>
          </div>
        </div>

        {/* ── Vertical Process Steps List ── */}
        <div className="rounded-2xl border border-border/60 bg-card/60 p-5 space-y-4 shadow-sm">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider px-1">
            Quy trình làm việc của AI Agent
          </h3>

          <div className="space-y-3">
            {STEPS.map((s, idx) => {
              const isDone = idx < currentStepIdx
              const isCurrent = idx === currentStepIdx
              const IconComp = s.icon

              return (
                <div
                  key={s.id}
                  className={cn(
                    'flex items-start gap-3.5 p-3.5 rounded-xl border transition-all duration-300',
                    isCurrent
                      ? 'bg-brand-cyan/10 border-brand-cyan/40 shadow-sm translate-x-1'
                      : isDone
                        ? 'bg-muted/30 border-border/40 text-muted-foreground opacity-90'
                        : 'bg-background/40 border-border/30 opacity-40',
                  )}
                >
                  {/* Step Status Icon Indicator */}
                  <div
                    className={cn(
                      'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold transition-all',
                      isDone
                        ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                        : isCurrent
                          ? 'bg-brand-cyan text-background shadow-sm'
                          : 'bg-muted text-muted-foreground border border-border/60',
                    )}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : isCurrent ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <IconComp className="w-4 h-4" />
                    )}
                  </div>

                  {/* Step Description */}
                  <div className="min-w-0 flex-1 space-y-0.5 pt-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className={cn(
                        'text-xs font-semibold transition-colors',
                        isCurrent ? 'text-foreground font-bold' : isDone ? 'text-foreground/80' : 'text-muted-foreground',
                      )}>
                        {s.title}
                      </p>
                      {isCurrent && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-cyan/20 text-brand-cyan animate-pulse">
                          Đang xử lý
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {s.desc}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Footnote / Disclaimer Notice */}
        <div className="flex items-center justify-center gap-2 text-[11px] text-muted-foreground text-center">
          <Layers className="w-3.5 h-3.5 text-brand-cyan shrink-0" />
          <span>AI tự động tối ưu kế hoạch cho đợt 15 ngày đầu tiên. Hệ thống sẽ tự động gối đầu đợt tiếp theo trước khi hết hạn.</span>
        </div>

      </div>
    </div>
  )
}

export default Step2Working
