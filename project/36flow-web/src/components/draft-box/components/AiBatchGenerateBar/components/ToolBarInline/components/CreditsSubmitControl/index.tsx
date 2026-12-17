import type { CreditsSubmitControlProps } from '../../types'
import { AlertCircle, ArrowUp, Database, Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/utils/className'
import { calculateMediaCredits } from '@/utils/credit'

export function CreditsSubmitControl({
  isLoading,
  onSubmit,
  contentType = 'image_text',
  duration = 5,
  resolution = '720p',
  quantity = 1,
  imageCount = 1,
  mediaModel,
}: CreditsSubmitControlProps) {
  const router = useRouter()
  const isVideoMode = contentType === 'video'

  const estimatedCredits = calculateMediaCredits({
    assetType: isVideoMode ? 'VIDEO' : (imageCount > 1 ? 'MULTI_IMAGE' : 'SINGLE_IMAGE'),
    mediaModel: mediaModel || (isVideoMode ? 'seedance_2.5' : 'gpt-image-2'),
    resolution,
    durationSeconds: duration,
    draftQuantity: quantity,
    imageCount,
  })

  const handleCreditClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    router.push('/pricing')
  }

  return (
    <div className="flex items-center gap-2">
      {/* Live Model-Specific Credit Estimation Badge with FAQ Tooltip */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={handleCreditClick}
          title="Bấm để xem bảng giá & nạp credits"
          className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400 text-xs font-semibold hover:bg-amber-500/20 hover:border-amber-500/60 transition-all cursor-pointer shadow-sm select-none"
        >
          <Database className="w-3.5 h-3.5" />
          <span className="font-mono">{estimatedCredits.toLocaleString('vi-VN')}</span>
        </button>

        <TooltipProvider delayDuration={150}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="w-4 h-4 rounded-full flex items-center justify-center text-muted-foreground hover:text-amber-400 hover:bg-amber-500/10 transition-colors cursor-help shrink-0"
                aria-label="FAQ Mức sử dụng credit"
              >
                <AlertCircle className="w-3.5 h-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs text-[11px] leading-relaxed p-2">
              Mức sử dụng credit chỉ là ước tính và có thể thay đổi tùy thuộc vào kết quả thực tế.
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <button
        data-testid="draftbox-ai-submit-btn"
        type="button"
        className={cn(
          'flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-foreground text-background transition-colors hover:bg-foreground/90',
          isLoading && 'pointer-events-none opacity-60',
        )}
        disabled={isLoading}
        onClick={onSubmit}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ArrowUp className="h-4 w-4" />
        )}
      </button>
    </div>
  )
}
