import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { GathrWordmark } from '../components/common/GathrWordmark'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col justify-between px-4 py-8 sm:px-6">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link to="/" aria-label="GATHR Home">
          <GathrWordmark />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--gathr-text-secondary)] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>
      </div>

      <div className="mx-auto my-8 w-full max-w-md">
        <div className="gathr-card-accent p-6 sm:p-8">
          <div className="space-y-1.5">
            <h1 className="font-[var(--gathr-font-display)] text-2xl font-bold text-white">
              {title}
            </h1>
            <p className="text-sm text-[var(--gathr-text-secondary)]">{subtitle}</p>
          </div>
          <div className="mt-6">{children}</div>
        </div>
      </div>

      <p className="text-center text-xs text-[var(--gathr-text-muted)]">
        GATHR — Every connection starts with your choice.
      </p>
    </div>
  )
}
