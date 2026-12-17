'use client'

import type { BrandVo } from '@/api/brand/brand.types'
import { apiDeleteBrand, apiGetBrands, apiUpdateBrand } from '@/api/brand/brand.api'
import { CreateBrandModal } from '@/components/brand/CreateBrandModal'
import { cn } from '@/utils/className'
import { toast } from '@/utils/ui/toast'
import {
  Globe,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'

export function BrandTab() {
  const [brands, setBrands] = useState<BrandVo[]>([])
  const [loading, setLoading] = useState(true)
  const [editModal, setEditModal] = useState<{ open: boolean; editing?: BrandVo | null }>({
    open: false,
    editing: null,
  })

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
    fetchBrands()
  }, [])

  const openCreate = () => {
    setEditModal({ open: true, editing: null })
  }

  const openEdit = (brand: BrandVo) => {
    setEditModal({ open: true, editing: brand })
  }

  const handleSetDefault = async (brand: BrandVo) => {
    try {
      await apiUpdateBrand(brand.id, { isDefault: true })
      toast.success('Đã đặt làm thương hiệu mặc định')
      fetchBrands()
    } catch (err: any) {
      toast.error(err?.message || 'Có lỗi xảy ra')
    }
  }

  const handleDelete = async (brand: BrandVo) => {
    if (confirm(`Xóa thương hiệu "${brand.name}"?`)) {
      try {
        await apiDeleteBrand(brand.id)
        toast.success('Đã xóa thương hiệu')
        fetchBrands()
      } catch (err: any) {
        toast.error(err?.message || 'Có lỗi xảy ra')
      }
    }
  }

  return (
    <div className="space-y-6 text-foreground pb-4">
      {/* ── Minimalist Header Banner ── */}
      <div className="p-5 rounded-2xl border border-border/60 bg-card/60 backdrop-blur-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold tracking-tight text-foreground">Hồ Sơ Thương Hiệu</h3>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-muted text-muted-foreground border border-border/60">
                {brands.length} thương hiệu
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Định hình Tone giọng, bộ từ khóa và bảng màu để AI tạo chiến dịch chuẩn nhận diện.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={fetchBrands}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border/60 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 cursor-pointer transition-all disabled:opacity-50"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs transition-all shadow-xs hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm Thương Hiệu</span>
          </button>
        </div>
      </div>

      {/* ── Brand Cards Grid ── */}
      <div className="space-y-4">
        {loading && brands.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[1, 2].map(i => (
              <div key={i} className="p-5 rounded-2xl border border-border/40 bg-muted/20 animate-pulse h-48" />
            ))}
          </div>
        ) : brands.length === 0 ? (
          <div className="p-10 rounded-2xl border border-dashed border-border/80 bg-card/40 text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-muted/50 border border-border/60 text-muted-foreground flex items-center justify-center mx-auto">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-foreground">Chưa thiết lập thương hiệu nào</h4>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Tạo thương hiệu để mọi bài viết và chiến dịch AI tự động áp dụng đúng phong cách, bảng màu và từ khóa của bạn.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-all cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo Thương Hiệu Đầu Tiên</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {brands.map((brand) => {
              const colors = brand.colors || (brand as any).visualIdentity?.colorPalette || []
              const prohibitedCount = brand.prohibitedWords?.length || 0

              return (
                <div
                  key={brand.id}
                  className={cn(
                    'p-5 rounded-2xl border flex flex-col justify-between transition-all space-y-4 group',
                    brand.isDefault
                      ? 'border-primary/40 bg-primary/[0.03] shadow-xs'
                      : 'border-border/60 bg-card hover:border-border/90 hover:shadow-xs',
                  )}
                >
                  <div className="space-y-3">
                    {/* Header: Logo, Name, Badges & Actions */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-muted/60 border border-border/60 text-foreground flex items-center justify-center shrink-0 overflow-hidden font-bold text-sm">
                          {brand.logoUrl ? (
                            <img src={brand.logoUrl} alt={brand.name} className="w-full h-full object-cover" />
                          ) : (
                            brand.name.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="text-sm font-bold text-foreground truncate">{brand.name}</h4>
                            {brand.isDefault && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                                <Star className="w-2.5 h-2.5 fill-amber-500" />
                                Mặc định
                              </span>
                            )}
                          </div>
                          {brand.tagline ? (
                            <p className="text-[11px] text-muted-foreground truncate mt-0.5">{brand.tagline}</p>
                          ) : brand.websiteUrl ? (
                            <p className="text-[11px] text-muted-foreground truncate mt-0.5 flex items-center gap-1">
                              <Globe className="w-3 h-3 text-muted-foreground/60" />
                              {brand.websiteUrl}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEdit(brand)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors"
                          title="Chỉnh sửa thương hiệu"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(brand)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer transition-colors"
                          title="Xóa thương hiệu"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {brand.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {brand.description}
                      </p>
                    )}

                    {/* Metadata chips */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {brand.toneOfVoice && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-muted/60 border border-border/50 text-[11px] text-foreground font-medium">
                          <Tag className="w-3 h-3 text-primary" />
                          <span>{brand.toneOfVoice}</span>
                        </span>
                      )}

                      {brand.targetAudience && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-muted/60 border border-border/50 text-[11px] text-muted-foreground">
                          <Users className="w-3 h-3 text-muted-foreground" />
                          <span className="max-w-[120px] truncate">{brand.targetAudience}</span>
                        </span>
                      )}

                      {prohibitedCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-500 font-medium">
                          <ShieldAlert className="w-3 h-3" />
                          <span>{prohibitedCount} từ cấm</span>
                        </span>
                      )}
                    </div>

                    {/* Colors Preview */}
                    {colors.length > 0 && (
                      <div className="flex items-center gap-1.5 pt-1">
                        <span className="text-[10px] font-medium text-muted-foreground">Bảng màu:</span>
                        <div className="flex items-center gap-1">
                          {colors.slice(0, 6).map((c: string, idx: number) => (
                            <span
                              key={idx}
                              className="w-3.5 h-3.5 rounded-full border border-border/60 shrink-0"
                              style={{ backgroundColor: c }}
                              title={c}
                            />
                          ))}
                          {colors.length > 6 && (
                            <span className="text-[10px] text-muted-foreground font-mono">+{colors.length - 6}</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Footer button */}
                  {!brand.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(brand)}
                      className="w-full py-1.5 px-3 rounded-xl border border-border/60 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Star className="w-3 h-3 text-amber-500" />
                      <span>Đặt làm mặc định</span>
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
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
}

export default BrandTab
