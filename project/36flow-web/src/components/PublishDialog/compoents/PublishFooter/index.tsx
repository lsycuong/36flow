/**
 * 发布弹框底部操作栏
 * 包含发布按钮等操作
 */

import { ArrowRight, Rocket } from 'lucide-react'
import { memo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useTransClient } from '@/app/i18n/client'
import PublishDatePicker from '@/components/PublishDialog/compoents/PublishDatePicker'
import { useValidatedPublishTrigger } from '@/components/PublishDialog/hooks/useValidatedPublishTrigger'
import { usePublishDialog } from '@/components/PublishDialog/usePublishDialog'
import { Button } from '@/components/ui/button'
import { useUserStore } from '@/store/user'

interface PublishFooterProps {
  createLoading: boolean
  // 外部回调
  onPublish: () => void
  onNextStep: () => void
}

/**
 * 发布弹框底部操作栏
 */
export const PublishFooter = memo(
  ({
    createLoading,
    onPublish,
    onNextStep,
  }: PublishFooterProps) => {
    const { t } = useTransClient('publish')
    const remainingFreePosts = useUserStore(state => state.remainingFreePosts ?? (state.userInfo as any)?.remainingFreePosts ?? 300)
    const monthlyQuota = useUserStore(state => state.monthlyQuota ?? (state.userInfo as any)?.monthlyQuota ?? 300)

    const { step, pubListChoosed } = usePublishDialog(
      useShallow(state => ({
        step: state.step,
        pubListChoosed: state.pubListChoosed,
      })),
    )
    const { triggerPublish } = useValidatedPublishTrigger(onPublish)

    // ============ Render ============

    return (
      <div
        className="flex items-center border-t border-border justify-between box-border p-5 gap-4"
        onClick={e => e.stopPropagation()}
        data-testid="publish-footer"
      >
        {/* Hạn mức đăng bài tháng */}
        <div className="flex items-center gap-2 text-xs select-none">
          <Rocket className="h-4 w-4 text-emerald-500 shrink-0" />
          {remainingFreePosts > 0 ? (
            <span className="text-muted-foreground">
              Hạn mức tháng: <strong className="text-emerald-500 font-semibold">{remainingFreePosts}</strong> / {monthlyQuota} bài miễn phí
            </span>
          ) : (
            <span className="text-amber-500">
              Đã hết lượt miễn phí (cước: <strong>600 Credits/bài</strong>)
            </span>
          )}
        </div>

        <div className="flex justify-end gap-3 shrink-0">
          {step === 0 && pubListChoosed.length >= 2 ? (
            <Button
              size="lg"
              variant="outline"
              onClick={onNextStep}
              className="gap-2 cursor-pointer"
              data-testid="publish-customize-button"
            >
              {t('buttons.customizePerAccount')}
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <PublishDatePicker loading={createLoading} onClick={triggerPublish} />
          )}
        </div>
      </div>
    )
  },
)

PublishFooter.displayName = 'PublishFooter'

export default PublishFooter
