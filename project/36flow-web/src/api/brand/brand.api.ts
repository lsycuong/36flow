/**
 * Brand API Services
 */

import type {
  BrandCreatePayload,
  BrandUpdatePayload,
  BrandVo,
} from './brand.types'
import http from '@/utils/request'

/**
 * Danh sách thương hiệu của người dùng
 */
export function apiGetBrands() {
  return http.get<BrandVo[]>('v1/brands')
}

/**
 * Lấy thương hiệu mặc định
 */
export function apiGetDefaultBrand() {
  return http.get<BrandVo | null>('v1/brands/default')
}

/**
 * Tạo thương hiệu mới
 */
export function apiCreateBrand(payload: BrandCreatePayload) {
  return http.post<BrandVo>('v1/brands', payload)
}

/**
 * Cập nhật thương hiệu
 */
export function apiUpdateBrand(id: string, payload: BrandUpdatePayload) {
  return http.put<BrandVo>(`v1/brands/${id}`, payload)
}

/**
 * Xóa thương hiệu
 */
export function apiDeleteBrand(id: string) {
  return http.delete<boolean>(`v1/brands/${id}`)
}

/**
 * Lấy chi tiết thương hiệu
 */
export function apiGetBrand(id: string) {
  return http.get<BrandVo>(`v1/brands/${id}`)
}