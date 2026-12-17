/**
 * LoginDialog - 全局登录弹框组件
 * 在当前页面弹出登录表单，避免跳转到独立登录页
 */

'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { memo, useCallback } from 'react'
import { useShallow } from 'zustand/shallow'

import { EmailLoginForm } from '@/app/[lng]/auth/login/components/LoginContent/EmailLoginForm'
import { useTransClient } from '@/app/i18n/client'
import logo from '@/assets/images/logo.png'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'

import { useIsMobile } from '@/hooks/useIsMobile'
import { useLoginDialogStore } from '@/store/login-dialog'
import { cn } from '@/utils/className'

export default function LoginDialog() {
  const { visible } = useLoginDialogStore(
    useShallow(state => ({ visible: state.visible })),
  )

  if (!visible)
    return null

  return <LoginDialogContent />
}

const LoginDialogContent = memo(() => {
  const router = useRouter()
  const { t } = useTransClient('login')
  const isMobile = useIsMobile()
  const { redirectUrl, inviteCode, fromGuard, closeLoginDialog } = useLoginDialogStore(
    useShallow(state => ({
      redirectUrl: state.redirectUrl,
      inviteCode: state.inviteCode,
      fromGuard: state.fromGuard,
      closeLoginDialog: state.closeLoginDialog,
    })),
  )

  const handleOpenChange = useCallback((open: boolean) => {
    if (!open) {
      closeLoginDialog()
      if (fromGuard) {
        router.push('/')
      }
    }
  }, [closeLoginDialog, fromGuard, router])

  const handleLoginSuccess = useCallback(() => {
    closeLoginDialog()
    if (fromGuard) {
      window.location.reload()
    }
    else if (redirectUrl) {
      router.push(redirectUrl)
    }
  }, [closeLoginDialog, fromGuard, redirectUrl, router])

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent
        className={cn(
          'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121214] text-foreground shadow-2xl dark:shadow-[0_25px_70px_rgba(0,0,0,0.85)]',
          'max-h-[85vh] sm:max-h-[90vh] overflow-y-auto scrollbar-hover',
          isMobile
            ? 'fixed bottom-0 left-0 right-0 top-auto translate-x-0 translate-y-0 rounded-t-[28px] rounded-b-none border-x-0 border-b-0 border-t p-6 w-full max-w-none data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom'
            : 'sm:w-[450px] sm:max-w-[95vw] p-7 sm:p-8 rounded-[24px]',
        )}
      >
        <DialogTitle className="sr-only">{t('welcomeBack')}</DialogTitle>

        {/* Brand Header */}
        <div className="flex flex-col items-center pb-2 pt-1 text-center select-none">
          <div className="relative mb-3 flex items-center justify-center w-13 h-13 rounded-xl bg-gradient-to-b from-zinc-100 to-zinc-200/80 border border-zinc-200 dark:from-zinc-800/70 dark:to-zinc-900 dark:border-zinc-700/50 dark:shadow-inner">
            <Image
              src={logo}
              alt="36Flow"
              width={34}
              height={34}
              className="object-contain drop-shadow"
            />
          </div>
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-white tracking-tight">{t('welcomeBack')}</h2>
          <p className="mt-1 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 font-light leading-relaxed max-w-xs">
            {t('loginSubtitle')}
          </p>
        </div>

        {/* 登录表单 */}
        <div className="px-1 sm:px-2">
          <EmailLoginForm
            onLoginSuccess={handleLoginSuccess}
            redirectUrl={redirectUrl}
            inviteCode={inviteCode}
          />
        </div>

        {/* 底部条款 */}
        <p className="pt-2 pb-1 text-center text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed select-none">
          {t('termsText')}
          {' '}
          <Link
            href="/websit/terms-of-service"
            onClick={() => closeLoginDialog()}
            className="text-zinc-600 underline underline-offset-2 hover:text-zinc-900 transition-colors dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            {t('termsOfService')}
          </Link>
          {' '}
          {t('and')}
          {' '}
          <Link
            href="/websit/privacy-policy"
            onClick={() => closeLoginDialog()}
            className="text-zinc-600 underline underline-offset-2 hover:text-zinc-900 transition-colors dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            {t('privacyPolicy')}
          </Link>
        </p>
      </DialogContent>
    </Dialog>
  )
})

LoginDialogContent.displayName = 'LoginDialogContent'
