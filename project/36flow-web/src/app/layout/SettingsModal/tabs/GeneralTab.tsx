/**
 * GeneralTab - Cài đặt & Tài khoản (General & Profile Settings)
 * Hợp nhất thông tin hồ sơ người dùng, giao diện và ngôn ngữ hệ thống.
 */

'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { setCookie } from 'cookies-next'
import { useTheme } from 'next-themes'
import { Camera, Check, Edit2, Globe, Loader2, Moon, Palette, Sun, User } from 'lucide-react'
import { useShallow } from 'zustand/shallow'
import { updateUserInfoApi } from '@/api/auth/auth.api'
import { uploadToOss } from '@/api/materials/material.api'
import { useTransClient } from '@/app/i18n/client'
import { getAllLanguageOptions } from '@/app/i18n/languageConfig'
import { cookieName } from '@/app/i18n/settings'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useGetClientLng } from '@/hooks/useSystem'
import { useUserStore } from '@/store/user'
import { cn } from '@/utils/className'
import { getOssUrl } from '@/utils/oss'
import { toast } from '@/utils/ui/toast'
import { AvatarCropModal } from './components/AvatarCropModal'

import darkColorImg from '../images/darkColor.png'
import followSystemImg from '../images/followSystem.png'
import lightColorImg from '../images/lightColor.png'

const languageOptions = getAllLanguageOptions()

const themeOptions: { value: string, labelKey: string, image: typeof lightColorImg }[] = [
  { value: 'light', labelKey: 'general.themeLight', image: lightColorImg },
  { value: 'dark', labelKey: 'general.themeDark', image: darkColorImg },
  { value: 'system', labelKey: 'general.themeSystem', image: followSystemImg },
]

export function GeneralTab() {
  const { t } = useTransClient('settings')
  const { t: tCommon } = useTransClient('common')
  const router = useRouter()
  const lng = useGetClientLng()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { userInfo, getUserInfo, token } = useUserStore(
    useShallow(state => ({
      userInfo: state.userInfo,
      getUserInfo: state.getUserInfo,
      token: state.token,
    })),
  )

  const isLoggedIn = Boolean(token)

  // Profile states
  const [isEditingName, setIsEditingName] = useState(false)
  const [editName, setEditName] = useState(userInfo?.name || '')
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [cropModalOpen, setCropModalOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  // Language & Theme states
  const [isChangingLanguage, setIsChangingLanguage] = useState(false)
  const { theme, setTheme } = useTheme()

  const avatarUrl = userInfo?.avatar ? getOssUrl(userInfo.avatar) : ''

  const handleAvatarClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error(t('profile.avatarTypeError') || 'Vui lòng chọn tệp hình ảnh hợp lệ.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error(t('profile.avatarSizeError') || 'Kích thước ảnh không được vượt quá 5MB.')
      return
    }

    setSelectedFile(file)
    setCropModalOpen(true)

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleCropComplete = async (blob: Blob) => {
    setIsUploadingAvatar(true)
    try {
      const file = new File([blob], `avatar_${Date.now()}.png`, { type: 'image/png' })
      const ossPath = await uploadToOss(file)

      const response = await updateUserInfoApi({
        name: userInfo?.name || '',
        avatar: ossPath,
      })

      if (response?.code === 0 && response.data) {
        await getUserInfo()
        toast.success(t('profile.avatarUpdateSuccess') || 'Cập nhật ảnh đại diện thành công.')
        setCropModalOpen(false)
        setSelectedFile(null)
      } else {
        toast.error(response?.message || t('profile.avatarUpdateFailed') || 'Cập nhật ảnh đại diện thất bại.')
      }
    } catch (error) {
      console.error('Avatar upload failed:', error)
      toast.error(t('profile.avatarUpdateFailed') || 'Cập nhật ảnh đại diện thất bại.')
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  const handleCropModalClose = () => {
    setCropModalOpen(false)
    setSelectedFile(null)
  }

  const handleSaveName = async () => {
    if (!editName.trim()) {
      toast.error(t('profile.nameRequired') || 'Tên hiển thị không được để trống.')
      return
    }

    if (editName.length < 2 || editName.length > 20) {
      toast.error(t('profile.nameLengthError') || 'Độ dài tên phải từ 2 đến 20 ký tự.')
      return
    }

    setIsSaving(true)
    try {
      const response = await updateUserInfoApi({
        name: editName.trim(),
        avatar: userInfo?.avatar,
      })

      if (response?.code === 0 && response.data) {
        await getUserInfo()
        toast.success(t('profile.nameUpdateSuccess') || 'Cập nhật tên thành công.')
        setIsEditingName(false)
      } else {
        toast.error(response?.message || t('profile.nameUpdateFailed') || 'Cập nhật tên thất bại.')
      }
    } catch {
      toast.error(t('profile.nameUpdateFailed') || 'Cập nhật tên thất bại.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleLanguageChange = async (newLng: string) => {
    if (isChangingLanguage || newLng === lng) return
    setIsChangingLanguage(true)

    try {
      setCookie(cookieName, newLng, { path: '/' })
      const currentPath = location.pathname
      const pathWithoutLang = currentPath.replace(`/${lng}`, '') || '/'
      const newPath = `/${newLng}${pathWithoutLang}`

      await router.push(newPath)
      router.refresh()
    } catch (error) {
      console.error('Language change failed:', error)
      setIsChangingLanguage(false)
    }
  }

  return (
    <div className="w-full space-y-7 animate-in fade-in-50 duration-200">
      {/* ── Section 1: Hồ Sơ Tài Khoản ── */}
      {isLoggedIn && (
        <div className="space-y-3 pb-6 border-b border-border/60">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground uppercase tracking-wider">
            <User className="w-3.5 h-3.5 text-primary" />
            <span>Hồ sơ tài khoản cá nhân</span>
          </div>

          <div className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border/60">
            {/* Avatar container */}
            <div className="group relative shrink-0 cursor-pointer" onClick={handleAvatarClick}>
              <Avatar className="h-16 w-16 border-2 border-border/80 shadow-xs">
                <AvatarImage src={avatarUrl} alt={userInfo?.name || ''} className="object-cover" />
                <AvatarFallback className="font-semibold bg-muted text-foreground">
                  {userInfo?.name?.charAt(0)?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div
                className={cn(
                  'absolute inset-0 flex items-center justify-center rounded-full bg-black/60 transition-opacity',
                  isUploadingAvatar ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
                )}
              >
                {isUploadingAvatar ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Camera size={18} className="text-white" />
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>

            {/* Profile Info & Edit Name */}
            <div className="min-w-0 flex-1">
              {isEditingName ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    className="flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    autoFocus
                    placeholder="Nhập tên của bạn..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveName()
                      if (e.key === 'Escape') {
                        setIsEditingName(false)
                        setEditName(userInfo?.name || '')
                      }
                    }}
                  />
                  <Button size="sm" onClick={handleSaveName} disabled={isSaving} className="h-8 text-xs font-medium cursor-pointer">
                    {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Lưu'}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setIsEditingName(false)
                      setEditName(userInfo?.name || '')
                    }}
                    className="h-8 text-xs cursor-pointer"
                  >
                    Hủy
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground truncate">
                    {userInfo?.name || tCommon('unknownUser') || 'Người dùng'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditName(userInfo?.name || '')
                      setIsEditingName(true)
                    }}
                    className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
                    title="Chỉnh sửa tên"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                </div>
              )}
              <p className="mt-0.5 truncate text-xs text-muted-foreground font-mono">
                {userInfo?.mail || (userInfo?.phone ? userInfo.phone.replace(/^(.{3}).*(.{4})$/, '$1****$2') : 'Chưa liên kết email')}
              </p>
              <div className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium border border-emerald-500/20">
                  Hoạt động
                </span>
                <span>Nhấn vào ảnh để đổi avatar</span>
              </div>
            </div>
          </div>

          {/* Avatar Crop Modal */}
          <AvatarCropModal
            open={cropModalOpen}
            onClose={handleCropModalClose}
            imageFile={selectedFile}
            onCropComplete={handleCropComplete}
            isUploading={isUploadingAvatar}
          />
        </div>
      )}

      {/* ── Section 2: Giao Diện Hệ Thống ── */}
      <div className="space-y-3 pb-6 border-b border-border/60">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground uppercase tracking-wider">
          <Palette className="w-3.5 h-3.5 text-primary" />
          <span>Giao diện hệ thống</span>
        </div>
        <p className="text-xs text-muted-foreground">Tùy chỉnh chế độ hiển thị sáng, tối hoặc tự động theo hệ điều hành.</p>

        <div className="flex flex-wrap gap-3 md:gap-4 pt-1">
          {themeOptions.map((option) => {
            const isActive = theme === option.value
            return (
              <button
                key={option.value}
                onClick={() => setTheme(option.value)}
                className="flex flex-col items-center gap-2 group cursor-pointer"
              >
                <div
                  className={cn(
                    'relative w-20 h-13 md:w-24 md:h-16 rounded-xl overflow-hidden border-2 transition-all shadow-xs',
                    isActive
                      ? 'border-primary ring-2 ring-primary/20'
                      : 'border-border hover:border-muted-foreground/50',
                  )}
                >
                  <Image
                    src={option.image}
                    alt={t(option.labelKey) || option.value}
                    fill
                    className="object-cover"
                  />
                  {isActive && (
                    <div className="absolute top-1 right-1 p-0.5 rounded-full bg-primary text-primary-foreground shadow-xs">
                      <Check className="w-3 h-3" />
                    </div>
                  )}
                </div>
                <span
                  className={cn(
                    'text-xs transition-colors',
                    isActive ? 'text-primary font-semibold' : 'text-muted-foreground group-hover:text-foreground',
                  )}
                >
                  {t(option.labelKey) || (option.value === 'light' ? 'Sáng' : option.value === 'dark' ? 'Tối' : 'Theo hệ thống')}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Section 3: Ngôn Ngữ Hệ Thống ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground uppercase tracking-wider mb-1">
            <Globe className="w-3.5 h-3.5 text-primary" />
            <span>Ngôn ngữ hiển thị</span>
          </div>
          <p className="text-xs text-muted-foreground">Chọn ngôn ngữ bạn muốn sử dụng trên toàn bộ nền tảng 36Flow.</p>
        </div>
        <Select value={lng} onValueChange={handleLanguageChange} disabled={isChangingLanguage}>
          <SelectTrigger className="h-9 w-full sm:w-[160px] text-xs font-medium cursor-pointer">
            {isChangingLanguage ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                <span className="text-muted-foreground text-xs">Đang đổi...</span>
              </div>
            ) : (
              <SelectValue />
            )}
          </SelectTrigger>
          <SelectContent>
            {languageOptions.map(option => (
              <SelectItem key={option.value} value={option.value} className="text-xs cursor-pointer">
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}

