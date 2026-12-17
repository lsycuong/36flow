'use client'

import type { CapabilityItem } from './capabilityData'
import { useTransClient } from '@/app/i18n/client'
import { ALL_CAPABILITY_ITEMS } from './capabilityData'

function CapabilityMarqueeCard({ item }: { item: CapabilityItem }) {
  const Icon = item.icon
  const { t } = useTransClient('home')
  const title = t(`growthEngine.capabilities.${item.id}.title`) || item.title
  const desc = t(`growthEngine.capabilities.${item.id}.desc`) || item.desc

  return (
    <div className="flex-shrink-0 cursor-default select-none w-[300px] sm:w-[340px]">
      <div className="glass-card p-4 flex flex-col justify-between h-full transition-transform duration-200">
        {/* Header: Icon + Title */}
        <div className="flex items-center gap-3 mb-2.5">
          <span className="w-8 h-8 rounded-xl border border-zinc-200/80 dark:border-white/15 bg-white/80 dark:bg-white/[0.08] flex items-center justify-center text-zinc-900 dark:text-white flex-shrink-0 ">
            <Icon className="w-4 h-4" />
          </span>
          <span className="font-semibold text-[14.5px] text-zinc-900 dark:text-white tracking-wide truncate">
            {title}
          </span>
        </div>

        {/* Description */}
        <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300 font-normal line-clamp-2">
          {desc}
        </p>
      </div>
    </div>
  )
}

export function CapabilityMarquee() {
  const { t } = useTransClient('home')
  // Chia 28 engines thành 2 hàng trôi ngược chiều nhau
  const row1 = ALL_CAPABILITY_ITEMS.slice(0, 14)
  const row2 = ALL_CAPABILITY_ITEMS.slice(14, 28)

  return (
    <div className="space-y-6 pt-4">
      {/* Tiêu đề mục Danh mục năng lực */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <h3 className="text-2xl sm:text-3xl font-medium tracking-tight text-zinc-950 dark:text-white font-display">
          {t('growthEngine.marquee.title') || '28 Kỹ Năng Tự Động Hóa Vận Hành'}
        </h3>
        <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 font-light leading-relaxed">
          {t('growthEngine.marquee.subtitle') || 'Đầy đủ mọi kỹ năng từ lên ý tưởng, viết bài, dựng video đến đăng tải đa kênh và trực chat thay bạn.'}
        </p>
      </div>

      {/* Marquee Wrapper with side fade gradients & slowed down animation speed */}
      <div className="relative w-full overflow-hidden py-4 space-y-6 before:absolute before:left-0 before:top-0 before:bottom-0 before:w-16 sm:before:w-36 before:bg-gradient-to-r before:from-background dark:before:from-[#060507] before:to-transparent before:z-20 after:absolute after:right-0 after:top-0 after:bottom-0 after:w-16 sm:after:w-36 after:bg-gradient-to-l after:from-background dark:after:from-[#060507] after:to-transparent after:z-20">
        <style
          dangerouslySetInnerHTML={{
            __html: `
            @keyframes marqueeLeft {
              0% { transform: translate3d(0, 0, 0); }
              100% { transform: translate3d(-50%, 0, 0); }
            }
            @keyframes marqueeRight {
              0% { transform: translate3d(-50%, 0, 0); }
              100% { transform: translate3d(0, 0, 0); }
            }
            .animate-marquee-left {
              display: flex;
              width: max-content;
              animation: marqueeLeft 110s linear infinite;
              will-change: transform;
            }
            .animate-marquee-right {
              display: flex;
              width: max-content;
              animation: marqueeRight 110s linear infinite;
              will-change: transform;
            }
            .animate-marquee-left:hover,
            .animate-marquee-right:hover {
              animation-play-state: paused;
            }
          `,
          }}
        />

        {/* Row 1: Sliding Left */}
        <div className="animate-marquee-left gap-5">
          {[...row1, ...row1].map((item, idx) => (
            <CapabilityMarqueeCard key={`r1-${item.id}-${idx}`} item={item} />
          ))}
        </div>

        {/* Row 2: Sliding Right */}
        <div className="animate-marquee-right gap-5">
          {[...row2, ...row2].map((item, idx) => (
            <CapabilityMarqueeCard key={`r2-${item.id}-${idx}`} item={item} />
          ))}
        </div>
      </div>
    </div>
  )
}

export default CapabilityMarquee
