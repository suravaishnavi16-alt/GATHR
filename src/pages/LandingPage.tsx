import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  Calendar,
  Compass,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react'
import { GathrWordmark } from '../components/common/GathrWordmark'
import { NetworkOrbitalVisual } from '../components/common/NetworkOrbitalVisual'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { useAuth } from '../features/auth/useAuth'

const howItWorksSteps = [
  {
    step: '01',
    title: 'Choose an event',
    description:
      'Browse campus hackathons, workshops, cultural nights, and student meetups grounded in real schedules.',
  },
  {
    step: '02',
    title: 'Set your visibility',
    description:
      'Joining an event keeps you private by default. Opt in to discovery only for the events you choose.',
  },
  {
    step: '03',
    title: 'Connect & form circles',
    description:
      'Send intentional connection requests or join purpose-based groups—two separate choices, always in your control.',
  },
  {
    step: '04',
    title: 'Coordinate & reflect',
    description:
      'Track arrival readiness with your group, meet up with confidence, and share post-event experiences.',
  },
]

export function LandingPage() {
  const { isAuthenticated, isOnboarded } = useAuth()

  const primaryCtaTarget = isAuthenticated ? (isOnboarded ? '/dashboard' : '/onboarding') : '/signup'

  return (
    <div className="min-h-screen bg-[#1A1A1D] text-[var(--gathr-text-primary)]">
      {/* Top Editorial Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--gathr-border)] bg-[#1A1A1D]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[var(--gathr-container-max)] items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="GATHR Home">
            <GathrWordmark />
          </Link>

          <nav aria-label="Landing" className="hidden items-center gap-6 text-sm md:flex">
            <a
              href="#how-it-works"
              className="text-[var(--gathr-text-secondary)] transition-colors hover:text-white"
            >
              How It Works
            </a>
            <a
              href="#discover-events"
              className="text-[var(--gathr-text-secondary)] transition-colors hover:text-white"
            >
              Events
            </a>
            <a
              href="#find-your-people"
              className="text-[var(--gathr-text-secondary)] transition-colors hover:text-white"
            >
              Connections
            </a>
            <a
              href="#form-your-circle"
              className="text-[var(--gathr-text-secondary)] transition-colors hover:text-white"
            >
              Circles
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link to={primaryCtaTarget}>
                <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  {isOnboarded ? 'Open Dashboard' : 'Finish Setup'}
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button variant="primary" size="sm">
                    Explore GATHR
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* 1. Hero */}
        <section className="relative overflow-hidden border-b border-[var(--gathr-border)]">
          <div className="mx-auto grid max-w-[var(--gathr-container-max)] items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
            <div className="space-y-6 lg:col-span-7 animate-gathr-enter">
              <Badge variant="wine">
                <Sparkles className="h-3 w-3" />
                Event-Centred Student Collaboration
              </Badge>

              <h1 className="font-[var(--gathr-font-display)] text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Your People. Your Events.{' '}
                <span className="bg-gradient-to-r from-[#FF6B93] via-[#C3073F] to-[#950740] bg-clip-text text-transparent">
                  Your Experiences.
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[var(--gathr-text-secondary)] sm:text-lg">
                Discover events, connect with like-minded people and experience more together. Every
                connection starts with your choice.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link to={primaryCtaTarget}>
                  <Button variant="primary" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Explore GATHR
                  </Button>
                </Link>
                <a href="#how-it-works">
                  <Button variant="outline" size="lg">
                    How It Works
                  </Button>
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 text-xs text-[var(--gathr-text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-[#FF6B93]" />
                  Private by default
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#FF6B93]" />
                  Event-scoped discovery
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-[#FF6B93]" />
                  Separate connections &amp; groups
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 animate-gathr-enter-delay-1">
              <NetworkOrbitalVisual />
            </div>
          </div>
        </section>

        {/* 2. How GATHR Works */}
        <section
          id="how-it-works"
          className="mx-auto max-w-[var(--gathr-container-max)] px-4 py-20 sm:px-6"
        >
          <div className="max-w-2xl space-y-3">
            <Badge variant="accent">How GATHR Works</Badge>
            <h2 className="font-[var(--gathr-font-display)] text-2xl font-bold tracking-tight text-white sm:text-4xl">
              Built around consent, context, and real participation.
            </h2>
            <p className="text-sm leading-relaxed text-[var(--gathr-text-secondary)] sm:text-base">
              GATHR is not a noisy social feed. Every interaction happens inside the context of an
              event you care about.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {howItWorksSteps.map((item) => (
              <div key={item.step} className="gathr-card p-6 space-y-3">
                <span className="font-mono text-xs font-semibold tracking-widest text-[#FF6B93]">
                  {item.step}
                </span>
                <h3 className="text-base font-semibold text-white">{item.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--gathr-text-secondary)]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Discover Events & 4. Find Your People */}
        <section
          id="discover-events"
          className="border-y border-[var(--gathr-border)] bg-[#222226]/55"
        >
          <div className="mx-auto grid max-w-[var(--gathr-container-max)] gap-6 px-4 py-20 sm:px-6 lg:grid-cols-2">
            <div className="gathr-card p-8 space-y-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--gathr-radius-md)] bg-[#6F2232]/35 text-[#FF6B93] border border-[#C3073F]/35">
                <Calendar className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#FF6B93]">
                Discover Events
              </p>
              <h3 className="font-[var(--gathr-font-display)] text-2xl font-bold text-white">
                Find experiences worth showing up for.
              </h3>
              <p className="text-sm leading-relaxed text-[var(--gathr-text-secondary)]">
                Explore hackathons, design jams, research symposia, and student-led sessions.
                Register with a single click—your profile stays hidden unless you explicitly opt in
                to be discoverable for that event.
              </p>
            </div>

            <div id="find-your-people" className="gathr-card p-8 space-y-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--gathr-radius-md)] bg-[#6F2232]/35 text-[#FF6B93] border border-[#C3073F]/35">
                <Compass className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#FF6B93]">
                Find Your People
              </p>
              <h3 className="font-[var(--gathr-font-display)] text-2xl font-bold text-white">
                Transparent recommendations, never black-box matching.
              </h3>
              <p className="text-sm leading-relaxed text-[var(--gathr-text-secondary)]">
                When you opt in to discovery at an event, GATHR suggests compatible attendees and
                clearly explains why—shared skills, languages, or participation goals. Personal
                contact details remain private.
              </p>
            </div>
          </div>
        </section>

        {/* 5. Form Your Circle & 6. Coordinate Your Experience */}
        <section
          id="form-your-circle"
          className="mx-auto max-w-[var(--gathr-container-max)] px-4 py-20 sm:px-6"
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="gathr-card p-8 space-y-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--gathr-radius-md)] bg-[#6F2232]/35 text-[#FF6B93] border border-[#C3073F]/35">
                <Users className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#FF6B93]">
                Form Your Circle
              </p>
              <h3 className="font-[var(--gathr-font-display)] text-2xl font-bold text-white">
                Purpose-based groups with clear boundaries.
              </h3>
              <p className="text-sm leading-relaxed text-[var(--gathr-text-secondary)]">
                Need a 4-person hackathon team or a study group for a workshop? Create or request
                to join a group independently of personal connections. Accepting a connection never
                adds you to a group automatically.
              </p>
            </div>

            <div className="gathr-card p-8 space-y-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--gathr-radius-md)] bg-[#6F2232]/35 text-[#FF6B93] border border-[#C3073F]/35">
                <MapPin className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#FF6B93]">
                Coordinate Your Experience
              </p>
              <h3 className="font-[var(--gathr-font-display)] text-2xl font-bold text-white">
                Arrive together without the group-chat chaos.
              </h3>
              <p className="text-sm leading-relaxed text-[var(--gathr-text-secondary)]">
                Share self-reported arrival status and readiness updates with your event circle so
                nobody is left waiting outside the venue. Leave, disconnect, block, or report at any
                time.
              </p>
            </div>
          </div>
        </section>

        {/* 7. Share Achievements and Memories */}
        <section className="border-y border-[var(--gathr-border)] bg-[#222226]/55">
          <div className="mx-auto max-w-[var(--gathr-container-max)] px-4 py-20 sm:px-6">
            <div className="gathr-card-accent grid items-center gap-8 p-8 sm:p-10 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-8">
                <Badge variant="wine">
                  <Award className="h-3 w-3" />
                  Share Achievements &amp; Memories
                </Badge>
                <h2 className="font-[var(--gathr-font-display)] text-2xl font-bold text-white sm:text-3xl">
                  Honest reflections and earned milestones.
                </h2>
                <p className="text-sm leading-relaxed text-[var(--gathr-text-secondary)] sm:text-base">
                  After participating, capture takeaways, post event reviews, and record your
                  milestones. GATHR clearly distinguishes self-reported experiences from verified
                  organiser achievements.
                </p>
              </div>
              <div className="flex flex-col gap-2.5 text-xs text-[var(--gathr-text-secondary)] lg:col-span-4">
                <div className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1A1A1D]/80 p-3.5">
                  <span className="font-semibold text-white">Self-Reported</span> — Personal
                  reflections &amp; arrival check-ins
                </div>
                <div className="rounded-[var(--gathr-radius-md)] border border-[#C3073F]/35 bg-[#6F2232]/20 p-3.5">
                  <span className="font-semibold text-[#FF6B93]">Verified</span> — Only when
                  confirmed by an authorised mechanism
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 8. Final CTA */}
        <section className="mx-auto max-w-[var(--gathr-container-max)] px-4 py-20 sm:px-6">
          <div className="gathr-card relative overflow-hidden p-8 text-center sm:p-14">
            <div className="mx-auto max-w-2xl space-y-5">
              <h2 className="font-[var(--gathr-font-display)] text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Connect willingly. Participate confidently.
              </h2>
              <p className="text-sm leading-relaxed text-[var(--gathr-text-secondary)] sm:text-base">
                Create your GATHR profile, configure your privacy defaults, and step into your next
                event on your own terms.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link to={primaryCtaTarget}>
                  <Button variant="primary" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Explore GATHR
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="secondary" size="lg">
                    Sign In
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 9. Footer */}
      <footer className="border-t border-[var(--gathr-border)] py-10">
        <div className="mx-auto flex max-w-[var(--gathr-container-max)] flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--gathr-text-muted)] sm:flex-row sm:px-6">
          <GathrWordmark size="sm" />
          <p>Connect willingly. Participate confidently. Grow through experiences.</p>
          <div className="flex items-center gap-4">
            <a href="#how-it-works" className="hover:text-white">
              How It Works
            </a>
            <Link to="/login" className="hover:text-white">
              Sign In
            </Link>
            <Link to="/signup" className="hover:text-white">
              Get Started
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
