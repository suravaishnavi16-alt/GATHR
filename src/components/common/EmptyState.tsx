import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

export interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'gathr-card flex flex-col items-center justify-center px-6 py-12 text-center',
        className,
      )}
    >
      {icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#6F2232]/25 text-[#FF6B93] border border-[#C3073F]/25">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-[var(--gathr-text-primary)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[var(--gathr-text-secondary)]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
