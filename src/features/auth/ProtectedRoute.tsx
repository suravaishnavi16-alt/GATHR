import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Skeleton } from '../../components/ui/Skeleton'
import { useAuth } from './useAuth'

function AuthLoadingScreen() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center gap-4 px-4">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  )
}

interface ProtectedRouteProps {
  requireOnboarding?: boolean
}

export function ProtectedRoute({ requireOnboarding = true }: ProtectedRouteProps) {
  const { isAuthenticated, isOnboarded, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <AuthLoadingScreen />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (requireOnboarding && !isOnboarded && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />
  }

  return <Outlet />
}

export function PublicOnlyRoute() {
  const { isAuthenticated, isOnboarded, isLoading } = useAuth()

  if (isLoading) {
    return <AuthLoadingScreen />
  }

  if (isAuthenticated) {
    return <Navigate to={isOnboarded ? '/dashboard' : '/onboarding'} replace />
  }

  return <Outlet />
}
