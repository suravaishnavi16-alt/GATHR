import { Link } from 'react-router-dom'
import { ArrowRight, Calendar, ShieldCheck, Users } from 'lucide-react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { useToast } from '../features/notifications/ToastProvider'

export function HomePage() {
  const { notify } = useToast()

  return (
    <div className="space-y-12">
      <section className="gathr-card-accent relative overflow-hidden p-8 sm:p-12">
        <div className="max-w-2xl space-y-5">
          <Badge variant="wine">Foundation Ready</Badge>
          <h1 className="font-[var(--gathr-font-display)] text-3xl font-bold tracking-tight text-[var(--gathr-text-primary)] sm:text-5xl">
            Connect willingly. Participate confidently.
          </h1>
          <p className="text-base leading-relaxed text-[var(--gathr-text-secondary)] sm:text-lg">
            GATHR is a student-focused, event-centred connection and collaboration platform.
            Discover events, control your visibility, form purpose-based groups, and grow through
            shared experiences.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link to="/events">
              <Button variant="primary" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Explore Events
              </Button>
            </Link>
            <Button
              variant="outline"
              size="lg"
              onClick={() =>
                notify({
                  variant: 'success',
                  title: 'GATHR foundation active',
                  description: 'Theme tokens, routing, and notification system are working.',
                })
              }
            >
              Test Notification
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="gathr-card p-6 space-y-2.5">
          <ShieldCheck className="h-5 w-5 text-[#FF6B93]" />
          <h2 className="text-base font-semibold text-[var(--gathr-text-primary)]">
            Consent-First Discovery
          </h2>
          <p className="text-sm text-[var(--gathr-text-secondary)]">
            Joining an event never exposes your profile automatically. You decide when and where
            you are discoverable.
          </p>
        </div>

        <div className="gathr-card p-6 space-y-2.5">
          <Users className="h-5 w-5 text-[#FF6B93]" />
          <h2 className="text-base font-semibold text-[var(--gathr-text-primary)]">
            Purpose-Based Groups
          </h2>
          <p className="text-sm text-[var(--gathr-text-secondary)]">
            Connections and group memberships stay separate, giving you full control over how you
            collaborate.
          </p>
        </div>

        <div className="gathr-card p-6 space-y-2.5">
          <Calendar className="h-5 w-5 text-[#FF6B93]" />
          <h2 className="text-base font-semibold text-[var(--gathr-text-primary)]">
            Event-Centred Context
          </h2>
          <p className="text-sm text-[var(--gathr-text-secondary)]">
            Every recommendation, meetup check-in, and experience is grounded in real event
            participation.
          </p>
        </div>
      </section>
    </div>
  )
}
