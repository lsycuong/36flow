/**
 * SilverButton - GetLayers Standard Button Component
 * Simplified clean button skin (100% matching ok/pricing.html)
 */

'use client'

import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/utils/className'

export interface SilverButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  className?: string
  variantColor?: 'silver' | 'gold' | 'emerald' | 'cyan' | 'purple' | 'custom'
}

export function SilverButton({
  children,
  className,
  variantColor = 'silver',
  ...props
}: SilverButtonProps) {
  return (
    <button
      className={cn(
        'btn btn-silver group relative flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-white transition-all duration-300 select-none cursor-pointer',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export const MetallicButton = SilverButton
export default SilverButton
