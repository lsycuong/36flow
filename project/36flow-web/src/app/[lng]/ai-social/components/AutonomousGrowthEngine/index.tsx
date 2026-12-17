/**
 * AutonomousGrowthEngine - Hạ Tầng Tự Hành Tăng Trưởng
 * Thiết kế chuẩn Enterprise SaaS Architecture (Quiet Luxury / Zinc Cinematic)
 * - Tối ưu 4 tầng hạ tầng tự hành khép kín (Intelligence, Strategy, Production, Distribution)
 * - Loại bỏ hoàn toàn các badge rườm rà
 * - Card kính quang học đồng bộ với khung chat và quả cầu hố đen
 * - Tích hợp các kịch bản lệnh tương tác nạp thẳng vào ô chat (fillAgentPrompt)
 */

'use client'

import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Search,
  Send,
  Video,
} from 'lucide-react'
import { Glass } from '@/components/ui/Glass'
import { useTransClient } from '@/app/i18n/client'
import { cn } from '@/utils/className'
import { toast } from '@/utils/ui/toast'
import { CapabilityMarquee } from './CapabilityMarquee'

interface ArchitectureLayer {
  id: string
  number: string
  title: string
  subtitle: string
  icon: React.ElementType
  capabilities: string[]
  metrics: { value: string, label: string }[]
}

const ARCHITECTURE_LAYERS: ArchitectureLayer[] = [
  {
    id: 'campaign-strategy',
    number: '01',
    title: 'Lập Kế Hoạch Chiến Dịch & Nuôi Kênh Tự Động',
    subtitle: 'Tự động lên lịch bài đăng dài hạn theo tuần, nhiều tháng liên tục, viết kịch bản thu hút và đồng bộ phong cách thương hiệu mà không lo cạn ý tưởng.',
    icon: Brain,
    capabilities: [
      'Lập lịch nuôi kênh tự động dài hạn: Chuẩn bị sẵn lộ trình bài đăng nhiều tuần, nhiều tháng liên tục, phân bổ hợp lý giữa chia sẻ giá trị và bán hàng.',
      'Tự động viết bài & kịch bản thu hút: Tạo bài viết bán hàng và kịch bản video ngắn đánh trúng tâm lý người mua chỉ với 1 chạm.',
      'Định hình phong cách thương hiệu riêng: Đảm bảo mọi bài đăng đều đồng nhất giọng văn, phong cách và thông điệp của bạn.',
    ],
    metrics: [
      { value: 'Dài hạn', label: 'Nuôi kênh theo tuần, tháng, quý' },
      { value: '1 Chạm', label: 'Tạo bài & kịch bản' },
      { value: '+45%', label: 'Tăng trưởng tương tác' },
    ],
  },
  {
    id: 'omni-distribution',
    number: '02',
    title: 'Đăng Bài Đa Kênh & Tự Động Hóa Vận Hành',
    subtitle: 'Đăng tải đồng loạt lên mọi mạng xã hội chỉ với một cú click, tự động nuôi tương tác và chăm sóc kênh 24/7.',
    icon: Send,
    capabilities: [
      'Đăng bài đa kênh hàng loạt: Xuất bản đồng thời lên Facebook, TikTok, YouTube Shorts và Instagram trong cùng một nơi.',
      'Lên lịch đăng bài đa múi giờ: Tự động căn chỉnh khung giờ vàng theo từng nền tảng để tối ưu tiếp cận tự nhiên.',
      'Trực kênh & Trả lời khách 24/7: Tự động trả lời thắc mắc về giá, tư vấn sản phẩm và lọc sạch các bình luận rác.',
    ],
    metrics: [
      { value: '8+ Kênh', label: 'Đăng bài đồng loạt' },
      { value: '24/7', label: 'Tự động trực & chăm kênh' },
      { value: '0 Giây', label: 'Tốc độ phản hồi khách' },
    ],
  },
  {
    id: 'creative-studio',
    number: '03',
    title: 'Tự Động Tạo Video Ngắn & Hình Ảnh',
    subtitle: 'Biến ý tưởng thành video ngắn hoàn chỉnh và hình ảnh quảng cáo bắt mắt mà không cần biết dựng phim hay thiết kế.',
    icon: Video,
    capabilities: [
      'Tự tạo video ngắn hoàn chỉnh (Shorts, Reels, TikTok): Đầy đủ kịch bản, phân cảnh sinh động, giọng đọc AI và phụ đề đẹp.',
      'Thiết kế hình ảnh bài đăng & ảnh bìa thu hút: Tạo ảnh sản phẩm và đồ họa sắc nét, tăng mạnh tỷ lệ người xem bấm vào.',
      'Cắt khoảnh khắc đắt giá từ video dài: Tự động tìm đoạn cao trào nhất để cắt thành các clip ngắn triệu view.',
    ],
    metrics: [
      { value: '2K / 4K', label: 'Độ nét hình ảnh chuẩn' },
      { value: 'Tự động', label: 'Lồng tiếng & làm phụ đề' },
      { value: 'Đa dạng', label: 'Khung hình dọc / ngang' },
    ],
  },
  {
    id: 'market-intel',
    number: '04',
    title: 'Săn Tin Hot & Nắm Bắt Xu Hướng Đối Thủ',
    subtitle: 'Cập nhật liên tục các trào lưu mới nhất, phân tích video triệu view của đối thủ để kênh của bạn luôn đón đầu làn sóng.',
    icon: Search,
    capabilities: [
      'Săn chủ đề hot đang lên xu hướng: Biết ngay trào lưu nào đang viral trên TikTok, Facebook để làm nội dung bắt trend kịp thời.',
      'Phân tích video triệu view của đối thủ: Học hỏi cách đối thủ mở đầu thu hút và giữ chân người xem để áp dụng cho kênh.',
      'Lắng nghe tâm lý khách mua hàng: Nắm bắt các câu hỏi, băn khoăn về giá cả và chất lượng của người mua để tư vấn đúng trọng tâm.',
    ],
    metrics: [
      { value: 'Realtime', label: 'Cập nhật trend mới nhất' },
      { value: 'Đa kênh', label: 'Theo dõi mạng xã hội' },
      { value: '100%', label: 'Gợi ý ý tưởng thực chiến' },
    ],
  },
]

const COMMAND_SCENARIOS = [
  {
    title: 'Lên chiến dịch nuôi kênh dài hạn & Tự động đăng bài',
    prompt: 'Hãy lập kế hoạch nuôi kênh dài hạn nhiều tháng cho tôi, tự động viết bài và lên lịch đăng đều đặn lên Facebook và TikTok vào khung giờ nhiều người xem nhất.',
    category: 'CHIẾN DỊCH & NUÔI KÊNH',
  },
  {
    title: 'Đăng bài đa kênh hàng loạt & Kéo tương tác tự động',
    prompt: 'Soạn thảo bài viết giới thiệu ưu đãi mới, đăng đồng loạt lên Fanpage, Instagram và tự động trả lời các bình luận hỏi giá của khách hàng.',
    category: 'ĐĂNG BÀI ĐA KÊNH',
  },
  {
    title: 'Tự động tạo video ngắn bắt trend từ kịch bản',
    prompt: 'Tìm chủ đề đang hot trong ngành của tôi, viết kịch bản video ngắn thu hút trong 3 giây đầu và tạo video hoàn chỉnh có giọng đọc AI cùng phụ đề.',
    category: 'LÀM VIDEO TỰ ĐỘNG',
  },
  {
    title: 'Săn tin hot & Phân tích bí quyết của đối thủ',
    prompt: 'Hãy phân tích các video có nhiều lượt xem nhất của đối thủ tuần qua, chỉ ra lý do video đó thu hút và gợi ý cho tôi 3 ý tưởng làm tương tự.',
    category: 'SĂN TREND ĐỐI THỦ',
  },
]

function ResponsiveGlassWrapper({
  children,
  className,
  glassClassName,
  borderRadius = 28,
  onClick,
}: {
  children: React.ReactNode
  className?: string
  glassClassName?: string
  borderRadius?: number
  onClick?: () => void
}) {
  return (
    <>
      {/* Desktop / Laptop: giữ nguyên component Glass quang học cao cấp */}
      <div className="hidden lg:block h-full">
        <Glass
          borderRadius={borderRadius}
          glassClassName={cn('w-full h-full', glassClassName)}
          className={cn('h-full', className)}
          onClick={onClick}
        >
          {children}
        </Glass>
      </div>

      {/* Mobile & Tablet (< lg): thay bằng .glass-card siêu nhẹ chống giật lag */}
      <div
        onClick={onClick}
        className={cn('block lg:hidden glass-card h-full w-full', className)}
      >
        {children}
      </div>
    </>
  )
}

const LAYER_KEY_MAP: Record<string, string> = {
  'campaign-strategy': 'strategy',
  'omni-distribution': 'distribution',
  'creative-studio': 'creative',
  'market-intel': 'intel',
}

export function AutonomousGrowthEngine() {
  const { t } = useTransClient('home')

  const handleApplyCommand = (text: string) => {
    navigator.clipboard.writeText(text)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('fillAgentPrompt', { detail: text }))
    }
    toast.success(t('growthEngine.scenarios.toastSuccess') || 'Đã nạp câu lệnh vào khung chat phía trên!')
  }

  return (
    <section id="autonomous-growth-engine" className="relative w-full px-4 py-16 sm:py-24 overflow-hidden select-none">
      <div className="max-w-6xl mx-auto space-y-20">

        {/* 1. Header Section - Giới thiệu hệ thống */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-zinc-950 dark:text-white leading-tight font-display">
            {t('growthEngine.header.title') || 'AI Agent Tự Động Vận Hành & Phát Triển Kênh'}
          </h2>

          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 font-light leading-relaxed max-w-2xl mx-auto">
            {t('growthEngine.header.subtitle') || 'Thay bạn làm trọn gói từ A-Z: lên chiến dịch nuôi kênh, viết bài, dựng video, tự động đăng tải đa nền tảng và chăm sóc khách hàng 24/7.'}
          </p>
        </div>

        {/* 2. 4 Lớp Hạ Tầng - Bento Grid Khối Lớn Chuẩn Enterprise với Kính Khúc Xạ */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {ARCHITECTURE_LAYERS.map((layer) => {
            const layerKey = LAYER_KEY_MAP[layer.id] || 'strategy'
            const title = t(`growthEngine.layers.${layerKey}.title`) || layer.title
            const subtitle = t(`growthEngine.layers.${layerKey}.subtitle`) || layer.subtitle
            const cap1 = t(`growthEngine.layers.${layerKey}.cap1`) || layer.capabilities[0]
            const cap2 = t(`growthEngine.layers.${layerKey}.cap2`) || layer.capabilities[1]
            const cap3 = t(`growthEngine.layers.${layerKey}.cap3`) || layer.capabilities[2]
            const caps = [cap1, cap2, cap3]
            const m1Val = t(`growthEngine.layers.${layerKey}.metric1Val`) || layer.metrics[0].value
            const m1Lbl = t(`growthEngine.layers.${layerKey}.metric1Lbl`) || layer.metrics[0].label
            const m2Val = t(`growthEngine.layers.${layerKey}.metric2Val`) || layer.metrics[1].value
            const m2Lbl = t(`growthEngine.layers.${layerKey}.metric2Lbl`) || layer.metrics[1].label
            const m3Val = t(`growthEngine.layers.${layerKey}.metric3Val`) || layer.metrics[2].value
            const m3Lbl = t(`growthEngine.layers.${layerKey}.metric3Lbl`) || layer.metrics[2].label
            const metrics = [
              { value: m1Val, label: m1Lbl },
              { value: m2Val, label: m2Lbl },
              { value: m3Val, label: m3Lbl },
            ]

            return (
              <ResponsiveGlassWrapper
                key={layer.id}
                borderRadius={28}
                className="flex flex-col justify-between h-full p-6 sm:p-7 w-full"
              >
                {/* Layer Top: Number & Icon */}
                <div className="space-y-5">
                  {/* Title & Subtitle */}
                  <div className="space-y-2">
                    <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white font-display">
                      {title}
                    </h3>
                    <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 font-light leading-relaxed">
                      {subtitle}
                    </p>
                  </div>

                  {/* Core Capabilities */}
                  <div className="pt-2 space-y-3">
                    {caps.map((cap, idx) => (
                      <div key={idx} className="flex items-start gap-3 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 font-light">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400/80 shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{cap}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Layer Bottom: Infrastructure Metrics Strip */}
                <div className="mt-8 pt-5 border-t border-zinc-200/80 dark:border-white/5 grid grid-cols-3 gap-2">
                  {metrics.map((m, mIdx) => (
                    <div key={mIdx} className="space-y-0.5">
                      <div className="text-base sm:text-lg font-semibold tracking-tight text-zinc-900 dark:text-white font-mono">
                        {m.value}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-light truncate">
                        {m.label}
                      </div>
                    </div>
                  ))}
                </div>
              </ResponsiveGlassWrapper>
            )
          })}
        </div>

        {/* 2.5 Dải Băng Năng Lực Tự Hành Vô Tận (Optical Refraction Glass Cards) */}
        <div className="pt-4 border-t border-zinc-200/80 dark:border-white/5">
          <CapabilityMarquee />
        </div>

        {/* 3. High-Impact Command Scenarios (Terminal Presets) */}
        <div className="space-y-6 pt-4">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white font-display">
              {t('growthEngine.scenarios.title') || 'Giao Việc Cho AI Agent Bằng Kịch Bản Mẫu'}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 font-light">
              {t('growthEngine.scenarios.subtitle') || 'Bấm vào kịch bản bên dưới để nạp câu lệnh vào khung chat và bắt đầu ngay.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {COMMAND_SCENARIOS.map((cmd, idx) => {
              const sKey = `s${idx + 1}`
              const cmdTitle = t(`growthEngine.scenarios.${sKey}Title`) || cmd.title
              const cmdPrompt = t(`growthEngine.scenarios.${sKey}Prompt`) || cmd.prompt
              return (
                <ResponsiveGlassWrapper
                  key={idx}
                  borderRadius={20}
                  glassClassName="cursor-pointer group hover:border-white/20 transition-all duration-300"
                  className="p-5 sm:p-6 flex flex-col justify-between gap-4 h-full cursor-pointer group"
                  onClick={() => handleApplyCommand(cmdPrompt)}
                >
                  <div className="flex items-center justify-between w-full">
                    <h4 className="text-sm font-semibold text-zinc-900 group-hover:text-black dark:text-white dark:group-hover:text-zinc-100 transition-colors">
                      {cmdTitle}
                    </h4>
                    <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-zinc-900 dark:text-zinc-500 dark:group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 font-light leading-relaxed">
                      {cmdPrompt}
                    </p>
                  </div>
                </ResponsiveGlassWrapper>
              )
            })}
          </div>
        </div>

        {/* 4. Global Infrastructure Performance Ribbon */}
        <ResponsiveGlassWrapper
          borderRadius={28}
          className="p-6"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center divide-y md:divide-y-0 md:divide-x divide-zinc-200/80 dark:divide-white/5">
            <div className="space-y-1 pt-4 md:pt-0">
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white font-display">
                {t('growthEngine.ribbon.stat1Val') || '10x'}
              </div>
              <div className="text-xs text-zinc-600 dark:text-zinc-400 font-light">
                {t('growthEngine.ribbon.stat1Lbl') || 'Tiết kiệm thời gian quản lý kênh'}
              </div>
            </div>
            <div className="space-y-1 pt-4 md:pt-0">
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white font-display">
                {t('growthEngine.ribbon.stat2Val') || '+300%'}
              </div>
              <div className="text-xs text-zinc-600 dark:text-zinc-400 font-light">
                {t('growthEngine.ribbon.stat2Lbl') || 'Gia tăng phạm vi tiếp cận tự nhiên'}
              </div>
            </div>
            <div className="space-y-1 pt-4 md:pt-0">
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white font-display">
                {t('growthEngine.ribbon.stat3Val') || '8+ Nền tảng'}
              </div>
              <div className="text-xs text-zinc-600 dark:text-zinc-400 font-light">
                {t('growthEngine.ribbon.stat3Lbl') || 'Đăng bài đồng loạt chỉ với 1 click'}
              </div>
            </div>
            <div className="space-y-1 pt-4 md:pt-0">
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white font-display">
                {t('growthEngine.ribbon.stat4Val') || '24/7'}
              </div>
              <div className="text-xs text-zinc-600 dark:text-zinc-400 font-light">
                {t('growthEngine.ribbon.stat4Lbl') || 'Tự động trực kênh & chăm sóc khách'}
              </div>
            </div>
          </div>
        </ResponsiveGlassWrapper>

      </div>
    </section>
  )
}

export default AutonomousGrowthEngine
