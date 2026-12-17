/**
 * BorderGlow - Exact 100% Match of ok/pricing.html Popular Card Border Glow
 * 2 animated 468px perimeter light tracking blobs with slow-motion cinematic sweep (18s duration)
 */

'use client'

import type { HTMLAttributes, ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { getPerimeterPoint } from '@/app/layout/MeshBackdrop/perimeterGlow'
import { cn } from '@/utils/className'

export interface BorderGlowProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
  duration?: number
  className?: string
  blobSize?: number
  variant?: 'card' | 'button' | string
  alwaysActive?: boolean
}

export function BorderGlow({
  children,
  duration = 15000,
  className,
  blobSize = 468,
  variant = 'card',
  alwaysActive = true,
  ...props
}: BorderGlowProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const blob1Ref = useRef<HTMLSpanElement>(null)
  const blob2Ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    let animId: number

    const animateGlow = (timestamp: number) => {
      if (!el) return
      const w = el.offsetWidth
      const h = el.offsetHeight
      const cr = 20
      const progress = (timestamp / duration) % 1

      if (w > 0 && blob1Ref.current && blob2Ref.current) {
        const p1 = getPerimeterPoint(progress, w, h, cr)
        const p2 = getPerimeterPoint((progress + 0.5) % 1, w, h, cr)

        blob1Ref.current.style.transform = `translate(-50%, -50%) translate(${p1.x.toFixed(2)}px, ${p1.y.toFixed(2)}px)`
        blob2Ref.current.style.transform = `translate(-50%, -50%) translate(${p2.x.toFixed(2)}px, ${p2.y.toFixed(2)}px)`
      }

      animId = requestAnimationFrame(animateGlow)
    }

    animId = requestAnimationFrame(animateGlow)

    return () => {
      if (animId) cancelAnimationFrame(animId)
    }
  }, [duration])

  return (
    <div
      ref={containerRef}
      className={cn('group relative', className)}
      {...props}
    >
      <span className="border-glow" aria-hidden="true">
        <span
          ref={blob1Ref}
          className="border-glow-blob blob-1"
          style={{ width: `${blobSize}px`, height: `${blobSize}px` }}
        />
        <span
          ref={blob2Ref}
          className="border-glow-blob blob-2"
          style={{ width: `${blobSize}px`, height: `${blobSize}px` }}
        />
      </span>

      <div className="relative z-10 w-full h-full">
        {children}
      </div>
    </div>
  )
}

export default BorderGlow
