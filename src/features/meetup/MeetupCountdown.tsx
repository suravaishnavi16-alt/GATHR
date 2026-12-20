import { useEffect, useState } from 'react'
import { Clock } from 'lucide-react'
import { Badge } from '../../components/ui/Badge'

interface MeetupCountdownProps {
  label: string
  targetIso: string
  isCancelled?: boolean
}

function formatRemaining(targetMs: number, nowMs: number): {
  expired: boolean
  text: string
} {
  const diff = targetMs - nowMs
  if (diff <= 0) {
    return { expired: true, text: 'Started / Expired' }
  }

  const totalSeconds = Math.floor(diff / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (days > 0) {
    return { expired: false, text: `${days}d ${hours}h ${minutes}m` }
  }
  if (hours > 0) {
    return { expired: false, text: `${hours}h ${minutes}m ${seconds}s` }
  }
  return { expired: false, text: `${minutes}m ${seconds}s` }
}

export function MeetupCountdown({ label, targetIso, isCancelled = false }: MeetupCountdownProps) {
  const targetMs = new Date(targetIso).getTime()
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    if (isCancelled || Number.isNaN(targetMs)) return
    const timer = window.setInterval(() => {
      setNowMs(Date.now())
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isCancelled, targetMs])

  if (Number.isNaN(targetMs)) {
    return null
  }

  const localDisplay = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(new Date(targetMs))

  const remaining = formatRemaining(targetMs, nowMs)

  return (
    <div className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-4 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs text-[var(--gathr-text-muted)]">
          <Clock className="h-3.5 w-3.5 text-[#FF6B93]" />
          {label}
        </span>
        {isCancelled ? (
          <Badge variant="accent">Cancelled</Badge>
        ) : remaining.expired ? (
          <Badge variant="warning">Expired</Badge>
        ) : (
          <Badge variant="wine">{remaining.text} left</Badge>
        )}
      </div>
      <p className="text-sm font-semibold text-white">{localDisplay}</p>
    </div>
  )
}
