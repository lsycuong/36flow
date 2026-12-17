/**
 * Content Analytics API Service
 */

import type { ContentAnalyticsOverviewVo, GetContentAnalyticsParams } from './analytics.types'
import http from '@/utils/request'

/**
 * Lấy dữ liệu thống kê tổng quan phân tích nội dung (Content Analytics)
 */
export function apiGetContentAnalyticsOverview(params?: GetContentAnalyticsParams) {
  return http.get<ContentAnalyticsOverviewVo>('v2/channels/analytics/overview', params as any)
}

export function getDouyinTopicsApi(keyword: string) {
  return http.get<any>('v2/channels/douyin/topics', { keyword })
}
