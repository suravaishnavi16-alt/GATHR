import { CheckCircle2, MapPin, Users } from 'lucide-react'

interface GroupReadinessCardProps {
  acceptedCount: number
  capacity: number
  meetupConfirmedCount: number
  arrivedCount: number
  vacancyCount: number
}

function safePercent(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0
  return Math.min(100, Math.round((numerator / denominator) * 100))
}

export function GroupReadinessCard({
  acceptedCount,
  capacity,
  meetupConfirmedCount,
  arrivedCount,
  vacancyCount,
}: GroupReadinessCardProps) {
  const capacityPct = safePercent(acceptedCount, capacity)
  const meetupReadinessPct = safePercent(meetupConfirmedCount, acceptedCount)
  const arrivalProgressPct = safePercent(arrivedCount, acceptedCount)

  return (
    <section className="gathr-card p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-white">Group Readiness</h2>
        <span className="text-xs text-[var(--gathr-text-muted)]">
          Calculated from accepted members only
        </span>
      </div>

      {/* Independent Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] text-[var(--gathr-text-muted)]">
            <Users className="h-3.5 w-3.5 text-[#FF6B93]" />
            Accepted
          </p>
          <p className="mt-1 text-xl font-bold text-white">{acceptedCount}</p>
        </div>

        <div className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5">
          <p className="text-[11px] text-[var(--gathr-text-muted)]">Capacity</p>
          <p className="mt-1 text-xl font-bold text-white">{capacity}</p>
        </div>

        <div className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5">
          <p className="text-[11px] text-[var(--gathr-text-muted)]">Vacancies</p>
          <p className="mt-1 text-xl font-bold text-white">{vacancyCount}</p>
        </div>

        <div className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] text-[var(--gathr-text-muted)]">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Meetup Confirmed
          </p>
          <p className="mt-1 text-xl font-bold text-white">{meetupConfirmedCount}</p>
        </div>

        <div className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] text-[var(--gathr-text-muted)]">
            <MapPin className="h-3.5 w-3.5 text-[#FF6B93]" />
            Arrived
          </p>
          <p className="mt-1 text-xl font-bold text-white">{arrivedCount}</p>
        </div>
      </div>

      {/* Three Independent Progress Bars */}
      <div className="grid gap-4 border-t border-[var(--gathr-border)] pt-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--gathr-text-secondary)]">Group Capacity</span>
            <span className="font-semibold text-white">
              {acceptedCount}/{capacity} ({capacityPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#950740] transition-all"
              style={{ width: `${capacityPct}%` }}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--gathr-text-secondary)]">Meetup Readiness</span>
            <span className="font-semibold text-white">
              {meetupConfirmedCount}/{acceptedCount} ({meetupReadinessPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${meetupReadinessPct}%` }}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--gathr-text-secondary)]">Arrival Progress</span>
            <span className="font-semibold text-white">
              {arrivedCount}/{acceptedCount} ({arrivalProgressPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#C3073F] transition-all"
              style={{ width: `${arrivalProgressPct}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
