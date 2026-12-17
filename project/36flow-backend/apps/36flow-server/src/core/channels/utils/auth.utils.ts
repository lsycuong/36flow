import type { Locale } from '@yikart/common'
import type { CookieOptions, Response } from 'express'
import { CookieName } from '@yikart/common'
import { config } from '../../../config'

export interface AuthViewMessages {
  title: string
  selectTitle: string
  selectDescription: string
  accountCount: string
  selectedCount: string
  noAccountsTitle: string
  noAccountsDescription: string
  continueButton: string
  selectRequired: string
  connectedTitle: string
  redirectingDescription: string
  closeDescription: string
  connectedAccounts: string
  accountId: string
  platformUid: string
  account: string
  failedTitle: string
  failedDescription: string
  errorCode: string
}

export const authViewMessages: Record<Locale, AuthViewMessages> = {
  'en-US': {
    title: 'Authorization',
    selectTitle: 'Choose accounts to connect',
    selectDescription: 'Select the accounts you want 36Flow to manage for publishing and analytics.',
    accountCount: 'Available accounts',
    selectedCount: 'Selected',
    noAccountsTitle: 'No accounts available',
    noAccountsDescription: 'This authorization did not return any accounts that can be connected.',
    continueButton: 'Continue',
    selectRequired: 'Select at least one account to continue.',
    connectedTitle: 'Authorization completed',
    redirectingDescription: 'Redirecting you back now.',
    closeDescription: 'You can close this page now.',
    connectedAccounts: 'Connected accounts',
    accountId: 'Account ID',
    platformUid: 'Platform ID',
    account: 'Account',
    failedTitle: 'Authorization failed',
    failedDescription: 'Please close this page and try authorizing again.',
    errorCode: 'Error code',
  },
  'vi-VN': {
    title: 'Xác thực',
    selectTitle: 'Chọn tài khoản để kết nối',
    selectDescription: 'Chọn các tài khoản bạn muốn 36Flow quản lý để đăng bài và phân tích.',
    accountCount: 'Tài khoản có sẵn',
    selectedCount: 'Đã chọn',
    noAccountsTitle: 'Không có tài khoản khả dụng',
    noAccountsDescription: 'Lần xác thực này không trả về tài khoản nào có thể kết nối.',
    continueButton: 'Tiếp tục',
    selectRequired: 'Vui lòng chọn ít nhất một tài khoản để tiếp tục.',
    connectedTitle: 'Xác thực hoàn tất',
    redirectingDescription: 'Đang chuyển bạn trở lại.',
    closeDescription: 'Bạn có thể đóng trang này ngay bây giờ.',
    connectedAccounts: 'Tài khoản đã kết nối',
    accountId: 'ID tài khoản',
    platformUid: 'ID nền tảng',
    account: 'Tài khoản',
    failedTitle: 'Xác thực thất bại',
    failedDescription: 'Vui lòng đóng trang này và thử xác thực lại.',
    errorCode: 'Mã lỗi',
  },
}

export function setChannelAuthSessionCookie(res: Response, sessionId: string, expiresAt?: Date) {
  const maxAge = expiresAt
    ? Math.max(expiresAt.getTime() - Date.now(), 1000)
    : 5 * 60 * 1000

  res.cookie(CookieName.ChannelAuthSession, sessionId, {
    ...getChannelSessionCookieOptions(),
    maxAge,
  })
}

export function clearChannelAuthSessionCookie(res: Response) {
  res.clearCookie(CookieName.ChannelAuthSession, getChannelSessionCookieOptions())
}

function getChannelSessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.environment === 'production',
    path: '/api/v2/channels',
  }
}
