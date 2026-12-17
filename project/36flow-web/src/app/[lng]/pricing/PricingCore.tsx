/**
 * PricingCore - Nạp Credit trực tiếp qua VietQR (1 VNĐ = 1 Credit)
 * Mô hình Pay-as-you-go: Nạp Credit hưởng ưu đãi bậc thang tới +25%, không phí duy trì tháng.
 * Cơ chế 2 bước: Chọn gói hoặc nhập số tiền tùy ý -> Chuyển sang màn hình quét mã QR VietQR.
 */

'use client'

import React, { useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Coins,
  Copy,
  Database,
  ExternalLink,
  Gift,
  HelpCircle,
  QrCode,
  Rocket,
  Send,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from 'lucide-react'
import Glass from '@/components/ui/Glass'
import { useTransClient } from '@/app/i18n/client'
import { useUserStore } from '@/store/user'
import { cn } from '@/utils/className'
import { toast } from '@/utils/ui/toast'

interface CreditPack {
  key: string
  amount: number
  credits: number
  bonusPercent: number
  isPopular?: boolean
  isBestValue?: boolean
  isVip?: boolean
  color: string
}

const CREDIT_PACKS: CreditPack[] = [
  {
    key: 'pack50k',
    amount: 50000,
    credits: 50000,
    bonusPercent: 0,
    color: 'emerald',
  },
  {
    key: 'pack100k',
    amount: 100000,
    credits: 105000,
    bonusPercent: 5,
    color: 'blue',
  },
  {
    key: 'pack200k',
    amount: 200000,
    credits: 220000,
    bonusPercent: 10,
    isPopular: true,
    color: 'indigo',
  },
  {
    key: 'pack500k',
    amount: 500000,
    credits: 575000,
    bonusPercent: 15,
    isBestValue: true,
    color: 'violet',
  },
  {
    key: 'pack1m',
    amount: 1000000,
    credits: 1200000,
    bonusPercent: 20,
    color: 'amber',
  },
  {
    key: 'pack2m',
    amount: 2000000,
    credits: 2500000,
    bonusPercent: 25,
    isVip: true,
    color: 'rose',
  },
]

export function calculateBonusPercent(amount: number): number {
  if (amount >= 2000000) return 25
  if (amount >= 1000000) return 20
  if (amount >= 500000) return 15
  if (amount >= 200000) return 10
  if (amount >= 100000) return 5
  return 0
}

export function calculateCredits(amount: number): number {
  const bonus = calculateBonusPercent(amount)
  return Math.round(amount * (1 + bonus / 100))
}

const QUICK_SUGGESTIONS = [
  150000,
  300000,
  600000,
  800000,
  1200000,
  1500000,
  3000000,
]

export default function PricingCore() {
  const { t } = useTransClient('pricing')
  const [selectedAmount, setSelectedAmount] = useState<number>(200000)
  const [customVnd, setCustomVnd] = useState<string>('200000')
  const [showQrView, setShowQrView] = useState<boolean>(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const topRef = useRef<HTMLDivElement>(null)

  const userInfo = useUserStore(state => state.userInfo)
  const creditsBalance = useUserStore(state => state.creditsBalance)
  const userId = userInfo?.id || (userInfo as any)?._id || 'user'

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text)
    setCopiedField(fieldName)
    toast.success(t('vietqr.copiedSuccess', { field: fieldName }) || `Đã sao chép ${fieldName}!`)
    setTimeout(() => setCopiedField(null), 2000)
  }

  const handleSelectPack = (pack: CreditPack) => {
    setSelectedAmount(pack.amount)
    setCustomVnd(String(pack.amount))
    setShowQrView(true)
    if (topRef.current) {
      topRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handleCustomInputChange = (val: string) => {
    setCustomVnd(val)
    const num = Number.parseInt(val, 10)
    if (!Number.isNaN(num) && num > 0) {
      setSelectedAmount(num)
    }
  }

  const handleSelectQuickSuggestion = (amount: number) => {
    setSelectedAmount(amount)
    setCustomVnd(String(amount))
  }

  const handleProceedCustom = () => {
    const num = Number.parseInt(customVnd, 10)
    if (Number.isNaN(num) || num < 10000) {
      toast.error(t('custom.minError') || 'Số tiền nạp tối thiểu là 10.000 VNĐ')
      return
    }
    setSelectedAmount(num)
    setShowQrView(true)
    if (topRef.current) {
      topRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const transferContent = `36flow${userId}`
  const qrImageUrl = `https://img.vietqr.io/image/ACB-19433111-compact2.png?amount=${selectedAmount}&addInfo=${encodeURIComponent(transferContent)}&accountName=LE%20SY%20CUONG`

  const activeBonusPercent = calculateBonusPercent(selectedAmount)
  const estimatedCredits = calculateCredits(selectedAmount)
  const bonusCredits = estimatedCredits - selectedAmount

  // ── VIETQR CONTENT (STEP 2) ──
  const renderVietQRContent = () => (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
      {/* Cột Trái: Mã VietQR */}
      <div className="md:col-span-5 flex flex-col items-center justify-center p-4 sm:p-5 rounded-2xl bg-zinc-50/90 dark:bg-white text-zinc-900 border border-zinc-200 dark:border-white/20 shadow-xs">
        <div className="w-full max-w-[240px] sm:max-w-[280px] md:max-w-full aspect-square flex items-center justify-center relative bg-white rounded-xl p-2 border border-zinc-200/60 dark:border-none shadow-xs">
          <img
            src={qrImageUrl}
            alt="VietQR Payment Code"
            className="w-full h-full object-contain rounded-lg"
            loading="eager"
          />
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-700">
          <QrCode className="w-3.5 h-3.5 text-emerald-600" />
          <span>{t('vietqr.scanPrompt') || 'Quét bằng mọi ứng dụng Ngân hàng'}</span>
        </div>
      </div>

      {/* Cột Phải: Thông tin Chuyển khoản */}
      <div className="md:col-span-7 space-y-4">
        {/* Số tiền & Credits nhận được */}
        <div className="p-4 rounded-xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 flex items-center justify-between">
          <div>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 block font-normal">
              {t('vietqr.amountToPay') || 'Số tiền nạp:'}
            </span>
            <span className="text-xl sm:text-2xl font-medium font-mono text-zinc-900 dark:text-white">
              {selectedAmount.toLocaleString('vi-VN')} VNĐ
            </span>
          </div>
          <div className="text-right">
            <span className="text-xs text-yellow-700 dark:text-yellow-300 block font-normal">
              {t('vietqr.creditsWillReceive') || 'Số Credits sẽ nhận:'}
            </span>
            <div className="flex items-center justify-end gap-1.5">
              <span className="text-xl sm:text-2xl font-medium font-mono text-yellow-600 dark:text-yellow-400">
                +{estimatedCredits.toLocaleString('vi-VN')}
              </span>
              {activeBonusPercent > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[11px] font-medium bg-yellow-50 text-yellow-600 border border-yellow-200 dark:bg-yellow-500/15 dark:text-yellow-300 dark:border-yellow-500/30">
                  +{activeBonusPercent}%
                </span>
              )}
            </div>
            {activeBonusPercent > 0 && (
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block">
                {t('vietqr.bonusNote', { percent: activeBonusPercent }) || `(Đã gồm +${activeBonusPercent}% tặng)`}
              </span>
            )}
          </div>
        </div>

        {/* Thông tin tài khoản nhận tiền */}
        <div className="divide-y divide-zinc-200 dark:divide-white/10 text-xs rounded-xl bg-zinc-50/80 dark:bg-white/[0.03] border border-zinc-200 dark:border-white/10 overflow-hidden">
          {/* Ngân hàng */}
          <div className="flex items-center justify-between p-2.5">
            <span className="text-zinc-500 dark:text-zinc-400">{t('vietqr.bank') || 'Ngân hàng'}</span>
            <span className="font-medium text-zinc-900 dark:text-white">{t('vietqr.bankName') || 'ACB (Ngân hàng Á Châu)'}</span>
          </div>

          {/* Chủ tài khoản */}
          <div className="flex items-center justify-between p-2.5">
            <span className="text-zinc-500 dark:text-zinc-400">{t('vietqr.accountHolder') || 'Chủ tài khoản'}</span>
            <span className="font-medium text-zinc-900 dark:text-white tracking-wider">LE SY CUONG</span>
          </div>

          {/* Số tài khoản */}
          <div className="flex items-center justify-between p-2.5">
            <div>
              <span className="text-zinc-500 dark:text-zinc-400 block text-[11px]">{t('vietqr.accountNumber') || 'Số tài khoản'}</span>
              <span className="font-mono font-medium text-zinc-900 dark:text-white text-sm">19433111</span>
            </div>
            <button
              type="button"
              onClick={() => copyToClipboard('19433111', t('vietqr.accountNumber') || 'Số tài khoản')}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-200/80 hover:bg-zinc-200 dark:bg-white/10 dark:hover:bg-white/15 text-xs text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer"
            >
              {copiedField === (t('vietqr.accountNumber') || 'Số tài khoản') ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedField === (t('vietqr.accountNumber') || 'Số tài khoản') ? (t('vietqr.copied') || 'Đã chép') : (t('vietqr.copy') || 'Sao chép')}</span>
            </button>
          </div>
        </div>

        {/* Nội dung chuyển khoản */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-amber-50/90 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30">
          <div className="min-w-0 pr-2">
            <span className="text-[11px] text-amber-800 dark:text-amber-300 block font-normal">
              {t('vietqr.transferContent') || 'Nội dung chuyển khoản (bắt buộc chính xác):'}
            </span>
            <span className="font-mono font-medium text-amber-900 dark:text-amber-200 text-sm sm:text-base break-all">{transferContent}</span>
          </div>
          <button
            type="button"
            onClick={() => copyToClipboard(transferContent, t('vietqr.transferContent') || 'Nội dung chuyển khoản')}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-500/20 dark:hover:bg-amber-500/30 text-xs font-medium text-amber-900 dark:text-amber-200 transition-colors cursor-pointer shrink-0"
          >
            {copiedField === (t('vietqr.transferContent') || 'Nội dung chuyển khoản') ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedField === (t('vietqr.transferContent') || 'Nội dung chuyển khoản') ? (t('vietqr.copied') || 'Đã chép') : (t('vietqr.copy') || 'Sao chép')}</span>
          </button>
        </div>

        {/* Security notice */}
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 pt-0.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{t('vietqr.security') || 'Thanh toán tự động bảo mật qua VietQR Napas 24/7. Hỗ trợ ngay khi cần.'}</span>
        </div>
      </div>
    </div>
  )

  return (
    <div ref={topRef} className="relative z-10 min-h-[100dvh] w-full flex flex-col items-center justify-start py-6 sm:py-10 px-3 sm:px-6 lg:px-8 bg-zinc-50 md:bg-transparent dark:bg-background md:dark:bg-transparent text-foreground">
      <div className="w-full max-w-6xl space-y-6 sm:space-y-8">

        {/* ── Top Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-1">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-medium tracking-tight text-zinc-900 dark:text-white">
                {t('title') || 'Nạp Credit & Bảng Giá Dịch Vụ'}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30">
                <Zap className="w-3 h-3" />
                {t('vietqr.rate') || '1 VNĐ = 1 Credit'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
              {t('subtitle') || 'Nạp Credit dùng tới đâu trừ tới đó, không phí duy trì tháng. Tặng ngay tới 1.000 lượt đăng bài MXH mỗi tháng!'}
            </p>
          </div>

          {/* Status Pills */}
          <div className="flex items-center gap-2 flex-wrap shrink-0 self-start sm:self-auto">
            {/* Free Posts Quota Pill */}
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-zinc-200 dark:bg-white/[0.05] dark:border-white/10 dark:backdrop-blur-md shadow-xs">
              <Send className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs text-zinc-500 dark:text-zinc-400">{t('monthlyPosts') || 'Đăng bài tháng:'}</span>
              <span className="font-mono text-sm font-medium text-zinc-900 dark:text-white">
                {Number((userInfo as any)?.remainingFreePosts ?? 300).toLocaleString('vi-VN')} / {Number((userInfo as any)?.monthlyQuota ?? 300).toLocaleString('vi-VN')}
              </span>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 rounded">
                {t('free') || 'miễn phí'}
              </span>
            </div>

            {/* Balance Pill */}
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-zinc-200 dark:bg-white/[0.05] dark:border-white/10 dark:backdrop-blur-md shadow-xs">
              <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs text-zinc-500 dark:text-zinc-400">{t('vietqr.balance') || 'Số dư:'}</span>
              <span className="font-mono text-sm font-medium text-zinc-900 dark:text-white">
                {(creditsBalance || 0).toLocaleString('vi-VN')}
              </span>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono">{t('vietqr.credits') || 'credits'}</span>
            </div>
          </div>
        </div>

        {/* ── BẢNG CHÍNH SÁCH ĐĂNG BÀI & ƯU ĐÃI (NẰM GẦN ĐẦU TRANG DỄ NHÌN) ── */}
        <div className="p-4 sm:p-5 rounded-2xl bg-zinc-50/80 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-zinc-900 dark:text-white font-medium text-sm sm:text-base">
            <Sparkles className="w-4 h-4 text-emerald-500" />
            <span>{t('banner.title') || 'Chính Sách Đăng Bài & Ưu Đãi Tài Khoản'}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            {/* Mục 1: Tài khoản mới */}
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white dark:bg-zinc-900/90 border border-zinc-200/60 dark:border-zinc-800">
              <div className="w-5 h-5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5 font-medium text-xs">
                1
              </div>
              <div className="text-xs space-y-0.5 leading-relaxed">
                <span className="font-medium text-zinc-900 dark:text-white block">
                  {t('banner.item1Title') || 'Tài khoản mới đăng ký:'}
                </span>
                <span className="text-zinc-500 dark:text-zinc-400">
                  {t('banner.item1Desc') || 'Được tặng dùng thử 300 bài đăng MXH miễn phí/tháng + 1.500 Credits trải nghiệm.'}
                </span>
              </div>
            </div>

            {/* Mục 2: Mở khóa 1.000 bài */}
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white dark:bg-zinc-900/90 border border-zinc-200/60 dark:border-zinc-800">
              <div className="w-5 h-5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 font-medium text-xs">
                2
              </div>
              <div className="text-xs space-y-0.5 leading-relaxed">
                <span className="font-medium text-zinc-900 dark:text-white block">
                  {t('banner.item2Title') || 'Mở khóa 1.000 bài/tháng:'}
                </span>
                <span className="text-zinc-500 dark:text-zinc-400">
                  {t('banner.item2Desc') || 'Chỉ cần nạp tiền từ 50.000đ trở lên, bạn được hưởng 1.000 bài đăng miễn phí mỗi tháng (làm mới mùng 1 hàng tháng).'}
                </span>
              </div>
            </div>

            {/* Mục 3: Nhu cầu trên 1.000 bài */}
            <div className="flex flex-col justify-between gap-2.5 p-3 rounded-xl bg-white dark:bg-zinc-900/90 border border-zinc-200/60 dark:border-zinc-800">
              <div className="flex items-start gap-2.5">
                <div className="w-5 h-5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 mt-0.5 font-medium text-xs">
                  3
                </div>
                <div className="text-xs space-y-0.5 leading-relaxed">
                  <span className="font-medium text-zinc-900 dark:text-white block">
                    {t('banner.item3Title') || 'Nhu cầu trên 1.000 bài/tháng:'}
                  </span>
                  <span className="text-zinc-500 dark:text-zinc-400">
                    {t('banner.item3Desc') || 'Liên hệ ngay để nâng cấp gói số lượng lớn không giới hạn.'}
                  </span>
                </div>
              </div>
              <a
                href="https://zalo.me/0865811722"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 w-full py-1.5 px-3 rounded-lg text-xs font-medium bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 dark:text-blue-300 border border-blue-200/60 dark:border-blue-500/30 transition-colors"
              >
                <span>Liên hệ</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>

        {/* ── BƯỚC 1: CHỌN GÓI NẠP HOẶC NHẬP TÙY Ý (NẾU CHƯA ẤN NẠP) ── */}
        {!showQrView && (
          <div className="space-y-8 animate-in fade-in-50 duration-300">
            {/* 1.1 DANH SÁCH 6 GÓI NẠP ĐỊNH SẴN */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <h2 className="text-base sm:text-lg font-medium text-zinc-900 dark:text-white flex items-center gap-2">
                  <span>{t('packs.title') || 'Chọn Gói Nạp Credit'}</span>
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {CREDIT_PACKS.map(pack => {
                  const packName = t(`packs.${pack.key}.name`)
                  const packDesc = t(`packs.${pack.key}.desc`)
                  const packBonusText = t(`packs.${pack.key}.bonusText`)

                  return (
                    <div
                      key={pack.key}
                      onClick={() => handleSelectPack(pack)}
                      className={cn(
                        'relative flex flex-col justify-between p-5 rounded-2xl border transition-all duration-200 cursor-pointer hover:shadow-md',
                        pack.isPopular
                          ? 'bg-white dark:bg-zinc-900/90 border-indigo-300 dark:border-indigo-500/40 shadow-xs hover:border-indigo-500'
                          : pack.isBestValue
                            ? 'bg-white dark:bg-zinc-900/90 border-violet-300 dark:border-violet-500/40 shadow-xs hover:border-violet-500'
                            : 'bg-white dark:bg-zinc-900/70 border-zinc-200 dark:border-zinc-800 shadow-xs hover:border-zinc-300 dark:hover:border-zinc-700',
                      )}
                    >
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                          {packName}
                        </span>
                        {pack.bonusPercent > 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-yellow-50 text-yellow-600 border border-yellow-200 dark:bg-yellow-500/15 dark:text-yellow-300 dark:border-yellow-500/30">
                            +{pack.bonusPercent}%
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-zinc-100 text-zinc-600 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400">
                            Cơ bản
                          </span>
                        )}
                      </div>

                      {/* Price & Credits Received */}
                      <div className="my-2 space-y-1">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-2xl sm:text-3xl font-medium text-zinc-900 dark:text-white font-mono">
                            {pack.amount.toLocaleString('vi-VN')}đ
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-yellow-600 dark:text-yellow-400 font-medium font-mono text-sm">
                          <Database className="w-4 h-4 shrink-0" />
                          <span>{pack.credits.toLocaleString('vi-VN')} Credits</span>
                        </div>
                        <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                          {packBonusText}
                        </p>
                      </div>

                      {/* Description */}
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 mb-3.5 line-clamp-2">
                        {packDesc}
                      </p>

                      {/* Select & Pay button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleSelectPack(pack)
                        }}
                        className="w-full py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-100 dark:text-zinc-950 cursor-pointer shadow-xs"
                      >
                        <span>{t('packs.btnSelect') || 'Nạp Gói Này'}</span>
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* 1.2 NẠP SỐ TIỀN TÙY Ý (CUSTOM AMOUNT) */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-5">
              <div className="space-y-1">
                <h3 className="text-base font-medium text-zinc-900 dark:text-white flex items-center gap-2">
                  <Gift className="w-4 h-4 text-emerald-500" />
                  <span>{t('custom.title') || 'Hoặc Nạp Số Tiền Tùy Ý'}</span>
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {t('custom.subtitle') || 'Hệ thống tự động áp dụng % tặng thêm bậc thang tương ứng theo số tiền bạn nạp.'}
                </p>
              </div>

              {/* Input + Quick Chips */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="relative flex-1">
                    <input
                      type="number"
                      min={10000}
                      step={10000}
                      value={customVnd}
                      onChange={e => handleCustomInputChange(e.target.value)}
                      placeholder={t('custom.inputPlaceholder') || 'Nhập số tiền (ví dụ: 600000, 1200000...)'}
                      className="w-full bg-zinc-50 border border-zinc-200 dark:bg-white/[0.04] dark:border-white/10 focus:border-emerald-500 focus:bg-white dark:focus:border-emerald-500/60 rounded-xl px-4 py-3 text-base font-mono text-zinc-900 dark:text-white focus:outline-none transition-colors"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400 font-mono">
                      VNĐ
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleProceedCustom}
                    className="py-3 px-6 rounded-xl text-sm font-medium bg-emerald-600 hover:bg-emerald-500 text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs shrink-0"
                  >
                    <span>{t('custom.btnProceed', { amount: selectedAmount.toLocaleString('vi-VN') }) || `Tiến Hành Nạp ${selectedAmount.toLocaleString('vi-VN')} VNĐ`}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Quick Suggestion Chips */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-normal mr-1">
                    {t('custom.quickSuggestions') || 'Gợi ý nhanh:'}
                  </span>
                  {QUICK_SUGGESTIONS.map(amt => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleSelectQuickSuggestion(amt)}
                      className={cn(
                        'px-2.5 py-1 rounded-lg text-xs font-mono transition-colors cursor-pointer border',
                        selectedAmount === amt
                          ? 'bg-yellow-500/15 border-yellow-500/40 text-yellow-600 dark:text-yellow-400 font-medium'
                          : 'bg-zinc-100 dark:bg-zinc-800/80 border-transparent text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 font-normal',
                      )}
                    >
                      {amt.toLocaleString('vi-VN')}đ
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Calculation Preview Card */}
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-500 dark:text-zinc-400 font-normal">
                    {t('custom.summaryAmount') || 'Số tiền nạp:'}
                  </span>
                  <span className="font-mono text-sm font-medium text-zinc-900 dark:text-white">
                    {selectedAmount.toLocaleString('vi-VN')} VNĐ
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-zinc-500 dark:text-zinc-400 font-normal">
                    {t('custom.summaryBonus') || 'Tặng bậc thang:'}
                  </span>
                  {activeBonusPercent > 0 ? (
                    <span className="px-2 py-0.5 rounded-full font-medium bg-yellow-50 text-yellow-600 border border-yellow-200 dark:bg-yellow-500/15 dark:text-yellow-300 dark:border-yellow-500/30 text-xs">
                      +{activeBonusPercent}% (+{bonusCredits.toLocaleString('vi-VN')} Credits)
                    </span>
                  ) : (
                    <span className="text-zinc-400 italic">
                      {t('custom.noBonus') || 'Nạp từ 100k để nhận thêm tặng %'}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-yellow-700 dark:text-yellow-300 font-normal">
                    {t('custom.summaryReceive') || 'Tổng Credits nhận được:'}
                  </span>
                  <span className="font-mono text-base text-yellow-600 dark:text-yellow-400 font-medium">
                    {estimatedCredits.toLocaleString('vi-VN')} Credits
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── BƯỚC 2: QUÉT MÃ QR VIETQR (KHI ĐÃ BẤM NẠP) ── */}
        {showQrView && (
          <div className="space-y-4 animate-in fade-in-50 duration-300">
            {/* Back button */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowQrView(false)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t('vietqr.btnBack') || 'Chọn gói hoặc đổi số tiền khác'}</span>
              </button>

              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                Tự động cộng Credit sau 5 - 30 giây
              </span>
            </div>

            {/* Light Mode Card */}
            <div className="block dark:hidden w-full p-4 sm:p-6 md:p-8 rounded-[24px] bg-white border border-zinc-200/90 shadow-sm">
              {renderVietQRContent()}
            </div>

            {/* Dark Mode Glass Card */}
            <div className="hidden dark:block w-full">
              <Glass
                borderRadius={24}
                borderGlow
                borderGlowSize="360px"
                className="w-full p-4 sm:p-6 md:p-8 shadow-2xl bg-black/40 border border-white/15 backdrop-blur-xl"
              >
                {renderVietQRContent()}
              </Glass>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
