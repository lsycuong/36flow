import { Expose, Type } from 'class-transformer'
import { IsArray, IsBoolean, IsOptional, IsString, ValidateNested } from 'class-validator'

export class BrandDnaDto {
  @Expose()
  @IsOptional()
  @IsString()
  vision?: string

  @Expose()
  @IsOptional()
  @IsString()
  mission?: string

  @Expose()
  @IsOptional()
  @IsArray()
  values?: string[]

  @Expose()
  @IsOptional()
  @IsString()
  positioning?: string

  @Expose()
  @IsOptional()
  @IsString()
  personality?: string
}

export class VisualIdentityDto {
  @Expose()
  @IsOptional()
  @IsArray()
  colorPalette?: string[]

  @Expose()
  @IsOptional()
  @IsArray()
  logoVariants?: string[]

  @Expose()
  @IsOptional()
  @IsString()
  typography?: string
}

export class CreateBrandDto {
  @Expose()
  @IsString()
  name: string

  @Expose()
  @IsOptional()
  @IsString()
  tagline?: string

  @Expose()
  @IsOptional()
  @IsString()
  description?: string

  @Expose()
  @IsOptional()
  @IsString()
  websiteUrl?: string

  @Expose()
  @IsOptional()
  @IsString()
  logoUrl?: string

  @Expose()
  @IsOptional()
  @IsString()
  toneOfVoice?: string

  @Expose()
  @IsOptional()
  @IsString()
  copyStyle?: string

  @Expose()
  @IsOptional()
  @IsString()
  targetAudience?: string

  @Expose()
  @IsOptional()
  @IsArray()
  colors?: string[]

  @Expose()
  @IsOptional()
  @IsArray()
  allowedWords?: string[]

  @Expose()
  @IsOptional()
  @IsArray()
  prohibitedWords?: string[]

  @Expose()
  @IsOptional()
  @ValidateNested()
  @Type(() => BrandDnaDto)
  brandDna?: BrandDnaDto

  @Expose()
  @IsOptional()
  @ValidateNested()
  @Type(() => VisualIdentityDto)
  visualIdentity?: VisualIdentityDto

  @Expose()
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean
}

export class UpdateBrandDto {
  @Expose()
  @IsOptional()
  @IsString()
  name?: string

  @Expose()
  @IsOptional()
  @IsString()
  tagline?: string

  @Expose()
  @IsOptional()
  @IsString()
  description?: string

  @Expose()
  @IsOptional()
  @IsString()
  websiteUrl?: string

  @Expose()
  @IsOptional()
  @IsString()
  logoUrl?: string

  @Expose()
  @IsOptional()
  @IsString()
  toneOfVoice?: string

  @Expose()
  @IsOptional()
  @IsString()
  copyStyle?: string

  @Expose()
  @IsOptional()
  @IsString()
  targetAudience?: string

  @Expose()
  @IsOptional()
  @IsArray()
  colors?: string[]

  @Expose()
  @IsOptional()
  @IsArray()
  allowedWords?: string[]

  @Expose()
  @IsOptional()
  @IsArray()
  prohibitedWords?: string[]

  @Expose()
  @IsOptional()
  @ValidateNested()
  @Type(() => BrandDnaDto)
  brandDna?: BrandDnaDto

  @Expose()
  @IsOptional()
  @ValidateNested()
  @Type(() => VisualIdentityDto)
  visualIdentity?: VisualIdentityDto

  @Expose()
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean
}