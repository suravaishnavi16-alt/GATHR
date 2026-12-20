import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button } from '../components/ui/Button'

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="gathr-card max-w-md p-8 text-center space-y-4">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#FF6B93]">404</p>
        <h1 className="font-[var(--gathr-font-display)] text-2xl font-bold text-[var(--gathr-text-primary)]">
          Page not found
        </h1>
        <p className="text-sm text-[var(--gathr-text-secondary)]">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="pt-2">
          <Link to="/">
            <Button variant="primary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Return Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
