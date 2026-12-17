'use client'

import type { BusinessVo } from '@/api/business/business.types'
import { Building2, Check, Plus, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useTransClient } from '@/app/i18n/client'
import { loadBrandsIntoStore } from '@/store/brand'
import { useBusinessStore } from '@/store/business'
import { cn } from '@/utils/className'
import { toast } from '@/utils/ui/toast'

export function BusinessTab() {
  const { t } = useTransClient('common')
  const [newBusinessName, setNewBusinessName] = useState('')
  const [creating, setCreating] = useState(false)

  const { businesses, activeBusinessId, selectBusiness, createBusiness } = useBusinessStore(
    useShallow(state => ({
      businesses: state.businesses as BusinessVo[],
      activeBusinessId: state.activeBusinessId as string | null,
      selectBusiness: state.selectBusiness as (id: string) => void,
      createBusiness: state.createBusiness as (name: string) => Promise<BusinessVo | null>,
    })),
  )

  const activeBusiness = businesses.find(b => b.id === activeBusinessId) || businesses[0]

  const handleSelectBusiness = (id: string) => {
    selectBusiness(id)
    void loadBrandsIntoStore()
    toast.success(t('business.switchSuccess') || 'Đã chuyển đổi workspace thành công')
  }

  const handleCreateBusiness = async () => {
    if (!newBusinessName.trim()) {
      toast.error(t('business.nameRequired') || 'Vui lòng nhập tên workspace')
      return
    }
    setCreating(true)
    try {
      const res = await createBusiness(newBusinessName.trim())
      if (res) {
        toast.success(t('business.createSuccess') || 'Tạo workspace mới thành công')
        setNewBusinessName('')
        void loadBrandsIntoStore()
      } else {
        toast.error(t('business.createFailed') || 'Tạo workspace thất bại')
      }
    } catch (err: any) {
      toast.error(err?.message || t('business.createFailed') || 'Tạo workspace thất bại')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="space-y-6 text-foreground pb-4">
      {/* Top Banner / Active Workspace Overview */}
      <div className="p-5 rounded-2xl border border-primary/20 bg-primary/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary shrink-0">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">
              {t('business.workspaces') || 'Business Workspaces'}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Phân tách thương hiệu, chiến dịch và dữ liệu tài khoản theo từng Workspace.
            </p>
          </div>
        </div>

        {activeBusiness && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-background border border-border shadow-xs text-xs">
            <span className="text-muted-foreground">Đang hoạt động:</span>
            <span className="font-bold text-primary">{activeBusiness.name}</span>
          </div>
        )}
      </div>

      {/* Workspace List Section */}
      <div className="p-5 rounded-2xl border border-border/60 bg-muted/15 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" />
            <span>Danh sách Workspace của bạn ({businesses.length})</span>
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {businesses.map((b: BusinessVo) => {
            const isActive = b.id === (activeBusiness?.id || activeBusinessId)
            return (
              <div
                key={b.id}
                onClick={() => !isActive && handleSelectBusiness(b.id)}
                className={cn(
                  'p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3',
                  isActive
                    ? 'border-primary bg-primary/10 font-semibold shadow-xs'
                    : 'border-border/60 bg-background/50 hover:bg-accent/50 hover:border-border text-muted-foreground hover:text-foreground',
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      'p-2 rounded-lg shrink-0',
                      isActive ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="truncate text-sm font-medium text-foreground">{b.name}</span>
                    <span className="text-[10px] text-muted-foreground truncate">ID: {b.id}</span>
                  </div>
                </div>

                {isActive ? (
                  <span className="flex items-center gap-1 text-xs font-bold text-primary shrink-0">
                    <Check className="w-4 h-4" />
                    <span>Đang dùng</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleSelectBusiness(b.id)
                    }}
                    className="text-xs px-2.5 py-1 rounded-lg border border-border hover:bg-accent hover:text-foreground transition-all cursor-pointer shrink-0"
                  >
                    Chuyển đến
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Create New Business Workspace Section */}
      <div className="p-5 rounded-2xl border border-border/60 bg-muted/15 space-y-4">
        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Plus className="w-4 h-4 text-primary" />
          <span>{t('business.createNew') || 'Tạo Workspace Doanh Nghiệp mới'}</span>
        </h4>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="text"
            value={newBusinessName}
            onChange={e => setNewBusinessName(e.target.value)}
            placeholder={t('business.namePlaceholder') || 'Nhập tên Workspace mới...'}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void handleCreateBusiness()
              }
            }}
            className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          />

          <button
            type="button"
            onClick={handleCreateBusiness}
            disabled={creating || !newBusinessName.trim()}
            className="flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0 shadow-xs"
          >
            {creating ? (
              <Sparkles className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>{creating ? 'Đang tạo...' : (t('business.createNew') || 'Tạo Workspace')}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default BusinessTab
