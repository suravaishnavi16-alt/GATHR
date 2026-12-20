import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  UserCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react'
import { GathrWordmark } from '../components/common/GathrWordmark'
import { Avatar } from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'
import { useAuth } from '../features/auth/useAuth'
import { useConnectionsRealtime } from '../features/connections/useConnectionsRealtime'
import { NotificationBell } from '../features/notifications/NotificationBell'
import { useToast } from '../features/notifications/ToastProvider'
import { cn } from '../utils/cn'

const primaryNavItems = [
  { to: '/dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { to: '/events', label: 'Events', shortLabel: 'Events', icon: Calendar },
  { to: '/discover', label: 'Discover', shortLabel: 'Discover', icon: Compass },
  { to: '/connections', label: 'Connections', shortLabel: 'Connect', icon: UserCheck },
  { to: '/chat', label: 'Messages', shortLabel: 'Chat', icon: MessageSquare },
  { to: '/groups', label: 'Groups', shortLabel: 'Groups', icon: Users },
  { to: '/experiences', label: 'Experiences', shortLabel: 'Stories', icon: BookOpen },
  { to: '/portfolio', label: 'Portfolio', shortLabel: 'Portfolio', icon: Award },
]

const mobileBottomNavItems = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/events', label: 'Events', icon: Calendar },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/chat', label: 'Chat', icon: MessageSquare },
  { to: '/groups', label: 'Groups', icon: Users },
]

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { profile, user, logout } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()

  useConnectionsRealtime(user?.id)

  const displayName = profile?.display_name ?? user?.email ?? 'Member'

  const handleLogout = async () => {
    try {
      await logout()
      notify({ variant: 'info', title: 'Signed out' })
      navigate('/', { replace: true })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to sign out.'
      notify({ variant: 'error', title: 'Sign out failed', description: message })
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-[var(--gathr-border)] bg-[#1A1A1D]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[var(--gathr-container-max)] items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/dashboard" aria-label="GATHR Dashboard" className="shrink-0">
            <GathrWordmark />
          </Link>

          {/* Desktop & Laptop Navigation (1024px+) */}
          <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
            {primaryNavItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'inline-flex items-center gap-1.5 rounded-[var(--gathr-radius-md)] px-2.5 py-2 text-xs font-medium transition-colors xl:px-3 xl:text-sm',
                    isActive
                      ? 'bg-[var(--gathr-wine)]/40 text-white border border-[var(--gathr-crimson)]/45'
                      : 'text-[var(--gathr-text-secondary)] hover:bg-white/5 hover:text-white border border-transparent',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Desktop Utility Controls */}
          <div className="hidden items-center gap-2 lg:flex shrink-0">
            {user?.id && <NotificationBell userId={user.id} />}
            <Link
              to="/settings"
              aria-label="Privacy and account settings"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[var(--gathr-bg-elevated)] text-[var(--gathr-text-secondary)] hover:border-white/25 hover:text-white"
            >
              <Settings className="h-4 w-4" />
            </Link>
            <Link
              to="/profile"
              aria-label="Your profile"
              className="flex h-10 items-center gap-2 rounded-[var(--gathr-radius-md)] px-2 text-sm text-[var(--gathr-text-secondary)] hover:bg-white/5 hover:text-white"
            >
              <Avatar name={displayName} src={profile?.avatar_url} size="sm" />
              <span className="hidden max-w-[100px] truncate xl:inline">{displayName}</span>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<LogOut className="h-4 w-4" />}
              onClick={() => void handleLogout()}
            >
              Sign Out
            </Button>
          </div>

          {/* Mobile & Tablet Controls (<1024px) */}
          <div className="flex items-center gap-2 lg:hidden">
            {user?.id && <NotificationBell userId={user.id} />}
            <Link
              to="/profile"
              aria-label="Your profile"
              className="hidden sm:inline-flex h-10 items-center gap-2 rounded-[var(--gathr-radius-md)] px-1.5"
            >
              <Avatar name={displayName} src={profile?.avatar_url} size="sm" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] text-[var(--gathr-text-secondary)] hover:bg-white/5 hover:text-white cursor-pointer"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Collapsible Drawer */}
        {mobileOpen && (
          <nav
            aria-label="Secondary"
            className="border-t border-[var(--gathr-border)] bg-[var(--gathr-bg)] px-4 py-3 lg:hidden max-h-[calc(100dvh-4rem)] overflow-y-auto"
          >
            <div className="grid gap-1 sm:grid-cols-2">
              {primaryNavItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex min-h-[44px] items-center gap-2.5 rounded-[var(--gathr-radius-md)] px-3.5 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-[var(--gathr-wine)]/40 text-white border border-[var(--gathr-crimson)]/45'
                        : 'text-[var(--gathr-text-secondary)] hover:bg-white/5 hover:text-white border border-transparent',
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>

            <div className="mt-3 grid gap-1 border-t border-[var(--gathr-border)] pt-3 sm:grid-cols-2">
              <NavLink
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[var(--gathr-radius-md)] px-3.5 py-2 text-sm font-medium text-[var(--gathr-text-secondary)] hover:bg-white/5 hover:text-white"
              >
                <UserCog className="h-4 w-4" aria-hidden="true" />
                <span>Edit Profile</span>
              </NavLink>
              <NavLink
                to="/notifications"
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[var(--gathr-radius-md)] px-3.5 py-2 text-sm font-medium text-[var(--gathr-text-secondary)] hover:bg-white/5 hover:text-white"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                <span>Notifications</span>
              </NavLink>
              <NavLink
                to="/settings"
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[var(--gathr-radius-md)] px-3.5 py-2 text-sm font-medium text-[var(--gathr-text-secondary)] hover:bg-white/5 hover:text-white"
              >
                <Settings className="h-4 w-4" aria-hidden="true" />
                <span>Privacy &amp; Settings</span>
              </NavLink>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false)
                  void handleLogout()
                }}
                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[var(--gathr-radius-md)] px-3.5 py-2 text-left text-sm font-medium text-[var(--gathr-rose)] hover:bg-white/5 cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-[var(--gathr-container-max)] flex-1 px-4 py-6 pb-24 sm:px-6 md:py-8 md:pb-8">
        <Outlet />
      </main>

      <footer className="hidden border-t border-[var(--gathr-border)] py-6 text-center text-xs text-[var(--gathr-text-muted)] md:block">
        GATHR — Connect willingly. Participate confidently. Grow through experiences.
      </footer>

      {/* Mobile Bottom Navigation Bar (<768px) */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--gathr-border)] bg-[#1A1A1D]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid grid-cols-5">
          {mobileBottomNavItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors',
                  isActive ? 'text-[var(--gathr-rose)]' : 'text-[var(--gathr-text-muted)] hover:text-white',
                )
              }
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
