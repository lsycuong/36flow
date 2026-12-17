/**
 * Brand API Types
 */

export interface BrandDna {
  vision?: string
  mission?: string
  values?: string[]
  positioning?: string
  personality?: string
}

export interface BrandVisualIdentity {
  colorPalette?: string[]
  logoVariants?: string[]
  typography?: string
}

export interface BrandVo {
  id: string
  userId: string
  name: string
  tagline?: string
  description?: string
  websiteUrl?: string
  logoUrl?: string
  toneOfVoice?: string
  copyStyle?: string
  targetAudience?: string
  colors?: string[]
  allowedWords?: string[]
  prohibitedWords?: string[]
  brandDna?: BrandDna
  visualIdentity?: BrandVisualIdentity
  isDefault: boolean
  isActive?: boolean
  createdAt?: string
}

export interface BrandCreatePayload {
  name: string
  tagline?: string
  description?: string
  websiteUrl?: string
  logoUrl?: string
  toneOfVoice?: string
  copyStyle?: string
  targetAudience?: string
  colors?: string[]
  allowedWords?: string[]
  prohibitedWords?: string[]
  brandDna?: BrandDna
  visualIdentity?: BrandVisualIdentity
  isDefault?: boolean
}

export interface BrandUpdatePayload extends Partial<BrandCreatePayload> {}
