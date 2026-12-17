import i18next from 'i18next'
import lodash from 'lodash'
import { getUserInfoApi } from '@/api/auth/auth.api'
import { createPersistStore } from '@/utils/storage/createPersistStore'
import { useAccountStore } from '../account'

export interface UserInfo {
  createdAt: string
  id: string
  name: string
  password: string
  phone?: string
  mail: string
  salt: string
  status: number
  updateTime: string
  _id: string
  avatar?: string
  score?: number
  income?: number
  popularizeCode?: string
  placeId?: string
  credits?: number
  hasToppedUp?: boolean
  monthlyQuota?: number
  publishedThisMonth?: number
  remainingFreePosts?: number
}

export interface IUserStore {
  token?: string
  userInfo?: Partial<UserInfo>
  isAddAccountPorxy: boolean
  lang: string
  creditsBalance: number
  creditsLoading: boolean
  creditsInitialized: boolean
  monthlyQuota: number
  publishedThisMonth: number
  remainingFreePosts: number
  seedanceCreditsBalance: number
  seedanceCreditsAvailableBalance: number
  seedanceCreditsLoading: boolean
  seedanceCreditsInitialized: boolean
  sidebarCollapsed: boolean
  defaultPlanId?: string
  hasEverLoggedIn: boolean
}

const state: IUserStore = {
  token: undefined,
  userInfo: {},
  isAddAccountPorxy: false,
  lang: i18next.language || 'en',
  creditsBalance: 0,
  creditsLoading: false,
  creditsInitialized: false,
  monthlyQuota: 300,
  publishedThisMonth: 0,
  remainingFreePosts: 300,
  seedanceCreditsBalance: 0,
  seedanceCreditsAvailableBalance: 0,
  seedanceCreditsLoading: false,
  seedanceCreditsInitialized: false,
  sidebarCollapsed: false,
  defaultPlanId: undefined,
  hasEverLoggedIn: false,
}

function getState(): IUserStore {
  return lodash.cloneDeep(state)
}

export const useUserStore = createPersistStore(
  {
    ...getState(),
  },
  (set, _get) => {
    const methods = {
      setLang(lang: string) {
        set({ lang })
      },
      setIsAddAccountPorxy(isAddAccountPorxy: boolean) {
        set({ isAddAccountPorxy })
      },
      setToken(token: string) {
        set({
          token,
          hasEverLoggedIn: true,
          creditsInitialized: false,
          seedanceCreditsInitialized: false,
        })
      },
      logout() {
        set({
          token: undefined,
          userInfo: {},
          creditsBalance: 0,
          creditsInitialized: false,
          seedanceCreditsBalance: 0,
          seedanceCreditsAvailableBalance: 0,
          seedanceCreditsInitialized: false,
        })
      },
      setUserInfo(userInfo: UserInfo) {
        set({ userInfo })
      },
      appInit(autoLoginToken?: string) {
        if (!_get().token && autoLoginToken) {
          methods.setToken(autoLoginToken)
        }
        if (_get().token) {
          methods.getUserInfo()
          useAccountStore.getState().accountInit()
        }
      },
      async getUserInfo() {
        if (!_get().token) {
          return
        }
        const res = await getUserInfoApi()
        if (res?.code === 0 && res.data) {
          const userCredits = (res.data as any).credits !== undefined ? (res.data as any).credits : _get().creditsBalance
          const monthlyQuota = (res.data as any).monthlyQuota ?? _get().monthlyQuota ?? 300
          const publishedThisMonth = (res.data as any).publishedThisMonth ?? _get().publishedThisMonth ?? 0
          const remainingFreePosts = (res.data as any).remainingFreePosts ?? _get().remainingFreePosts ?? 300
          set({
            userInfo: res.data,
            creditsBalance: userCredits,
            monthlyQuota,
            publishedThisMonth,
            remainingFreePosts,
            creditsInitialized: true,
          })
          return res.data
        }
      },
      async fetchCreditsBalance() {
        try {
          const res = await getUserInfoApi()
          if (res?.code === 0 && res.data) {
            const userCredits = (res.data as any).credits ?? _get().creditsBalance ?? 0
            const monthlyQuota = (res.data as any).monthlyQuota ?? _get().monthlyQuota ?? 300
            const publishedThisMonth = (res.data as any).publishedThisMonth ?? _get().publishedThisMonth ?? 0
            const remainingFreePosts = (res.data as any).remainingFreePosts ?? _get().remainingFreePosts ?? 300
            set({
              userInfo: res.data,
              creditsBalance: userCredits,
              monthlyQuota,
              publishedThisMonth,
              remainingFreePosts,
              creditsInitialized: true,
            })
            return userCredits
          }
        } catch {
          // fallback
        }
        set({ creditsInitialized: true })
      },
      setCreditsBalance(balance: number) {
        set({ creditsBalance: balance, creditsInitialized: true })
      },
      fetchSeedanceCreditsBalance() {
        const balance = _get().creditsBalance
        set({
          seedanceCreditsBalance: balance,
          seedanceCreditsAvailableBalance: balance,
          seedanceCreditsInitialized: true,
        })
      },
      setSeedanceCreditsBalance(balance: number) {
        set({
          seedanceCreditsBalance: balance,
          seedanceCreditsAvailableBalance: balance,
          seedanceCreditsInitialized: true,
        })
      },
      setSidebarCollapsed(collapsed: boolean) {
        set({ sidebarCollapsed: collapsed })
      },
      setDefaultPlanId(planId: string | undefined) {
        set({ defaultPlanId: planId })
      },
    }

    return methods
  },
  {
    name: 'User',
    partialize: (storeState) => {
      const {
        creditsInitialized,
        creditsLoading,
        seedanceCreditsInitialized,
        seedanceCreditsLoading,
        ...rest
      } = storeState
      return rest as typeof storeState
    },
  },
  'localStorage',
)
