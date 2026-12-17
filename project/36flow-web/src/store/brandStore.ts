/**
 * Brand Store & Manager Modal State
 */

import { create } from 'zustand'

interface BrandStoreState {
  isModalOpen: boolean
  openModal: () => void
  closeModal: () => void
}

export const useBrandStore = create<BrandStoreState>((set) => ({
  isModalOpen: false,
  openModal: () => set({ isModalOpen: true }),
  closeModal: () => set({ isModalOpen: false }),
}))
