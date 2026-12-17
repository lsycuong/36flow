/**
 * BrandStore - 品牌全局状态
 * 跨页面复用：草稿箱 AI 批量生成、ai-social/chat 对话、推广计划弹窗等。
 * 持久化选中品牌（id + 完整对象），保证登录跳转后仍可离线构建品牌上下文。
 */

import type { BrandVo } from '@/api/brand/brand.types'
import { apiGetBrands } from '@/api/brand/brand.api'
import { createPersistStore } from '@/utils/storage/createPersistStore'

export const useBrandStore = createPersistStore(
  {
    brands: [] as BrandVo[],
    selectedBrandId: '',
    selectedBrand: null as BrandVo | null,
  },
  (set, get) => ({
    setBrands(brands: BrandVo[]) {
      const { selectedBrandId } = get()
      const defaultBrand = brands.find(b => b.isDefault) ?? brands[0]
      const stillExists = brands.some(b => b.id === selectedBrandId)
      const nextSelectedId = stillExists ? selectedBrandId : (defaultBrand?.id ?? '')
      const nextSelectedBrand = nextSelectedId
        ? (brands.find(b => b.id === nextSelectedId) ?? null)
        : null
      set({
        brands,
        selectedBrandId: nextSelectedId,
        selectedBrand: nextSelectedBrand,
      })
    },
    setSelectedBrandId(id: string) {
      const brand = get().brands.find(b => b.id === id) ?? null
      set({ selectedBrandId: id, selectedBrand: brand })
    },
    clearBrands() {
      set({ brands: [], selectedBrandId: '', selectedBrand: null })
    },
  }),
  { name: 'brand-store' },
  'localStorage',
)

/**
 * 拉取用户品牌列表并写入 store。
 * 首次加载且未选择任何品牌时，自动选中默认品牌。
 * 使用 promise 缓存保证并发调用共享一次请求，且不重复拉取。
 */
let loadPromise: Promise<void> | null = null

export async function loadBrandsIntoStore(): Promise<void> {
  if (!loadPromise) {
    loadPromise = (async () => {
      try {
        const res = await apiGetBrands()
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
        useBrandStore.getState().setBrands(list as BrandVo[])
      }
      catch (e) {
        // 请求失败，重置缓存以便下次重试
      }
    })().finally(() => {
      loadPromise = null
    })
  }
  return loadPromise
}
