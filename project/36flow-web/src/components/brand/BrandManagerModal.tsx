/**
 * BrandManagerModal - Quản lý Thương Hiệu Toàn Cục
 * Phong cách Zinc Cinematic tối giản, chuyên nghiệp, hiện đại, sắc nét.
 */

'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Building2, Globe, Palette, Pencil, Plus, RefreshCw, ShieldCheck, Sparkles, Star, Trash2, X } from 'lucide-react'
import type { BrandVo } from '@/api/brand/brand.types'
import { apiDeleteBrand, apiGetBrands, apiUpdateBrand } from '@/api/brand/brand.api'
import { useTransClient } from '@/app/i18n/client'
import { CreateBrandModal } from '@/components/brand/CreateBrandModal'
import { Button } from '@/components/ui/button'
import { useBrandStore } from '@/store/brandStore'
import { cn } from '@/utils/className'
import { toast } from '@/utils/ui/toast'

interface BrandEditModalState {
  open: boolean
  editing?: BrandVo | null
}

export function BrandManagerModal() {
  const { t } = useTransClient(['brand'])
  const { isModalOpen, closeModal } = useBrandStore()
  const [brands, setBrands] = useState<BrandVo[]>([])
  const [loading, setLoading] = useState(false)
  const [editModal, setEditModal] = useState<BrandEditModalState>({ open: false, editing: null })

  const fetchBrands = () => {
    setLoading(true)
    apiGetBrands()
      .then((res: any) => {
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
        setBrands(list as BrandVo[])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (isModalOpen) {
      fetchBrands()
    }
  }, [isModalOpen])

  if (!isModalOpen) return null

  const openCreate = () => {
    setEditModal({ open: true, editing: null })
  }

  const openEdit = (brand: BrandVo) => {
    setEditModal({ open: true, editing: brand })
  }

  const handleSetDefault = async (brand: BrandVo) => {
    try {
      await apiUpdateBrand(brand.id, { isDefault: true })
      toast.success(t('toast.setDefault') || 'Đã đặt làm thương hiệu mặc định')
      fetchBrands()
    }
    catch (err: any) {
      toast.error(err?.message || t('toast.error'))
    }
  }

  const handleDelete = async (brand: BrandVo) => {
    if (confirm(`${t('actions.delete') || 'Xóa'} thương hiệu "${brand.name}"?`)) {
      try {
        await apiDeleteBrand(brand.id)
        toast.success(t('toast.deleted') || 'Đã xóa thương hiệu')
        fetchBrands()
      }
      catch (err: any) {
        toast.error(err?.message || t('toast.error'))
      }
    }
  }

  const modalContent = (
    <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto">
      <div
        className={cn(
          'relative w-full max-w-4xl rounded-2xl border border-border bg-background text-foreground p-6 sm:p-7 shadow-2xl',
          'my-auto max-h-[90vh] overflow-y-auto scrollbar-thin scrollbar-thumb-border space-y-6 animate-in fade-in zoom-in-95 duration-200',
        )}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={closeModal}
          className="absolute top-5 right-5 p-2 rounded-xl border border-border bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted transition-all cursor-pointer z-10"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5 pr-10">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border border-border bg-muted/40 text-[11px] font-medium text-foreground">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>Brand Guidelines</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
              Quản lý Thương hiệu
            </h2>
            <p className="text-xs text-muted-foreground">
              Định hình nhận diện, tone giọng và quy chuẩn thương hiệu để AI đồng bộ phong cách nội dung tự động.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchBrands}
              className="gap-1.5 border-border bg-background text-foreground hover:bg-muted cursor-pointer text-xs rounded-xl h-9"
              disabled={loading}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </Button>
            <Button
              onClick={openCreate}
              className="gap-1.5 bg-foreground text-background font-semibold hover:bg-foreground/90 transition-all cursor-pointer text-xs rounded-xl h-9"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo Thương Hiệu Mới</span>
            </Button>
          </div>
        </div>

        {/* Brand Cards Grid */}
        {loading && brands.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="p-5 rounded-2xl border border-border bg-muted/20 animate-pulse h-48" />
            ))}
          </div>
        ) : brands.length === 0 ? (
          <div className="p-10 rounded-2xl border border-dashed border-border bg-muted/10 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-muted text-muted-foreground border border-border flex items-center justify-center mx-auto">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-foreground">Chưa có thương hiệu nào</h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Tạo thương hiệu đầu tiên để AI nắm bắt Tone giọng, bộ màu và từ ngữ đặc trưng của bạn.
              </p>
            </div>
            <Button onClick={openCreate} className="gap-2 bg-foreground text-background font-semibold hover:bg-foreground/90 rounded-xl cursor-pointer text-xs">
              <Plus className="w-4 h-4" />
              <span>Thêm Thương Hiệu Mới</span>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {brands.map(brand => (
              <div
                key={brand.id}
                className={cn(
                  'p-5 rounded-2xl border flex flex-col justify-between transition-all space-y-4 bg-card hover:shadow-md',
                  brand.isDefault
                    ? 'border-primary/40 bg-primary/[0.02] ring-1 ring-primary/20'
                    : 'border-border hover:border-border/80',
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-muted/60 border border-border text-foreground flex items-center justify-center shrink-0 overflow-hidden font-bold text-sm">
                        {brand.logoUrl ? (
                          <img src={brand.logoUrl} alt={brand.name} className="w-full h-full object-cover" />
                        ) : (
                          brand.name.slice(0, 2).toUpperCase() || '36'
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-sm font-bold text-foreground truncate">{brand.name}</h3>
                          {brand.isDefault && (
                            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                              <Star className="w-2.5 h-2.5 fill-amber-500" /> Mặc định
                            </span>
                          )}
                        </div>
                        {brand.tagline && (
                          <p className="text-[11px] text-muted-foreground truncate">{brand.tagline}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(brand)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors"
                        title="Chỉnh sửa"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(brand)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors"
                        title="Xóa"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {brand.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{brand.description}</p>
                  )}

                  <div className="space-y-1.5 pt-2 border-t border-border/60 text-xs">
                    {brand.toneOfVoice && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Tone giọng:</span>
                        <span className="font-medium text-foreground truncate max-w-[60%]">{brand.toneOfVoice}</span>
                      </div>
                    )}
                    {brand.targetAudience && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Đối tượng:</span>
                        <span className="font-medium text-foreground truncate max-w-[60%]">{brand.targetAudience}</span>
                      </div>
                    )}
                    {brand.websiteUrl && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Website:</span>
                        <a
                          href={brand.websiteUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-cyan-600 dark:text-cyan-400 hover:underline truncate max-w-[60%] flex items-center gap-1"
                        >
                          <Globe className="w-2.5 h-2.5" />
                          <span>{brand.websiteUrl.replace(/^https?:\/\//, '')}</span>
                        </a>
                      </div>
                    )}
                    {brand.colors && brand.colors.length > 0 && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Màu sắc:</span>
                        <span className="flex gap-1">
                          {brand.colors.map((c, i) => (
                            <span
                              key={i}
                              className="w-3 h-3 rounded-full border border-border inline-block"
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {!brand.isDefault && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSetDefault(brand)}
                    className="w-full border-border text-foreground hover:bg-muted cursor-pointer text-xs rounded-xl h-8"
                  >
                    <Star className="w-3.5 h-3.5 mr-1 text-amber-500" />
                    Đặt Mặc Định
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Footer Guarantee */}
        <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Tự động áp dụng Brand Guidelines khi AI tạo video, ảnh và trả lời bình luận</span>
          </div>
        </div>
      </div>

      {/* Embedded Create/Edit Wizard Modal */}
      <CreateBrandModal
        open={editModal.open}
        editing={editModal.editing}
        defaultIsDefault={brands.length === 0}
        onClose={() => setEditModal({ open: false, editing: null })}
        onSuccess={() => fetchBrands()}
      />
    </div>
  )

  return typeof window !== 'undefined' ? createPortal(modalContent, document.body) : null
}
