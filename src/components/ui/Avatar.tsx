import { cn } from '../../utils/cn'

export type AvatarSize = 'sm' | 'md' | 'lg'

export interface AvatarProps {
  src?: string | null
  name: string
  size?: AvatarSize
  className?: string
}

const sizeClasses: Record<AvatarSize, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase()
}

export function Avatar({ src, name, size = 'md', className }: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn(
          'rounded-full object-cover border border-white/15 bg-[#26262B]',
          sizeClasses[size],
          className,
        )}
      />
    )
  }

  return (
    <div
      aria-label={name}
      className={cn(
        'inline-flex items-center justify-center rounded-full font-semibold text-white bg-gradient-to-br from-[#6F2232] to-[#950740] border border-white/15 select-none',
        sizeClasses[size],
        className,
      )}
    >
      {getInitials(name)}
    </div>
  )
}
