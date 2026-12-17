/**
 * HomeMeshBackground - Route-aware dynamic WebGL backdrop container
 * - Trang Pricing: Hiển thị WebGL MeshBackdrop Background (chuyển từ trang chủ sang)
 * - Trang chủ (/) and /ai-social: Hiển thị Black Hole Accretion Disk Shader Backdrop (từ ok/marketing/index.html)
 */

'use client'

import { useNavigationLogic } from '@/app/layout/shared'
import BlackHoleBackdrop from '../BlackHoleBackdrop'
import MeshBackdropBackground from '../MeshBackdrop'

export function HomeMeshBackground() {
  const { currRouter } = useNavigationLogic()

  // 1. Trang Pricing: Hiển thị WebGL Mesh Backdrop trên màn hình Desktop (>= 1024px)
  // Trên Mobile & Tablet (< 1024px) tắt WebGL để tối ưu hiệu năng và dùng bg gốc của trang web
  if (currRouter.includes('pricing')) {
    return (
      <div className="hidden md:block">
        <MeshBackdropBackground />
      </div>
    )
  }

  // 2. Trang chu (page.tsx) and ai-social: Chi hien thi Black Hole Backdrop tren man Desktop (>= 1024px)
  // Tren Mobile & Tablet (< 1024px) an hoan toan de toi uu hieu nang
  if (currRouter === '/' || currRouter.includes('ai-social')) {
    return (
      <div className="hidden lg:block">
        <BlackHoleBackdrop />
      </div>
    )
  }

  return null
}

export default HomeMeshBackground
