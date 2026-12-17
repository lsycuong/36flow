import { create } from 'zustand'

export interface PricingStoreState {
  isOpen: boolean
  selectedTab: 'monthly' | 'annually' | 'credits'
  openModal: (tab?: 'monthly' | 'annually' | 'credits') => void
  closeModal: () => void
}

export const usePricingStore = create<PricingStoreState>((set) => ({
  isOpen: false,
  selectedTab: 'monthly',
  openModal: (tab = 'monthly') => set({ isOpen: true, selectedTab: tab }),
  closeModal: () => set({ isOpen: false }),
}))
