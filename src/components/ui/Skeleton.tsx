import { cn } from '../../utils/cn'

export interface SkeletonProps {
  className?: string
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-[var(--gathr-radius-md)] bg-white/8',
        className,
      )}
    />
  )
}
