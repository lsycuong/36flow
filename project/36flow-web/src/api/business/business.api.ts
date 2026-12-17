import type { BusinessCreateDto, BusinessUpdateDto, BusinessVo } from './business.types'
import request from '@/utils/request/client'

export async function apiGetBusinesses() {
  return request.get<BusinessVo[]>('v1/businesses')
}

export async function apiCreateBusiness(data: BusinessCreateDto) {
  return request.post<BusinessVo>('v1/businesses', data)
}

export async function apiGetBusiness(id: string) {
  return request.get<BusinessVo>(`v1/businesses/${id}`)
}

export async function apiUpdateBusiness(id: string, data: BusinessUpdateDto) {
  return request.patch<BusinessVo>(`v1/businesses/${id}`, data)
}

export async function apiSetDefaultBusiness(id: string) {
  return request.post<BusinessVo>(`v1/businesses/${id}/default`)
}

export async function apiDeleteBusiness(id: string) {
  return request.delete<boolean>(`v1/businesses/${id}`)
}
