export interface BusinessVo {
  id: string
  name: string
  avatarUrl?: string
  ownerUserId: string
  isDefault: boolean
  createdAt: string
  updatedAt?: string
}

export interface BusinessCreateDto {
  name: string
  avatarUrl?: string
}

export interface BusinessUpdateDto {
  name?: string
  avatarUrl?: string
}
