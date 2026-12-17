import type { Locale } from '../i18n/messages'
import { ResponseCode } from '../enums/response-code.enum'
import { messages } from '../i18n/messages'

export function getCodeMessage(code: ResponseCode, data?: unknown, locale: Locale = 'en-US'): string {
  const codeMessages = messages[code]
  if (!codeMessages) {
    return locale === 'vi-VN' ? 'Lỗi không xác định' : 'Unknown error'
  }

  const message = codeMessages[locale] || codeMessages['en-US']

  if (typeof message === 'string') {
    return message
  }

  try {
    return message(data)
  }
  catch (e) {
    return locale === 'vi-VN' ? `Kết xuất thông báo thất bại: ${e}` : `Message render failed: ${e}`
  }
}
