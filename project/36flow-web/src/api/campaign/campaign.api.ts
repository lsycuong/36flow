/**
 * Auto Campaign API Services
 */

import type {
  CampaignCreatePayload,
  CampaignPlanPayload,
  CampaignPlanResult,
  CampaignUpdatePayload,
  CampaignVo,
} from './campaign.types'
import http from '@/utils/request'
import { useBusinessStore } from '@/store/business'
import { useUserStore } from '@/store/user'

function getAuthToken(): string {
  // 1. Primary: Zustand User Store
  const storeToken = useUserStore.getState().token
  if (storeToken) return storeToken

  if (typeof window !== 'undefined') {
    // 2. Fallback: LocalStorage 'token'
    const lsToken = localStorage.getItem('token')
    if (lsToken) return lsToken

    // 3. Fallback: Zustand persisted 'User' in localStorage
    try {
      const persisted = localStorage.getItem('User')
      if (persisted) {
        const parsed = JSON.parse(persisted)
        if (parsed?.state?.token) return parsed.state.token
      }
    } catch {}

    // 4. Fallback: Cookie
    try {
      const match = document.cookie.match(/(?:^|;\s*)(?:token|auth-token)=([^;]+)/)
      if (match) return decodeURIComponent(match[1])
    } catch {}
  }
  return ''
}

function getActiveBusinessId(): string {
  const storeBusinessId = useBusinessStore.getState().activeBusinessId
  if (storeBusinessId) return storeBusinessId

  if (typeof window !== 'undefined') {
    try {
      const persisted = localStorage.getItem('Business')
      if (persisted) {
        const parsed = JSON.parse(persisted)
        if (parsed?.state?.activeBusinessId) return parsed.state.activeBusinessId
      }
    } catch {}
    return (window as any)?.__activeBusinessId || ''
  }
  return ''
}

export interface PlanCampaignProgressEvent {
  type: 'progress' | 'complete' | 'error'
  step?: 'RESOLVING' | 'SCRAPING' | 'ANALYZING' | 'GENERATING'
  message?: string
  percent?: number
  data?: CampaignPlanResult
  error?: string
}

/**
 * AI Lập kế hoạch chiến dịch tự động (Standard HTTP POST)
 */
export function apiPlanCampaign(payload: CampaignPlanPayload) {
  return http.post<CampaignPlanResult>('v2/campaigns/plan', payload)
}

/**
 * AI Lập kế hoạch chiến dịch tự động (Real-time SSE Stream & Progress Status)
 */
export async function apiPlanCampaignStream(
  payload: CampaignPlanPayload,
  onEvent: (event: PlanCampaignProgressEvent) => void,
  signal?: AbortSignal,
) {
  const token = getAuthToken()
  const activeBusinessId = getActiveBusinessId()
  const lang = useUserStore.getState().lang || 'vi'

  const apiBase = process.env.NEXT_PUBLIC_API_URL || '/api'
  const url = `${apiBase.replace(/\/$/, '')}/v2/campaigns/plan/stream`

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept-Language': lang,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(activeBusinessId ? { 'x-business-id': activeBusinessId } : {}),
    },
    body: JSON.stringify(payload),
    signal,
  })

  // Detect server-side JSON errors or authorization failures
  const contentType = response.headers.get('content-type') || ''
  if (!response.ok || contentType.includes('application/json')) {
    let errMsg = `Lỗi yêu cầu (${response.status}): ${response.statusText || 'Không xác định'}`
    try {
      const json = await response.json()
      if (json) {
        if (json.statusCode === 401 || json.code === 401 || json.message === 'Unauthorized') {
          throw new Error('Phiên đăng nhập đã hết hạn hoặc chưa đăng nhập. Vui lòng đăng nhập lại.')
        }
        errMsg = json.message || json.error || errMsg
        if (Array.isArray(errMsg)) errMsg = errMsg.join(', ')
      }
    } catch (e: any) {
      if (e.message && e.message.includes('Phiên đăng nhập')) {
        throw e
      }
    }
    throw new Error(errMsg)
  }

  if (!response.body) {
    throw new Error('Máy chủ không phản hồi dữ liệu stream')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n\n')
    buffer = lines.pop() || ''

    for (const block of lines) {
      if (!block.trim()) continue
      const dataLine = block.split('\n').find(l => l.startsWith('data:'))
      if (dataLine) {
        const jsonStr = dataLine.replace(/^data:\s*/, '').trim()
        try {
          const parsed = JSON.parse(jsonStr)
          onEvent(parsed)
        } catch {}
      }
    }
  }

  if (buffer.trim()) {
    const dataLine = buffer.split('\n').find(l => l.startsWith('data:'))
    if (dataLine) {
      const jsonStr = dataLine.replace(/^data:\s*/, '').trim()
      try {
        const parsed = JSON.parse(jsonStr)
        onEvent(parsed)
      } catch {}
    }
  }
}

/**
 * Tạo và kích hoạt chiến dịch mới
 */
export function apiCreateCampaign(payload: CampaignCreatePayload) {
  return http.post<CampaignVo>('v2/campaigns', payload)
}

/**
 * Cập nhật chiến dịch (thông tin chung + lại danh sách milestone)
 */
export function apiUpdateCampaign(id: string, payload: CampaignUpdatePayload) {
  return http.put<CampaignVo>(`v2/campaigns/${id}`, payload)
}

/**
 * Lấy danh sách chiến dịch
 */
export function apiGetCampaigns() {
  return http.get<CampaignVo[]>('v2/campaigns')
}

/**
 * Lấy chi tiết một chiến dịch kèm milestones
 */
export function apiGetCampaignById(id: string) {
  return http.get<CampaignVo>(`v2/campaigns/${id}`)
}

/**
 * Khởi chạy một chiến dịch nháp (DRAFT => RUNNING)
 */
export function apiLaunchCampaign(id: string) {
  return http.post<CampaignVo>(`v2/campaigns/${id}/launch`)
}

/**
 * Bật / Tạm dừng chiến dịch
 */
export function apiToggleCampaign(id: string) {
  return http.post<CampaignVo>(`v2/campaigns/${id}/toggle`)
}

/**
 * Xóa chiến dịch
 */
export function apiDeleteCampaign(id: string) {
  return http.delete<boolean>(`v2/campaigns/${id}`)
}

export interface ChannelCandidateVo {
  id: string
  title: string
  platform: string
  isBusy: boolean
  runningCampaignId?: string
  runningCampaignName?: string
}

/**
 * Lấy danh sách kênh ứng viên kèm trạng thái bận/đang chạy chiến dịch khác
 */
export function apiGetCampaignChannelCandidates(excludeCampaignId?: string) {
  return http.get<ChannelCandidateVo[]>('v2/campaigns/channels/candidates', {
    params: { excludeCampaignId },
  })
}
