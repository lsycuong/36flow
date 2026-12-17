import { z } from 'zod'
import { getLocale } from '../interceptors/request-context.interceptor'

export const i18nObjectSchema = z.object({
  'en-US': z.string(),
  'vi-VN': z.string().optional(),
  'zh-CN': z.string().optional(),
})

export type I18nObject = z.infer<typeof i18nObjectSchema>

export function zodI18nString() {
  return i18nObjectSchema.transform((obj) => {
    const locale = getLocale() as keyof typeof obj
    return obj[locale] || obj['vi-VN'] || obj['en-US']
  })
}
