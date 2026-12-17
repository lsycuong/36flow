import type { CreditAnalyticsResponse, CreditLogsResponse } from './credits.types'
import http from '@/utils/request'

/**
 * Lấy thống kê phân tích tiêu thụ Credits của người dùng và business hiện tại
 */
export async function getCreditAnalyticsApi(timeframe = '30d') {
  const res = await http.get<CreditAnalyticsResponse>('v2/user/credits/analytics', { timeframe }, true)
  return res?.data || null
}

/**
 * Lấy lịch sử nhật ký giao dịch và sử dụng Credits (Top-up, AI Video, Image)
 */
export async function getCreditLogsApi(params?: {
  type?: string
  page?: number
  pageSize?: number
  timeframe?: string
}) {
  const res = await http.get<CreditLogsResponse>('v2/user/credits/logs', params, true)
  return res?.data || null
}
