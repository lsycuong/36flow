/**
 * EmailLoginForm - 邮箱验证码登录表单（国外环境）
 * 支持 Google 登录 + 邮箱验证码登录，可按场景隐藏 Google 登录
 */

'use client'

import type { GoogleLoginParams } from '@/api/auth/auth.types'
import { zodResolver } from '@hookform/resolvers/zod'
import { GoogleLogin } from '@react-oauth/google'
import { Loader2 } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { emailCodeLoginApi, googleLoginApi, sendEmailCodeApi } from '@/api/auth/auth.api'

import { useTransClient } from '@/app/i18n/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useGetClientLng } from '@/hooks/useSystem'
import { useUserStore } from '@/store/user'
import { toast } from '@/utils/ui/toast'

import { useCountdown } from './useCountdown'

interface EmailLoginFormProps {
  /** 弹框模式：登录成功回调，替代 router.push */
  onLoginSuccess?: () => void
  /** 覆盖 searchParams 的 redirect */
  redirectUrl?: string
  /** 覆盖 searchParams 的 inviteCode */
  inviteCode?: string
  /** 是否显示 Google 登录 */
  showGoogleLogin?: boolean
}

interface EmailLoginFormData {
  email: string
  code: string
}

export function EmailLoginForm({
  onLoginSuccess,
  redirectUrl,
  inviteCode: inviteCodeProp,
  showGoogleLogin = true,
}: EmailLoginFormProps = {}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = redirectUrl ?? searchParams.get('redirect')
  const { setToken, setUserInfo } = useUserStore()
  const { t } = useTransClient('login')
  const lng = useGetClientLng()
  const { countdown, isCounting, start: startCountdown } = useCountdown()
  const [sendingCode, setSendingCode] = useState(false)
  const googleContainerRef = useRef<HTMLDivElement>(null)
  const [googleBtnWidth, setGoogleBtnWidth] = useState(0)

  useEffect(() => {
    if (!showGoogleLogin)
      return

    const el = googleContainerRef.current
    if (!el)
      return

    const observer = new ResizeObserver(() => {
      const w = el.offsetWidth
      if (w > 0)
        setGoogleBtnWidth(Math.min(w, 400))
    })
    observer.observe(el)

    return () => observer.disconnect()
  }, [showGoogleLogin])

  const schema = useMemo(
    () =>
      z.object({
        email: z.string().min(1, t('emailRequired')).email(t('emailInvalid')),
        code: z.string().min(1, t('emailCodeRequired')).length(6, t('emailCodeLength')),
      }),
    [t],
  )

  const form = useForm<EmailLoginFormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', code: '' },
  })

  /** 发送邮箱验证码 */
  const handleSendCode = async () => {
    const email = form.getValues('email')
    const result = await form.trigger('email')
    if (!result)
      return

    setSendingCode(true)
    try {
      const res = await sendEmailCodeApi({ mail: email })
      if (res?.code === 0) {
        toast.success(t('codeSentSuccess'))
        startCountdown()
      }
      else {
        toast.error(res?.message || t('codeSendFailed'))
      }
    }
    catch {
      toast.error(t('codeSendFailed'))
    }
    finally {
      setSendingCode(false)
    }
  }

  /** 邮箱验证码登录 */
  const handleSubmit = async (data: EmailLoginFormData) => {
    try {
      const inviteCode = inviteCodeProp ?? searchParams.get('inviteCode') ?? undefined
      const res = await emailCodeLoginApi({ mail: data.email, code: data.code, inviteCode })
      if (!res)
        return

      if (res.code === 0 && res.data.token) {
        setToken(res.data.token)
        if (res.data.userInfo) {
          setUserInfo(res.data.userInfo)
        }
        toast.success(t('loginSuccess'))
        if (onLoginSuccess) {
          onLoginSuccess()
        }
        else {
          router.push(redirect || '/')
        }
      }
      else {
        toast.error(res.message || t('loginFailed'))
      }
    }
    catch {
      toast.error(t('loginError'))
    }
  }

  /** Google 登录成功 */
  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      const params: GoogleLoginParams = {
        clientId: credentialResponse.clientId,
        credential: credentialResponse.credential,
      }
      const res = await googleLoginApi(params)
      if (!res) {
        toast.error(t('googleLoginFailed'))
        return
      }
      if (res.code === 0 && res.data.token) {
        setToken(res.data.token)
        if (res.data.userInfo) {
          setUserInfo(res.data.userInfo)
        }
        toast.success(t('loginSuccess'))
        if (onLoginSuccess) {
          onLoginSuccess()
        }
        else {
          router.push(redirect || '/')
        }
      }
      else {
        toast.error(res.message || t('googleLoginFailed'))
      }
    }
    catch {
      toast.error(t('googleLoginFailed'))
    }
  }

  return (
    <>
      {showGoogleLogin && (
        <>
          {/* Google 登录 */}
          <div ref={googleContainerRef} className="w-full flex justify-center py-0.5">
            {googleBtnWidth > 0 && (
              <GoogleLogin
                key={`${lng}-${googleBtnWidth}`}
                onSuccess={handleGoogleSuccess}
                onError={() => toast.error(t('googleLoginFailed'))}
                useOneTap={false}
                theme="outline"
                shape="pill"
                text="continue_with"
                locale={lng.replace('-', '_')}
                size="large"
                width={String(googleBtnWidth)}
              />
            )}
          </div>

          {/* 分隔线 */}
          <div className="my-6 flex items-center gap-4">
            <div className="h-px flex-1 bg-border" />
            <span className="text-sm text-muted-foreground/70">{t('or')}</span>
            <div className="h-px flex-1 bg-border" />
          </div>
        </>
      )}

      {/* 邮箱验证码表单 */}
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        {/* Email Field */}
        <div className="space-y-1.5 text-left">
          <label className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 block select-none">
            Email
          </label>
          <div className="relative flex items-center h-12 px-3.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white/60 dark:bg-zinc-900/60  transition-all focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">
            <svg height={20} viewBox="0 0 32 32" width={20} xmlns="http://www.w3.org/2000/svg" className="text-zinc-400 dark:text-zinc-500 shrink-0 fill-current">
              <g id="Layer_3" data-name="Layer 3">
                <path d="m30.853 13.87a15 15 0 0 0 -29.729 4.082 15.1 15.1 0 0 0 12.876 12.918 15.6 15.6 0 0 0 2.016.13 14.85 14.85 0 0 0 7.715-2.145 1 1 0 1 0 -1.031-1.711 13.007 13.007 0 1 1 5.458-6.529 2.149 2.149 0 0 1 -4.158-.759v-10.856a1 1 0 0 0 -2 0v1.726a8 8 0 1 0 .2 10.325 4.135 4.135 0 0 0 7.83.274 15.2 15.2 0 0 0 .823-7.455zm-14.853 8.13a6 6 0 1 1 6-6 6.006 6.006 0 0 1 -6 6z" />
              </g>
            </svg>
            <input
              type="email"
              placeholder={t('emailPlaceholder')}
              {...form.register('email')}
              className="w-full bg-transparent pl-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none border-none"
            />
          </div>
          {form.formState.errors.email && (
            <p className="mt-1 text-xs text-destructive">
              {form.formState.errors.email.message}
            </p>
          )}
        </div>

        {/* Verification Code Field */}
        <div className="space-y-1.5 text-left">
          <label className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 block select-none">
            {t('verificationCode') || 'Mã xác thực'}
          </label>
          <div className="flex gap-2">
            <div className="flex-1 relative flex items-center h-12 px-3.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white/60 dark:bg-zinc-900/60  transition-all focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">
              <svg height={20} viewBox="-64 0 512 512" width={20} xmlns="http://www.w3.org/2000/svg" className="text-zinc-400 dark:text-zinc-500 shrink-0 fill-current">
                <path d="m336 512h-288c-26.453125 0-48-21.523438-48-48v-224c0-26.476562 21.546875-48 48-48h288c26.453125 0 48 21.523438 48 48v224c0 26.476562-21.546875 48-48 48zm-288-288c-8.8125 0-16 7.167969-16 16v224c0 8.832031 7.1875 16 16 16h288c8.8125 0 16-7.167969 16-16v-224c0-8.832031-7.1875-16-16-16zm0 0" />
                <path d="m304 224c-8.832031 0-16-7.167969-16-16v-80c0-52.929688-43.070312-96-96-96s-96 43.070312-96 96v80c0 8.832031-7.167969 16-16 16s-16-7.167969-16-16v-80c0-70.59375 57.40625-128 128-128s128 57.40625 128 128v80c0 8.832031-7.167969 16-16 16zm0 0" />
              </svg>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoComplete="off"
                placeholder={t('enterCode')}
                {...form.register('code')}
                className="w-full bg-transparent pl-3 text-sm font-mono tracking-wider text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none border-none"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={isCounting || sendingCode}
              onClick={handleSendCode}
              className="h-12 shrink-0 cursor-pointer rounded-xl px-4 font-semibold text-xs sm:text-sm border-zinc-200 dark:border-white/10 bg-white/60 dark:bg-zinc-900/60 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              {sendingCode ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isCounting ? (
                `${countdown}s`
              ) : (
                t('sendCode')
              )}
            </Button>
          </div>
          {form.formState.errors.code && (
            <p className="mt-1 text-xs text-destructive">
              {form.formState.errors.code.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="h-12 w-full cursor-pointer rounded-xl text-sm sm:text-base font-semibold bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white transition-all mt-2"
        >
          {form.formState.isSubmitting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            t('login')
          )}
        </Button>
      </form>
    </>
  )
}
