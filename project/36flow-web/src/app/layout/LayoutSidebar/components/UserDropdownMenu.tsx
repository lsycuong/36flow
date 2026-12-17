/**
 * UserDropdownMenu - Menu tài khoản User & Quản lý Business Workspace
 * Top-positioned popover with Credit Balance Info & Direct Navigation to /pricing.
 */

'use client'

import type { UserDropdownMenuProps } from '../types'
import type { SettingsTab } from '@/store/settingsModal'
import type { BusinessVo } from '@/api/business/business.types'
import {
  BookOpen,
  Building2,
  Check,
  ChevronRight,
  Coins,
  Database,
  ExternalLink,
  FileText,
  Headphones,
  LogOut,
  Palette,
  Plus,
  Rocket,
  ScrollText,
  Settings,
  Shield,
  Sparkles,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ZaloIcon, TelegramIcon } from '@/components/common/SocialIcons'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useShallow } from 'zustand/react/shallow'
import { useTransClient } from '@/app/i18n/client'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { loadBrandsIntoStore } from '@/store/brand'
import { useBrandStore } from '@/store/brandStore'
import { useBusinessStore } from '@/store/business'
import { useUserStore } from '@/store/user'
import { navigateToLogin } from '@/utils/auth'
import { cn } from '@/utils/className'
import { getOssUrl } from '@/utils/oss'
import { toast } from '@/utils/ui/toast'

/** 菜单项组件 */
function MenuItem({
  icon: Icon,
  label,
  rightContent,
  onClick,
  href,
  external,
  className,
}: {
  icon: React.ElementType
  label: string
  rightContent?: React.ReactNode
  onClick?: () => void
  href?: string
  external?: boolean
  className?: string
}) {
  const content = (
    <>
      <Icon size={17} className="shrink-0" />
      <span className="flex-1 text-left font-medium">{label}</span>
      {rightContent}
    </>
  )

  const baseClassName = cn(
    'flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground transition-colors hover:bg-accent outline-none focus:outline-none focus:ring-0',
    className,
  )

  if (href) {
    if (external) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick} className={baseClassName}>
          {content}
        </a>
      )
    }
    return (
      <Link href={href} onClick={onClick} className={baseClassName}>
        {content}
      </Link>
    )
  }

  return (
    <button onClick={onClick} className={cn(baseClassName, 'border-none bg-transparent')}>
      {content}
    </button>
  )
}

/** 已登录用户的下拉菜单内容 (User Profile + Database Credit Info + Business Workspace Sub-flyout) */
function LoggedInMenuContent({
  onOpenSettings,
  onClose,
  onOpenCreateBusiness,
}: {
  onOpenSettings: (defaultTab?: SettingsTab) => void
  onClose: () => void
  onOpenCreateBusiness: () => void
}) {
  const { t } = useTransClient(['common'])
  const router = useRouter()
  const userInfo = useUserStore(state => state.userInfo)
  const creditsBalance = useUserStore(state => state.creditsBalance)
  const fetchCreditsBalance = useUserStore(state => state.fetchCreditsBalance)

  useEffect(() => {
    fetchCreditsBalance?.()
  }, [fetchCreditsBalance])

  const displayCredits = (creditsBalance || (userInfo as any)?.credits || 0)
  const remainingFreePosts = useUserStore(state => state.remainingFreePosts ?? (state.userInfo as any)?.remainingFreePosts ?? 300)
  const monthlyQuota = useUserStore(state => state.monthlyQuota ?? (state.userInfo as any)?.monthlyQuota ?? 300)

  const { businesses, activeBusinessId, selectBusiness } = useBusinessStore(
    useShallow(state => ({
      businesses: state.businesses as BusinessVo[],
      activeBusinessId: state.activeBusinessId as string | null,
      selectBusiness: state.selectBusiness as (id: string) => void,
    })),
  )

  const handleSelectBusiness = (id: string) => {
    selectBusiness(id)
    void loadBrandsIntoStore()
    onClose()
  }

  const handleOpenSettings = () => {
    onOpenSettings()
    onClose()
  }

  const handleLogout = () => {
    useUserStore.setState({
      token: undefined,
      userInfo: {},
    })
    onClose()
    router.replace('/')
  }

  const currentBusiness = businesses.find(b => b.id === activeBusinessId)
  const activeBusiness = currentBusiness || businesses[0]

  return (
    <>
      <div
        className="w-72 rounded-2xl border border-border/80 bg-popover/95 p-1.5 shadow-2xl backdrop-blur-xl animate-in fade-in-0 zoom-in-95"
        data-testid="user-dropdown-menu"
      >
        {/* 1. Header: User Profile Info */}
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl">
          <Avatar className="h-10 w-10 shrink-0 ring-1 ring-border/80">
            <AvatarImage
              src={userInfo?.avatar ? getOssUrl(userInfo.avatar) : undefined}
              alt={userInfo?.name || 'User'}
            />
            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
              {(userInfo?.name || 'U').slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0 flex-1">
            <span
              className="truncate text-sm font-semibold text-foreground leading-tight"
              data-testid="sidebar-user-name"
            >
              {userInfo?.name || t('common:unknownUser')}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {t('common:business.personalAccount')}
            </span>
          </div>
        </div>

        {/* Database Credit Balance Info & Nạp Xu Button */}
        <div className="mx-1 my-1 px-3 py-2 rounded-xl bg-muted/40 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Database size={14} className="text-amber-500 dark:text-amber-400 shrink-0" />
            <span className="text-xs font-semibold text-foreground truncate">
              {displayCredits.toLocaleString('vi-VN')} <span className="text-muted-foreground font-normal text-[11px]">Credits</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose()
              router.push('/pricing')
            }}
            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-zinc-900 text-zinc-100 hover:bg-zinc-800 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer shrink-0"
          >
            {t('common:recharge')}
          </button>
        </div>

        {/* Lượt đăng bài tháng này */}
        <div className="mx-1 mb-1 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Rocket size={13} className="text-emerald-500 shrink-0" />
            <span className="text-foreground truncate font-medium text-xs">
              {t('common:monthlyPostsQuota')} <strong className="text-emerald-600 dark:text-emerald-400 font-bold">{remainingFreePosts}</strong> / {monthlyQuota} <span className="text-[11px] font-normal text-muted-foreground">{t('common:freePostsSuffix')}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose()
              router.push('/pricing')
            }}
            className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline font-medium shrink-0 cursor-pointer"
          >
            {t('common:increaseLimit')}
          </button>
        </div>

        <div className="my-1 h-px bg-border/60" />

        {/* 2. Business Workspace Trigger with Sub-flyout */}
        <div className="group/business relative">
          <button
            type="button"
            className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground transition-colors hover:bg-accent outline-none focus:outline-none focus:ring-0 ring-0 border-none"
          >
            <Building2 size={17} className="shrink-0 text-primary" />
            <div className="flex min-w-0 flex-1 items-center justify-start">
              <span className="truncate text-left text-sm font-medium text-foreground">
                {activeBusiness?.name || 'Workspace'}
              </span>
            </div>
            <ChevronRight size={15} className="text-muted-foreground shrink-0" />
          </button>

          {/* Sub-flyout Menu: Listing Businesses */}
          <div className="invisible absolute left-full top-0 z-50 pl-1.5 opacity-0 transition-all group-hover/business:visible group-hover/business:opacity-100">
            <div className="w-56 rounded-2xl border border-border bg-popover text-popover-foreground p-2 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-[#0c0b0e]/95 space-y-1">
              <div className="px-2.5 py-1">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  {t('common:business.workspaces')}
                </span>
              </div>

              {/* Scrollable Business List */}
              <div className="max-h-52 overflow-y-auto space-y-1 scrollbar-thin scrollbar-thumb-white/10 pr-0.5">
                {businesses.map((b: BusinessVo) => {
                  const isActive = b.id === (activeBusiness?.id || activeBusinessId)
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleSelectBusiness(b.id)}
                      className={cn(
                        'flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs transition-colors cursor-pointer text-left outline-none focus:outline-none',
                        isActive
                          ? 'bg-accent font-semibold text-foreground'
                          : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                      )}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <Building2 size={14} className="shrink-0 text-muted-foreground" />
                        <span className="truncate">{b.name}</span>
                      </div>
                      {isActive && <Check size={14} className="shrink-0 text-primary" />}
                    </button>
                  )
                })}
              </div>

              {/* Nút Tạo mới nằm ở menu con thứ 3 (Sub-flyout) */}
              <div className="pt-1 border-t border-border/50">
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onOpenCreateBusiness()
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-primary transition-colors cursor-pointer hover:bg-primary/10 text-left outline-none focus:outline-none"
                >
                  <Plus size={15} className="shrink-0" />
                  <span>{t('common:business.createNew')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="my-1 h-px bg-border/60" />

        {/* 3. Documents & Settings */}
        <div className="group/docs relative">
          <div className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground transition-colors hover:bg-accent">
            <BookOpen size={17} className="shrink-0" />
            <span className="flex-1 text-left font-medium">{t('common:documents')}</span>
            <ChevronRight size={15} className="text-muted-foreground" />
          </div>
          <div className="invisible absolute left-full top-0 z-50 pl-1.5 opacity-0 transition-all group-hover/docs:visible group-hover/docs:opacity-100">
            <div className="w-52 rounded-2xl border border-border bg-popover text-popover-foreground p-2 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-[#0c0b0e]/95 space-y-1">
              <MenuItem
                icon={Shield}
                label={t('common:privacyPolicy')}
                href="/websit/privacy-policy"
              />
              <MenuItem
                icon={ScrollText}
                label={t('common:termsOfService')}
                href="/websit/terms-of-service"
              />
            </div>
          </div>
        </div>

        {/* 3.5 Support / Hỗ trợ với Sub-flyout sang phải */}
        <div className="group/support relative">
          <div
            onClick={() => {
              onClose()
              onOpenSettings('support')
            }}
            className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground transition-colors hover:bg-accent"
          >
            <Headphones size={17} className="shrink-0 text-cyan-500" />
            <span className="flex-1 text-left font-medium">Hỗ trợ</span>
            <ChevronRight size={15} className="text-muted-foreground" />
          </div>
          <div className="invisible absolute left-full top-0 z-50 pl-1.5 opacity-0 transition-all group-hover/support:visible group-hover/support:opacity-100">
            <div className="w-60 rounded-2xl border border-border bg-popover text-popover-foreground p-2 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-[#0c0b0e]/95 space-y-1">
              <a
                href="https://zalo.me/0865811722"
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-foreground hover:bg-accent transition-colors"
              >
                <ZaloIcon className="w-5 h-5 shrink-0 rounded" />
                <span className="flex-1">Zalo hỗ trợ</span>
                <ExternalLink size={12} className="text-muted-foreground shrink-0" />
              </a>
              <a
                href="https://t.me/cuong99871"
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-foreground hover:bg-accent transition-colors"
              >
                <TelegramIcon className="w-5 h-5 shrink-0 rounded-full" />
                <span className="flex-1">Telegram hỗ trợ</span>
                <ExternalLink size={12} className="text-muted-foreground shrink-0" />
              </a>
            </div>
          </div>
        </div>

        <div data-testid="sidebar-brand-entry">
          <MenuItem
            icon={Palette}
            label={t('common:brand') || 'Brand'}
            onClick={() => {
              onClose()
              useBrandStore.getState().openModal()
            }}
          />
        </div>

        <div data-testid="sidebar-settings-entry">
          <MenuItem icon={Settings} label={t('common:settings')} onClick={handleOpenSettings} />
        </div>

        <div className="my-1 h-px bg-border/60" />

        <div data-testid="sidebar-logout-entry">
          <MenuItem
            icon={LogOut}
            label={t('common:logout')}
            onClick={handleLogout}
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
          />
        </div>
      </div>
    </>
  )
}

export function UserDropdownMenu({ onOpenSettings }: UserDropdownMenuProps) {
  const token = useUserStore(state => state.token)
  const userInfo = useUserStore(state => state.userInfo)
  const hasHydrated = useUserStore(state => state._hasHydrated)
  const { t } = useTransClient('common')
  const [open, setOpen] = useState(false)
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [newBusinessName, setNewBusinessName] = useState('')
  const [creating, setCreating] = useState(false)

  const { businesses, activeBusinessId, initBusinesses, createBusiness } = useBusinessStore(
    useShallow(state => ({
      businesses: state.businesses as BusinessVo[],
      activeBusinessId: state.activeBusinessId as string | null,
      initBusinesses: state.initBusinesses as () => Promise<BusinessVo[]>,
      createBusiness: state.createBusiness as (name: string) => Promise<BusinessVo | null>,
    })),
  )

  useEffect(() => {
    if (token && hasHydrated) {
      void initBusinesses()
    }
  }, [hasHydrated, initBusinesses, token])

  if (!hasHydrated) {
    return <Skeleton className="mt-2 h-9 w-full rounded-md" />
  }

  if (!token) {
    const handleLogin = () => navigateToLogin()

    return (
      <div className="relative w-full p-[1px]">
        <Button onClick={handleLogin} className="w-full rounded-[17px]" data-testid="sidebar-login-btn">
          {t('login')}
        </Button>
      </div>
    )
  }

  const activeBusiness = businesses.find(b => b.id === activeBusinessId) || businesses[0]

  const handleCreateBusiness = async () => {
    if (!newBusinessName.trim()) {
      toast.error(t('business.nameRequired'))
      return
    }
    setCreating(true)
    try {
      const res = await createBusiness(newBusinessName.trim())
      if (res) {
        toast.success(t('business.createSuccess'))
        setNewBusinessName('')
        setCreateModalOpen(false)
        void loadBrandsIntoStore()
      }
      else {
        toast.error(t('business.createFailed'))
      }
    }
    catch (err: any) {
      toast.error(err?.message || t('business.createFailed'))
    }
    finally {
      setCreating(false)
    }
  }

  const modalElement = createModalOpen ? (
    <div
      className="fixed inset-0 z-[999999] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(20px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) setCreateModalOpen(false) }}
    >
      <div
        className="w-full max-w-sm rounded-[24px] border border-white/[0.08] shadow-2xl overflow-hidden"
        style={{ background: 'linear-gradient(145deg, #0d0d10 0%, #080809 100%)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'linear-gradient(135deg, rgba(251,191,36,0.2), rgba(245,158,11,0.1))', border: '1px solid rgba(251,191,36,0.25)' }}
            >
              <Building2 className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white tracking-tight">{t('business.modalTitle')}</h3>
              <p className="text-[11px] text-zinc-500 mt-0.5">{t('business.modalSubtitle') || 'Create a new workspace'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCreateModalOpen(false)}
            className="p-2 rounded-xl border border-white/[0.07] bg-white/[0.03] text-zinc-500 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 pb-4 space-y-3">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300 mb-1.5">
              <Building2 className="w-3.5 h-3.5 text-zinc-500" />
              {t('business.nameLabel')}
              <span className="text-rose-400 ml-0.5">*</span>
            </label>
            <input
              type="text"
              value={newBusinessName}
              onChange={e => setNewBusinessName(e.target.value)}
              placeholder={t('business.namePlaceholder')}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void handleCreateBusiness()
                }
              }}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-white/[0.08] bg-white/[0.04] text-white placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-amber-400/40 focus:border-amber-400/30 transition-all"
            />
          </div>
          <p className="text-[11px] text-zinc-600 leading-relaxed">
            {t('business.modalHint') || 'Workspace helps you separate brands, campaigns, and teams.'}
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-4 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={() => setCreateModalOpen(false)}
            className="px-4 py-2 text-xs font-medium text-zinc-400 hover:text-white rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] transition-all cursor-pointer"
          >
            {t('cancel')}
          </button>
          <button
            type="button"
            onClick={handleCreateBusiness}
            disabled={creating || !newBusinessName.trim()}
            className="flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-white hover:opacity-90 active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer shadow-md"
          >
            {creating
              ? <Sparkles className="w-3.5 h-3.5 animate-spin" />
              : <Plus className="w-3.5 h-3.5" />}
            {creating ? t('actions.processing') : t('business.createNew')}
          </button>
        </div>
      </div>
    </div>
  ) : null

  return (
    <>
      <div className="relative w-full p-[1px]">
        <div
          className="w-full"
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
        >
          <Popover open={open} onOpenChange={setOpen}>
            <TooltipProvider>
              <Tooltip>
                <PopoverTrigger asChild>
                  <TooltipTrigger asChild>
                    <button
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        onOpenSettings('profile')
                      }}
                      data-testid="sidebar-user-trigger"
                      className={cn(
                        'group relative overflow-hidden flex w-full flex-col items-center justify-center gap-1 2xl:gap-1.5 rounded-2xl 2xl:rounded-[20px] border px-1 py-1.5 2xl:py-2 text-center transition-all duration-300 select-none cursor-pointer backdrop-blur-[5px]',
                        'before:content-[\'\'] before:absolute before:top-0 before:left-0 before:right-0 before:h-[1px] before:bg-gradient-to-r before:from-transparent before:via-white/30 before:to-transparent before:transition-opacity before:duration-300',
                        'after:content-[\'\'] after:absolute after:top-0 after:left-0 after:w-[1px] after:h-full after:bg-gradient-to-b after:from-white/30 after:via-transparent after:to-white/10 after:transition-opacity after:duration-300',
                        'border-transparent bg-transparent text-zinc-600 dark:text-zinc-400 shadow-none before:opacity-0 after:opacity-0 hover:border-zinc-300/60 hover:bg-zinc-900/5 hover:text-zinc-950 dark:hover:border-white/15 dark:hover:bg-white/5 dark:hover:text-white hover:shadow-sm hover:before:opacity-100 hover:after:opacity-100',
                      )}
                    >
                      {/* Avatar User */}
                      <span aria-hidden="true" className="flex h-6 w-6 2xl:h-7 2xl:w-7 items-center justify-center">
                        <Avatar className="h-6 w-6 2xl:h-7 2xl:w-7 shrink-0 border border-zinc-200 dark:border-white/10">
                          <AvatarImage
                            src={getOssUrl(userInfo?.avatar) || ''}
                            alt={userInfo?.name || t('unknownUser')}
                          />
                          <AvatarFallback className="bg-muted-foreground font-semibold text-background text-xs">
                            {userInfo?.name?.charAt(0)?.toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                      </span>

                      {/* Tên User */}
                      <span className="w-full overflow-hidden text-ellipsis whitespace-nowrap text-center text-[10px] 2xl:text-[11px] font-medium leading-tight text-zinc-700 group-hover:text-zinc-950 dark:text-zinc-300 dark:group-hover:text-white transition-colors duration-200">
                        {userInfo?.name || t('unknownUser')}
                      </span>
                    </button>
                  </TooltipTrigger>
                </PopoverTrigger>

                {/* Popover Menu positioned TOP and shifted RIGHT (align="start" alignOffset={24}) */}
                <PopoverContent
                  side="top"
                  align="start"
                  alignOffset={16}
                  sideOffset={0}
                  className="w-auto p-0 border-none bg-transparent shadow-none backdrop-blur-none z-[999] outline-none focus:outline-none"
                  data-testid="sidebar-user-menu"
                  onMouseEnter={() => setOpen(true)}
                  onMouseLeave={() => setOpen(false)}
                >
                  <LoggedInMenuContent
                    onOpenSettings={onOpenSettings}
                    onClose={() => setOpen(false)}
                    onOpenCreateBusiness={() => setCreateModalOpen(true)}
                  />
                </PopoverContent>
              </Tooltip>
            </TooltipProvider>
          </Popover>
        </div>
      </div>

      {/* Render Modal into document.body via Portal */}
      {typeof window !== 'undefined' && modalElement && createPortal(modalElement, document.body)}
    </>
  )
}

export default UserDropdownMenu
