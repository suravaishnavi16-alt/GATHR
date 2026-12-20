import { cn } from '../../utils/cn'

interface GathrWordmarkProps {
  className?: string
  size?: 'sm' | 'md'
}

export function GathrWordmark({ className, size = 'md' }: GathrWordmarkProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'relative flex items-center justify-center rounded-[var(--gathr-radius-md)] border border-[#C3073F]/45 bg-gradient-to-br from-[#6F2232] via-[#950740] to-[#C3073F] shadow-[var(--gathr-shadow-accent)]',
          size === 'sm' ? 'h-7 w-7' : 'h-8 w-8',
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 text-white" fill="none">
          <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="1.75" opacity="0.85" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
          <circle cx="17.5" cy="7.5" r="1.5" fill="#F5F5F7" />
        </svg>
      </span>
      <span
        className={cn(
          'font-[var(--gathr-font-display)] font-bold tracking-[0.14em] text-[var(--gathr-text-primary)]',
          size === 'sm' ? 'text-base' : 'text-lg',
        )}
      >
        GATHR
      </span>
    </span>
  )
}
