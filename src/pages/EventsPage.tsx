import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertCircle, Calendar, RotateCcw, Search } from 'lucide-react'
import { EmptyState } from '../components/common/EmptyState'
import { PageHeader } from '../components/common/PageHeader'
import { Button } from '../components/ui/Button'
import { Skeleton } from '../components/ui/Skeleton'
import { EventCard } from '../features/events/EventCard'
import { getEvents } from '../features/events/eventService'
import {
  EVENT_CATEGORIES,
  type DateFilterOption,
  type EventCategory,
} from '../features/events/eventTypes'
import { cn } from '../utils/cn'

export function EventsPage() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<EventCategory | 'all'>('all')
  const [dateRange, setDateRange] = useState<DateFilterOption>('all')
  const [location, setLocation] = useState('all')

  const {
    data: events = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['events', { search, category, dateRange, location }],
    queryFn: () => getEvents({ search, category, dateRange, location }),
  })

  // Also fetch unfiltered list once to populate city options cleanly
  const { data: allEvents = [] } = useQuery({
    queryKey: ['events', 'cities'],
    queryFn: () => getEvents(),
    staleTime: 1000 * 60 * 5,
  })

  const availableLocations = useMemo(() => {
    const cities = new Set<string>()
    for (const ev of allEvents) {
      if (ev.city.trim()) cities.add(ev.city.trim())
    }
    return Array.from(cities).sort((a, b) => a.localeCompare(b))
  }, [allEvents])

  const featuredEvents = useMemo(() => events.filter((ev) => ev.is_featured), [events])
  const upcomingEvents = useMemo(() => events, [events])

  const hasActiveFilters =
    search.trim().length > 0 || category !== 'all' || dateRange !== 'all' || location !== 'all'

  const resetFilters = () => {
    setSearch('')
    setCategory('all')
    setDateRange('all')
    setLocation('all')
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Discover Events"
        description="Find student events worth showing up for. Joining an event keeps your profile private unless you choose to opt in."
      />

      {/* Search & Filters */}
      <section className="gathr-card p-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--gathr-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, organiser, or venue..."
              aria-label="Search events"
              className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] pl-9 pr-3.5 text-sm text-white placeholder:text-[var(--gathr-text-muted)] focus:border-[#C3073F]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateFilterOption)}
              aria-label="Filter by date"
              className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white focus:border-[#C3073F]"
            >
              <option value="all">All dates</option>
              <option value="today">Today</option>
              <option value="this_week">This week</option>
              <option value="this_month">This month</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              aria-label="Filter by location"
              className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white focus:border-[#C3073F]"
            >
              <option value="all">All locations</option>
              {availableLocations.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={cn(
              'rounded-[var(--gathr-radius-md)] border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              category === 'all'
                ? 'border-[#C3073F] bg-[#6F2232]/45 text-white'
                : 'border-[var(--gathr-border)] bg-[#1F1F23] text-[var(--gathr-text-secondary)] hover:text-white',
            )}
          >
            All Categories
          </button>
          {EVENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                'rounded-[var(--gathr-radius-md)] border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                category === cat
                  ? 'border-[#C3073F] bg-[#6F2232]/45 text-white'
                  : 'border-[var(--gathr-border)] bg-[#1F1F23] text-[var(--gathr-text-secondary)] hover:text-white',
              )}
            >
              {cat}
            </button>
          ))}

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={resetFilters}
            >
              Clear filters
            </Button>
          )}
        </div>
      </section>

      {isError && (
        <div
          role="alert"
          className="gathr-card flex items-center justify-between gap-4 border-[#C3073F]/50 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 text-[#FF6B93]" />
            <div>
              <p className="text-sm font-semibold text-white">Failed to load events</p>
              <p className="text-xs text-[var(--gathr-text-secondary)]">
                {error instanceof Error ? error.message : 'Unable to fetch events from Supabase.'}
              </p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title="No matching events"
          description={
            hasActiveFilters
              ? 'Try clearing or adjusting your search, category, date, or location filters.'
              : 'No events are currently published in your database.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={resetFilters}>
                Reset Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-10">
          {featuredEvents.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-[var(--gathr-font-display)] text-xl font-semibold text-white">
                Featured Events
              </h2>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {featuredEvents.map((ev) => (
                  <EventCard key={`featured-${ev.id}`} event={ev} />
                ))}
              </div>
            </section>
          )}

          <section className="space-y-4">
            <h2 className="font-[var(--gathr-font-display)] text-xl font-semibold text-white">
              Upcoming Events
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {upcomingEvents.map((ev) => (
                <EventCard key={ev.id} event={ev} />
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
