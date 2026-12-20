import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  description: string
  actions?: ReactNode
}

/**
 * Consistent editorial header for authenticated application pages.
 */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col justify-between gap-4 border-b border-[var(--gathr-border)] pb-6 sm:flex-row sm:items-end">
      <div className="space-y-1.5">
        <h1 className="font-[var(--gathr-font-display)] text-2xl font-bold tracking-tight text-[var(--gathr-text-primary)] sm:text-3xl">
          {title}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[var(--gathr-text-secondary)]">
          {description}
        </p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  )
}
