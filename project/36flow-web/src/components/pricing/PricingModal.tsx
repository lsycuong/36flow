/**
 * PricingModal - Global VietQR Recharge Modal
 * Built with GetLayers.ai design specification: rounded-[32px], obsidian theme (#060507), metallic buttons & glassmorphism.
 */

'use client'

import { Check, Copy, QrCode, ShieldCheck, Sparkles, X, Zap } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useTransClient } from '@/app/i18n/client'
import { Button } from '@/components/ui/button'
import { usePricingStore } from '@/store/pricingStore'
import { useUserStore } from '@/store/user'
import { cn } from '@/utils/className'
import { toast } from '@/utils/ui/toast'

function calculateBonusPercent(amount: number): number {
  if (amount >= 2000000) return 25
  if (amount >= 1000000) return 20
  if (amount >= 500000) return 15
  if (amount >= 200000) return 10
  if (amount >= 100000) return 5
  return 0
}

function calculateCredits(amount: number): number {
  const bonus = calculateBonusPercent(amount)
  return Math.round(amount * (1 + bonus / 100))
}

const PRESET_AMOUNTS = [
  { amount: 50000, label: '50.000 VNĐ', credits: 50000 },
  { amount: 100000, label: '100.000 VNĐ', credits: 105000 },
  { amount: 200000, label: '200.000 VNĐ', credits: 220000, popular: true },
  { amount: 500000, label: '500.000 VNĐ', credits: 575000 },
  { amount: 1000000, label: '1.000.000 VNĐ', credits: 1200000 },
  { amount: 2000000, label: '2.000.000 VNĐ', credits: 2500000 },
]

export function PricingModal() {
  const { t } = useTransClient('pricing')
  const { isOpen, closeModal } = usePricingStore()
  const [selectedAmount, setSelectedAmount] = useState<number>(200000)
  const [customVnd, setCustomVnd] = useState<string>('200000')
  const [copiedField, setCopiedField] = useState<string | null>(null)

  const userInfo = useUserStore(state => state.userInfo)
  const creditsBalance = useUserStore(state => state.creditsBalance)
  const userId = userInfo?.id || (userInfo as any)?._id || 'user'

  if (!isOpen) return null

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text)
    setCopiedField(fieldName)
    toast.success(`Đã sao chép ${fieldName}!`)
    setTimeout(() => setCopiedField(null), 2000)
  }

  const handleSelectAmount = (amount: number) => {
    setSelectedAmount(amount)
    setCustomVnd(String(amount))
  }

  const handleCustomInputChange = (val: string) => {
    setCustomVnd(val)
    const num = parseInt(val, 10)
    if (!isNaN(num) && num > 0) {
      setSelectedAmount(num)
    }
  }

  const transferContent = `36flow${userId}`
  const qrImageUrl = `https://img.vietqr.io/image/ACB-19433111-compact2.png?amount=${selectedAmount}&addInfo=${encodeURIComponent(transferContent)}&accountName=LE%20SY%20CUONG`

  const modalContent = (
    <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/80 backdrop-blur-xl p-4 sm:p-6 overflow-y-auto">
      <div
        className={cn(
          'relative w-full max-w-3xl rounded-[32px] border border-purple-500/30 bg-[#060507] text-white p-6 sm:p-8 shadow-2xl shadow-purple-950/40',
          'my-auto max-h-[90vh] overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 space-y-6',
        )}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={closeModal}
          className="absolute top-6 right-6 p-2 rounded-full border border-white/10 bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Title */}
        <div className="text-center max-w-xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-purple-500/30 bg-purple-500/10 text-xs font-semibold text-purple-300">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>Tỷ lệ quy đổi: 1 VNĐ = 1 Credit</span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Nạp Credit Quét Mã VietQR
          </h2>

          <p className="text-xs text-zinc-400">
            Mở ứng dụng ngân hàng hoặc ví điện tử để quét mã thanh toán. Credit được cộng tự động ngay lập tức.
          </p>

          {/* Current Balance Tag */}
          <div className="pt-1 inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-purple-500/30 bg-purple-950/40 text-xs text-purple-300 font-medium">
            <Zap className="w-4 h-4 fill-current text-purple-400" />
            <span>Số dư hiện tại: <strong className="text-white font-bold ml-1">{(creditsBalance || 0).toLocaleString('vi-VN')} Credits</strong></span>
          </div>
        </div>

        {/* Quick Preset Amount Selectors */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider">
            Chọn nhanh số tiền nạp
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {PRESET_AMOUNTS.map((item) => (
              <button
                key={item.amount}
                type="button"
                onClick={() => handleSelectAmount(item.amount)}
                className={cn(
                  'relative py-2.5 px-2 rounded-2xl border text-xs font-bold transition-all cursor-pointer text-center flex flex-col items-center justify-center gap-0.5',
                  selectedAmount === item.amount
                    ? 'border-purple-400 bg-purple-500/20 text-white shadow-lg shadow-purple-500/20 scale-[1.02]'
                    : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/20 hover:bg-white/[0.07]',
                )}
              >
                {item.popular && (
                  <span className="absolute -top-2.5 px-2 py-0.5 rounded-full bg-purple-500 text-[8px] font-extrabold text-white uppercase tracking-wider">
                    HOT
                  </span>
                )}
                <span>{item.label}</span>
                <span className="text-[10px] font-normal text-purple-300">{item.credits.toLocaleString('vi-VN')} Credits</span>
              </button>
            ))}
          </div>
        </div>

        {/* Custom Amount Input */}
        <div className="p-3.5 rounded-2xl border border-white/10 bg-black/40 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-zinc-300">Hoặc nhập số tiền tùy chỉnh (VNĐ)</label>
            <span className="text-[11px] text-purple-300">Tối thiểu: 10.000 VNĐ</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <input
                type="number"
                min={10000}
                step={10000}
                value={customVnd}
                onChange={e => handleCustomInputChange(e.target.value)}
                className="w-full pl-3.5 pr-12 py-2 rounded-xl border border-white/10 bg-white/5 text-white text-xs font-bold focus:outline-none focus:ring-1 focus:ring-purple-400"
                placeholder="100000"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400">VNĐ</span>
            </div>

            <div className="w-full px-3.5 py-2 rounded-xl border border-purple-500/30 bg-purple-950/30 text-purple-300 text-xs font-bold flex items-center justify-between">
              <span className="text-[11px] text-zinc-400 font-normal">Nhận ngay:</span>
              <span className="flex items-center gap-1 text-white">
                <Zap className="w-3.5 h-3.5 fill-current text-purple-400" />
                +{calculateCredits(selectedAmount).toLocaleString('vi-VN')} Credits
                {calculateBonusPercent(selectedAmount) > 0 && (
                  <span className="text-[10px] text-rose-400 ml-1">
                    (+{calculateBonusPercent(selectedAmount)}%)
                  </span>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* VietQR Code & Transfer Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center pt-2 border-t border-white/10">
          
          {/* VietQR Image Container */}
          <div className="md:col-span-5 flex flex-col items-center justify-center p-4 rounded-2xl bg-white text-zinc-900 border border-white/20 shadow-xl">
            <img
              src={qrImageUrl}
              alt="VietQR Payment Code"
              className="w-48 h-auto object-contain rounded-lg shadow-sm"
            />
            <span className="text-[10px] text-zinc-600 font-semibold mt-2 text-center">
              Quét mã bằng App Ngân hàng / MoMo / ZaloPay
            </span>
          </div>

          {/* Transfer Details Card */}
          <div className="md:col-span-7 space-y-2.5 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
              <span className="text-zinc-400">Ngân hàng:</span>
              <span className="font-bold text-white">ACB (Ngân hàng TMCP Á Châu)</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
              <span className="text-zinc-400">Chủ tài khoản:</span>
              <span className="font-bold text-emerald-400">LE SY CUONG</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
              <span className="text-zinc-400">Số tài khoản:</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-white text-sm">19433111</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard('19433111', 'Số tài khoản')}
                  className="p-1 text-purple-400 hover:text-purple-300 transition-colors cursor-pointer"
                  title="Sao chép số tài khoản"
                >
                  {copiedField === 'Số tài khoản' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-purple-950/50 border border-purple-500/40">
              <span className="text-purple-300 font-medium">Nội dung chuyển khoản:</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-yellow-300 text-sm">{transferContent}</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(transferContent, 'Nội dung chuyển khoản')}
                  className="p-1 text-yellow-400 hover:text-yellow-300 transition-colors cursor-pointer"
                  title="Sao chép nội dung"
                >
                  {copiedField === 'Nội dung chuyển khoản' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
              <span className="text-zinc-400">Số tiền thanh toán:</span>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-sm">{selectedAmount.toLocaleString('vi-VN')} VNĐ</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(String(selectedAmount), 'Số tiền')}
                  className="p-1 text-purple-400 hover:text-purple-300 transition-colors cursor-pointer"
                  title="Sao chép số tiền"
                >
                  {copiedField === 'Số tiền' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

        </div>

        {/* Confirmation Button */}
        <div>
          <Button
            onClick={() => {
              toast.success('Hệ thống đang tự động kiểm tra giao dịch nạp tiền của bạn!')
              closeModal()
            }}
            className="w-full rounded-xl bg-gradient-to-r from-purple-500 via-indigo-600 to-purple-600 text-white font-semibold hover:opacity-95 py-2.5 cursor-pointer shadow-lg shadow-purple-500/20 text-xs"
          >
            Đã Chuyển Tiền • Kiểm Tra Tự Động
          </Button>
        </div>

        {/* Guarantee Footer */}
        <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-zinc-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Thanh toán bảo mật VietQR 24/7</span>
          </div>
          <div className="flex items-center gap-3">
            <span>Tự động cộng Credit</span>
            <span>•</span>
            <span>Hạn dùng: Vĩnh viễn</span>
          </div>
        </div>
      </div>
    </div>
  )

  return typeof window !== 'undefined' ? createPortal(modalContent, document.body) : null
}
