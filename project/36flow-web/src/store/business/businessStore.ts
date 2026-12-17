/**
 * BusinessStore - 商家/Workspace 全局状态
 */

import type { BusinessVo } from '@/api/business/business.types'
import { apiCreateBusiness, apiGetBusinesses } from '@/api/business/business.api'
import { createPersistStore } from '@/utils/storage/createPersistStore'

export const useBusinessStore = createPersistStore(
  {
    businesses: [] as BusinessVo[],
    activeBusinessId: '',
    loading: false,
  },
  (set, get) => ({
    async initBusinesses(): Promise<BusinessVo[]> {
      set({ loading: true })
      try {
        const res = await apiGetBusinesses()
        const list = Array.isArray((res as any)?.data)
          ? (res as any).data
          : Array.isArray(res)
            ? res
            : []
        const businesses: BusinessVo[] = list

        const activeId = get().activeBusinessId
        const activeExists = activeId && businesses.some(b => b.id === activeId)
        const nextActiveId = activeExists
          ? activeId
          : (businesses.find(b => b.isDefault)?.id ?? businesses[0]?.id ?? '')

        set({ businesses, activeBusinessId: nextActiveId, loading: false })
        return businesses
      }
      catch (err) {
        console.error('[businessStore] initBusinesses error:', err)
        set({ loading: false })
        return []
      }
    },

    selectBusiness(businessId: string) {
      set({ activeBusinessId: businessId })
    },

    async createBusiness(name: string): Promise<BusinessVo | null> {
      try {
        const res = await apiCreateBusiness({ name: name.trim() })
        const created = (res as any)?.data || res
        if (created?.id) {
          await useBusinessStore.getState().initBusinesses()
          set({ activeBusinessId: created.id })
          return created
        }
        return null
      }
      catch (err) {
        console.error('[businessStore] createBusiness error:', err)
        return null
      }
    },

    getActiveBusiness(): BusinessVo | null {
      const { businesses, activeBusinessId } = get()
      if (!activeBusinessId) return businesses.find(b => b.isDefault) ?? businesses[0] ?? null
      return businesses.find(b => b.id === activeBusinessId) ?? null
    },
  }),
  { name: 'business-store' },
  'localStorage',
)

export async function loadBusinessesIntoStore(): Promise<BusinessVo[]> {
  return useBusinessStore.getState().initBusinesses()
}
