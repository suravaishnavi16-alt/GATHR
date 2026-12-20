import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '../../utils/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'gathr-gradient-primary text-white border border-transparent hover:brightness-110 shadow-[var(--gathr-shadow-accent)]',
  secondary:
    'bg-[var(--gathr-bg-elevated)] text-[var(--gathr-text-primary)] border border-[var(--gathr-border-strong)] hover:bg-[#2E2E34]',
  outline:
    'bg-transparent text-[var(--gathr-text-primary)] border border-[var(--gathr-border-strong)] hover:border-[var(--gathr-crimson)] hover:bg-[var(--gathr-wine)]/20',
  ghost:
    'bg-transparent text-[var(--gathr-text-secondary)] border border-transparent hover:text-[var(--gathr-text-primary)] hover:bg-white/5',
  danger:
    'bg-[var(--gathr-wine)] text-white border border-[var(--gathr-crimson)]/60 hover:bg-[var(--gathr-magenta)]',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-[var(--gathr-radius-sm)]',
  md: 'h-10 px-4 text-sm gap-2 rounded-[var(--gathr-radius-md)]',
  lg: 'h-11 px-6 text-base gap-2.5 rounded-[var(--gathr-radius-md)]',
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  className,
  disabled,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : leftIcon}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </button>
  )
}
