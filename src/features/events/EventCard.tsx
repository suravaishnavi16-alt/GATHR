import { Link } from 'react-router-dom'
import { ArrowRight, Calendar, Eye, MapPin, Users } from 'lucide-react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { formatEventDateTime } from '../../utils/date'
import type { EventWithStats } from './eventTypes'

interface EventCardProps {
  event: EventWithStats
}

export function EventCard({ event }: EventCardProps) {
  return (
    <article className="gathr-card flex flex-col overflow-hidden transition-colors hover:border-[#C3073F]/45">
      {/* Event image or editorial fallback */}
      <div className="relative h-40 w-full overflow-hidden border-b border-[var(--gathr-border)] bg-gradient-to-br from-[#2C1620] via-[#1F1F23] to-[#26262B]">
        {event.image_url ? (
          <img
            src={event.image_url}
            alt={event.title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-end justify-between p-4">
            <span className="font-[var(--gathr-font-display)] text-xs font-semibold uppercase tracking-[0.18em] text-[#FF6B93]/80">
              {event.category}
            </span>
          </div>
        )}
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <Badge variant="wine">{event.category}</Badge>
          {event.is_featured && <Badge variant="accent">Featured</Badge>}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
        <div className="space-y-2.5">
          <h3 className="font-[var(--gathr-font-display)] text-lg font-semibold leading-snug text-white">
            {event.title}
          </h3>

          <div className="space-y-1.5 text-xs text-[var(--gathr-text-secondary)]">
            <p className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#FF6B93]" />
              <span>{formatEventDateTime(event.starts_at)}</span>
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FF6B93]" />
              <span className="truncate">
                {event.venue}
                {event.city ? `, ${event.city}` : ''}
              </span>
            </p>
          </div>
        </div>

        <div className="space-y-3 border-t border-[var(--gathr-border)] pt-3">
          {(event.participant_count !== null || event.discoverable_count !== null) && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--gathr-text-muted)]">
              {event.participant_count !== null && (
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {event.participant_count} registered
                </span>
              )}
              {event.discoverable_count !== null && (
                <span className="inline-flex items-center gap-1 text-[#FF85A6]">
                  <Eye className="h-3.5 w-3.5" />
                  {event.discoverable_count} GATHR-discoverable
                </span>
              )}
            </div>
          )}

          <Link to={`/events/${event.id}`} className="block">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              View Details
            </Button>
          </Link>
        </div>
      </div>
    </article>
  )
}
