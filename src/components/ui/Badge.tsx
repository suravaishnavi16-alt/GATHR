import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

export type BadgeVariant = 'neutral' | 'accent' | 'wine' | 'success' | 'warning'

export interface BadgeProps {
  variant?: BadgeVariant
  children: ReactNode
  className?: string
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-[var(--gathr-surface)]/25 text-[var(--gathr-text-secondary)] border-[var(--gathr-border-strong)]',
  accent: 'bg-[var(--gathr-crimson)]/15 text-[var(--gathr-rose)] border-[var(--gathr-crimson)]/40',
  wine: 'bg-[var(--gathr-wine)]/40 text-[#F4C2CF] border-[var(--gathr-magenta)]/45',
  success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  warning: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
}

export function Badge({ variant = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[var(--gathr-radius-sm)] border px-2 py-0.5 text-xs font-medium',
        variantClasses[variant],
        className,
      )}
    >
      {children}
    </span>
  )
}
