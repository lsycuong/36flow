'use client'

import React, { useId, useMemo } from 'react'
import { cn } from '@/utils/className'
import './glass.css'

export interface GlassProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode
  className?: string
  glassClassName?: string
  borderRadius?: number | string
  borderGlow?: boolean
  /** Chiều dài dải sáng phản quang viền (mặc định 320px cho card lớn, nút nhỏ có thể truyền 60-100px) */
  borderGlowSize?: number | string
  borderGlowWidth?: number | string
  borderGlowHeight?: number | string
}

export type GlassPanelProps = GlassProps

/**
 * Sinh chuỗi SVG Displacement Map Data URI chuẩn khớp 100% với ChatInput / Wan Video
 * Tự động bo góc rx theo bán kính truyền vào để khớp chuẩn mọi kích thước khung div
 */
function getDisplacementMapHref(filterId: string, radius: number): string {
  const redGradId = `red-grad-${filterId}`
  const blueGradId = `blue-grad-${filterId}`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
    <defs>
      <linearGradient id="${redGradId}" x1="100%" y1="0%" x2="0%" y2="0%">
        <stop offset="0%" stop-color="#0000"/>
        <stop offset="100%" stop-color="red"/>
      </linearGradient>
      <linearGradient id="${blueGradId}" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#0000"/>
        <stop offset="100%" stop-color="blue"/>
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="100" height="100" fill="black"/>
    <rect x="0" y="0" width="100" height="100" rx="${radius}" fill="url(#${redGradId})"/>
    <rect x="0" y="0" width="100" height="100" rx="${radius}" fill="url(#${blueGradId})" style="mix-blend-mode:difference"/>
    <rect x="-0.05" y="0.05" width="130" height="99.9" rx="${radius}" fill="hsl(0 0% 80% / 1)" style="filter:blur(16px)"/>
  </svg>`

  if (typeof window !== 'undefined' && typeof window.btoa === 'function') {
    return `data:image/svg+xml;base64,${window.btoa(svg)}`
  }
  if (typeof Buffer !== 'undefined') {
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
  }
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

/**
 * Trích xuất các class kích thước/bố cục ngoài (width, max-w, min-w, height, shrink, grow, margin)
 * để tự động áp dụng lên khung viền card-gradient-border-wrap khi người dùng truyền qua className.
 */
function extractOuterClasses(className?: string): string {
  if (!className) return ''
  const outerPrefixes = [
    'w-', 'max-w-', 'min-w-',
    'h-', 'max-h-', 'min-h-',
    'shrink-', 'flex-shrink-',
    'grow-', 'flex-grow-',
    'm-', 'mx-', 'my-', 'mt-', 'mb-', 'ml-', 'mr-',
  ]
  return className
    .split(/\s+/)
    .filter(cls => {
      const normalized = cls.replace(/^[a-z0-9]+:/, '')
      return outerPrefixes.some(p => normalized.startsWith(p))
    })
    .join(' ')
}

/**
 * Glass - Lõi thấu kính khúc xạ kính quang học (Optical Refraction Glass Layer)
 * Tách từ ChatInput/index.tsx
 * Hỗ trợ mọi loại khung layout (Bento Grid, Marquee, Input, Fixed, Fluid)
 */
export function Glass({
  children,
  className,
  glassClassName,
  borderRadius = 24,
  borderGlow,
  borderGlowSize,
  borderGlowWidth,
  borderGlowHeight,
  style,
  ...props
}: GlassProps) {
  const showBorderGlow = Boolean(borderGlow)
  const outerClasses = useMemo(() => extractOuterClasses(className), [className])
  const rawId = useId().replace(/:/g, '')
  const filterId = `glass-filter-${rawId}`
  const softenId = `soften-mask-${rawId}`
  const cornerId = `corner-mask-${rawId}`

  const numRadius = typeof borderRadius === 'number' ? borderRadius : parseInt(borderRadius, 10) || 24
  const radiusPx = typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius

  const displacementMapHref = useMemo(() => {
    return getDisplacementMapHref(filterId, numRadius)
  }, [filterId, numRadius])

  const wrapStyle: React.CSSProperties = {
    '--card-radius': radiusPx,
    borderRadius: radiusPx,
    ...style,
  } as React.CSSProperties

  const panelStyle: React.CSSProperties = {
    borderRadius: radiusPx,
    '--card-radius': radiusPx,
    '--filter-id': `url(#${filterId})`,
    '--soften-mask-id': `url(#${softenId})`,
    '--corner-mask-id': `url(#${cornerId})`,
    ...style,
  } as React.CSSProperties

  const panelEffectStyle: React.CSSProperties = {
    borderRadius: radiusPx,
    backdropFilter: `url(#${filterId}) saturate(1)`,
    WebkitBackdropFilter: `url(#${filterId}) saturate(1)`,
    '--filter-id': `url(#${filterId})`,
    '--soften-mask-id': `url(#${softenId})`,
    '--corner-mask-id': `url(#${cornerId})`,
  } as React.CSSProperties

  const glowW = borderGlowWidth ?? borderGlowSize
  const glowH = borderGlowHeight ?? (typeof borderGlowSize === 'number' ? Math.round(borderGlowSize * 0.47) : undefined)
  const borderGlowStyle: React.CSSProperties = {
    ...(glowW !== undefined ? { '--border-glow-width': typeof glowW === 'number' ? `${glowW}px` : glowW } : {}),
    ...(glowH !== undefined ? { '--border-glow-height': typeof glowH === 'number' ? `${glowH}px` : glowH } : {}),
  } as React.CSSProperties

  const panelInner = (
    <>
      {/* Lớp 3: GlassPanelEffect với SVG Displacement Map Filter */}
      <div
        className="glass-panel-effect"
        style={panelEffectStyle}
      >
        {/* Lớp Tint nền màu chuẩn gốc */}
        <div aria-hidden="true" className="glass-panel-background-tint" style={{ borderRadius: radiusPx }} />

        {/* SVG Filter Container chứa ma trận thấu kính khúc xạ quang học */}
        <div className="absolute inset-0 w-full h-full pointer-events-none">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            style={{ position: 'absolute', inset: '0px', width: '100%', height: '100%' }}
          >
            <defs>
              <filter id={filterId} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
                <feImage
                  x="0"
                  y="0"
                  width="100%"
                  height="100%"
                  preserveAspectRatio="none"
                  result="map"
                  href={displacementMapHref}
                />
                <feDisplacementMap in="SourceGraphic" in2="map" result="dispRed" scale="-160" xChannelSelector="R" yChannelSelector="G" />
                <feGaussianBlur in="dispRed" stdDeviation="0" />
              </filter>
              <filter id={softenId}>
                <feGaussianBlur stdDeviation="1" />
              </filter>
              <mask id={cornerId}>
                <rect width="100%" height="100%" fill="white" />
                <rect x="0" y={`calc(100% - ${radiusPx})`} width={radiusPx} height={radiusPx} fill="black" filter={`url(#${softenId})`} />
                <rect x={`calc(100% - ${radiusPx})`} y="0" width={radiusPx} height={radiusPx} fill="black" filter={`url(#${softenId})`} />
              </mask>
            </defs>
          </svg>
        </div>

        {/* Lớp Corner Mask SVG */}
        <div className="absolute inset-0 w-full h-full pointer-events-none">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            style={{ position: 'absolute', inset: '0px', width: '100%', height: '100%' }}
          >
            <rect
              x="0"
              y="0"
              width="100%"
              height="100%"
              rx={radiusPx}
              ry={radiusPx}
              fill="none"
              stroke="rgba(255,255,255,0.6)"
              strokeWidth="0"
              mask={`url(#${cornerId})`}
            />
          </svg>
        </div>
      </div>

      {/* Lớp 4: Chrome Blur phụ trợ */}
      <div aria-hidden="true" className="glass-panel-chrome-blur" style={{ borderRadius: radiusPx }} />

      {/* Border Glow phản quang viền (nằm trên nền kính quang học nhưng nằm dưới nội dung children) */}
      {showBorderGlow && (
        <span className="border-glow" style={borderGlowStyle} aria-hidden="true">
          <span className="chat-border-glow-blob chat-card-blob-1" />
          <span className="chat-border-glow-blob chat-card-blob-2" />
        </span>
      )}

      {/* Lớp 5: Glass Content & Box Inset Shadow - Nằm trên Border Glow với z-10 */}
      <div className="relative z-10 w-full h-full min-w-0 flex-1 flex flex-col">
        <div
          className={cn('glass-panel-box w-full h-full min-w-0 flex-1', className)}
          style={{ borderRadius: radiusPx }}
        >
          {children}
        </div>
      </div>
    </>
  )

  return (
    <div
      className={cn('card-gradient-border-wrap', outerClasses, glassClassName)}
      style={wrapStyle}
      {...props}
    >
      <div
        className="glass-panel-container w-full h-full flex-1 flex flex-col"
        style={panelStyle}
      >
        {panelInner}
      </div>
    </div>
  )
}

export default Glass
