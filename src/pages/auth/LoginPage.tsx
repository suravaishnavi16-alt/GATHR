import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { loginSchema, type LoginFormValues } from '../../features/auth/authSchemas'
import { signInWithEmail } from '../../features/auth/authService'
import { useAuth } from '../../features/auth/useAuth'
import { useToast } from '../../features/notifications/ToastProvider'
import { AuthLayout } from '../../layouts/AuthLayout'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { notify } = useToast()
  const { refreshProfile, isSupabaseReady } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null)
    try {
      await signInWithEmail(values.email, values.password)
      const profile = await refreshProfile()
      notify({
        variant: 'success',
        title: 'Signed in',
        description: 'Welcome back to GATHR.',
      })

      const redirectFrom = (location.state as { from?: { pathname?: string } } | null)?.from
        ?.pathname

      if (!profile?.onboarding_completed) {
        navigate('/onboarding', { replace: true })
        return
      }

      navigate(redirectFrom && redirectFrom !== '/login' ? redirectFrom : '/dashboard', {
        replace: true,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to sign in.'
      setServerError(message)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to access your events, connections, and circles."
    >
      {!isSupabaseReady && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-[var(--gathr-radius-md)] border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Supabase credentials are not configured in <code>.env.local</code>. Add{' '}
            <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to enable
            authentication.
          </span>
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-[var(--gathr-radius-md)] border border-[#C3073F]/50 bg-[#6F2232]/25 p-3 text-xs text-[#FF85A6]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@university.edu"
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="space-y-1.5">
          <PasswordInput
            label="Password"
            autoComplete="current-password"
            placeholder="Enter your password"
            error={errors.password?.message}
            {...register('password')}
          />
          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-xs text-[var(--gathr-text-secondary)] hover:text-[#FF6B93]"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button type="submit" variant="primary" className="w-full" isLoading={isSubmitting}>
          Sign In
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--gathr-text-secondary)]">
        New to GATHR?{' '}
        <Link to="/signup" className="font-medium text-[#FF6B93] hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}
