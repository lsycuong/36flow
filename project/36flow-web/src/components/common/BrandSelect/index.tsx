/**
 * BrandSelect - 品牌选择下拉组件
 * Refactored with GetLayers glassmorphic styling: rounded-2xl, border-white/10, brand badge & create brand popup.
 */

'use client'

import { Building2, Check, ChevronDown, Plus, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useTransClient } from '@/app/i18n/client'
import { CreateBrandModal } from '@/components/brand/CreateBrandModal'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { loadBrandsIntoStore, useBrandStore } from '@/store/brand'
import { cn } from '@/utils/className'

export function BrandSelect() {
  const { t } = useTransClient('brand')
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const [createModalOpen, setCreateModalOpen] = useState(false)

  const { brands, selectedBrandId, setSelectedBrandId } = useBrandStore(
    useShallow(state => ({
      brands: state.brands,
      selectedBrandId: state.selectedBrandId,
      setSelectedBrandId: state.setSelectedBrandId,
    })),
  )

  useEffect(() => {
    let mounted = true
    void loadBrandsIntoStore().finally(() => {
      if (mounted) {
        setReady(true)
      }
    })
    return () => {
      mounted = false
    }
  }, [])

  if (!ready) {
    return null
  }

  const selectedBrand = brands.find(b => b.id === selectedBrandId)

  return (
    <>
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-xs font-medium text-muted-foreground">{t('select.label')}:</span>

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs text-foreground backdrop-blur-md transition-all hover:border-white/20 hover:bg-white/[0.08] cursor-pointer outline-none focus:outline-none"
            >
              <Sparkles className="w-3.5 h-3.5 text-primary shrink-0 animate-pulse" />
              <span className="font-semibold truncate max-w-[160px]">
                {selectedBrand ? selectedBrand.name : t('select.placeholder')}
              </span>
              {selectedBrand?.isDefault && (
                <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-bold">
                  {t('card.default')}
                </span>
              )}
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0 ml-1" />
            </button>
          </PopoverTrigger>

          <PopoverContent
            side="bottom"
            align="start"
            className="w-60 rounded-2xl border border-border bg-popover text-popover-foreground p-2 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-[#0c0b0e]/95 space-y-1 z-[999]"
            sideOffset={6}
          >
            <div className="px-2 py-1 flex items-center justify-between">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                {t('select.label')}
              </span>
            </div>

            <div className="max-h-48 overflow-y-auto space-y-0.5 scrollbar-thin scrollbar-thumb-white/10 pr-0.5">
              {/* Option to clear selection */}
              <button
                type="button"
                onClick={() => {
                  setSelectedBrandId('')
                  setOpen(false)
                }}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors cursor-pointer text-left',
                  !selectedBrandId
                    ? 'bg-accent font-semibold text-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                <span className="truncate">{t('select.placeholder')}</span>
                {!selectedBrandId && <Check size={13} className="shrink-0 text-primary" />}
              </button>

              {brands.map((b) => {
                const isActive = b.id === selectedBrandId
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setSelectedBrandId(b.id)
                      setOpen(false)
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors cursor-pointer text-left',
                      isActive
                        ? 'bg-accent font-semibold text-foreground'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                    )}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Building2 size={13} className="shrink-0 text-muted-foreground" />
                      <span className="truncate">{b.name}</span>
                      {b.isDefault && (
                        <span className="text-[9px] bg-primary/10 text-primary px-1 py-0.2 rounded-full font-bold">
                          {t('card.default')}
                        </span>
                      )}
                    </div>
                    {isActive && <Check size={13} className="shrink-0 text-primary" />}
                  </button>
                )
              })}
            </div>

            {/* Nút Tạo mới thương hiệu */}
            <div className="pt-1 border-t border-border/50">
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  setCreateModalOpen(true)
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-primary transition-colors cursor-pointer hover:bg-primary/10 text-left outline-none focus:outline-none"
              >
                <Plus size={14} className="shrink-0" />
                <span>{t('actions.create')}</span>
              </button>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <CreateBrandModal
        open={createModalOpen}
        defaultIsDefault={brands.length === 0}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={(createdBrand) => {
          if (createdBrand?.id) {
            setSelectedBrandId(createdBrand.id)
          }
        }}
      />
    </>
  )
}