/**
 * BusinessSwitcher - Bộ chuyển đổi Business (Workspace) cho Sidebar
 */

'use client'

import { useEffect, useState } from 'react'
import { Building2, Check, ChevronDown, Plus, Sparkles, X } from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import type { BusinessVo } from '@/api/business/business.types'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { loadBrandsIntoStore } from '@/store/brand'
import { useBusinessStore } from '@/store/business'
import { useUserStore } from '@/store/user'
import { cn } from '@/utils/className'
import { toast } from '@/utils/ui/toast'

export function BusinessSwitcher() {
  const token = useUserStore(state => state.token)
  const hasHydrated = useUserStore(state => state._hasHydrated)

  const { businesses, activeBusinessId, selectBusiness, initBusinesses, createBusiness } = useBusinessStore(
    useShallow(state => ({
      businesses: state.businesses as BusinessVo[],
      activeBusinessId: state.activeBusinessId as string | null,
      selectBusiness: state.selectBusiness as (id: string) => void,
      initBusinesses: state.initBusinesses as () => Promise<BusinessVo[]>,
      createBusiness: state.createBusiness as (name: string) => Promise<BusinessVo | null>,
    })),
  )

  const [open, setOpen] = useState(false)
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [newBusinessName, setNewBusinessName] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (token && hasHydrated) {
      void initBusinesses()
    }
  }, [hasHydrated, initBusinesses, token])

  if (!token || !hasHydrated) {
    return null
  }

  const activeBusiness = businesses.find(b => b.id === activeBusinessId) || businesses[0]

  const handleSelect = (id: string) => {
    selectBusiness(id)
    setOpen(false)
    // Reload brand list & other scoped data
    void loadBrandsIntoStore()
  }

  const handleCreate = async () => {
    if (!newBusinessName.trim()) {
      toast.error('Vui lòng nhập tên Business')
      return
    }
    setCreating(true)
    try {
      const res = await createBusiness(newBusinessName.trim())
      if (res) {
        toast.success('Đã tạo Business mới thành công')
        setNewBusinessName('')
        setCreateModalOpen(false)
        setOpen(false)
        void loadBrandsIntoStore()
      }
      else {
        toast.error('Tạo Business thất bại, vui lòng thử lại')
      }
    }
    catch (err: any) {
      toast.error(err?.message || 'Tạo Business thất bại')
    }
    finally {
      setCreating(false)
    }
  }

  return (
    <>
      <div className="w-full px-1 py-1">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              data-testid="sidebar-business-switcher"
              className={cn(
                'group relative flex w-full items-center justify-between gap-1.5 rounded-[15px] px-2 py-2 text-left transition-all duration-200 cursor-pointer select-none',
                'border border-zinc-200/80 bg-zinc-100/70 hover:bg-zinc-200/60 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 text-foreground',
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-xs">
                  {activeBusiness?.name?.charAt(0)?.toUpperCase() || <Building2 size={14} />}
                </div>
                <span className="truncate text-xs font-semibold text-foreground max-w-[55px]">
                  {activeBusiness?.name || 'Workspace'}
                </span>
              </div>
              <ChevronDown size={14} className="shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
            </button>
          </PopoverTrigger>

          <PopoverContent
            side="right"
            align="start"
            className="w-56 border-border bg-popover text-popover-foreground shadow-2xl rounded-2xl p-1.5 dark:border-white/10 dark:bg-[#0c0b0e]/95 backdrop-blur-xl"
            sideOffset={8}
          >
            <div className="px-2 py-1.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Danh sách Business
            </div>

            <div className="max-h-48 overflow-y-auto space-y-0.5 scrollbar-none">
              {businesses.map((b: BusinessVo) => {
                const isActive = b.id === (activeBusiness?.id || activeBusinessId)
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleSelect(b.id)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors cursor-pointer text-left',
                      isActive
                        ? 'bg-primary/10 text-primary font-semibold'
                        : 'text-foreground hover:bg-accent',
                    )}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Building2 size={14} className="shrink-0 text-muted-foreground" />
                      <span className="truncate">{b.name}</span>
                    </div>
                    {isActive && <Check size={14} className="shrink-0 text-primary" />}
                  </button>
                )
              })}
            </div>

            <div className="my-1 h-px bg-border/60" />

            <button
              type="button"
              onClick={() => {
                setOpen(false)
                setCreateModalOpen(true)
              }}
              className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-primary hover:bg-primary/10 transition-colors cursor-pointer"
            >
              <Plus size={14} />
              <span>Tạo Business mới</span>
            </button>
          </PopoverContent>
        </Popover>
      </div>

      {/* Modal Tạo Business mới */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">Tạo Business mới</h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-muted-foreground">Tên Business / Workspace</label>
              <input
                type="text"
                value={newBusinessName}
                onChange={e => setNewBusinessName(e.target.value)}
                placeholder="VD: Cửa hàng mỹ phẩm A, Agency Marketing..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void handleCreate()
                  }
                }}
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setCreateModalOpen(false)} className="cursor-pointer">
                Hủy
              </Button>
              <Button size="sm" onClick={handleCreate} disabled={creating} className="cursor-pointer">
                {creating ? 'Đang tạo...' : 'Tạo mới'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
