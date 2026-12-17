import { WechatBrowserOverlay } from '@/components/common/WechatBrowserOverlay'

export const metadata = {
  title: '36Flow',
  description: '36Flow',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <WechatBrowserOverlay variant="standalone" />
        {children}
      </body>
    </html>
  )
}
