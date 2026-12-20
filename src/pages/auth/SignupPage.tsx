import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { signupSchema, type SignupFormValues } from '../../features/auth/authSchemas'
import { signUpWithEmail } from '../../features/auth/authService'
import { useAuth } from '../../features/auth/useAuth'
import { useToast } from '../../features/notifications/ToastProvider'
import { AuthLayout } from '../../layouts/AuthLayout'

export function SignupPage() {
  const navigate = useNavigate()
  const { notify } = useToast()
  const { isSupabaseReady } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { email: '', password: '', confirmPassword: '' },
  })

  const onSubmit = async (values: SignupFormValues) => {
    setServerError(null)
    try {
      const result = await signUpWithEmail(values.email, values.password)
      if (result.requiresEmailConfirmation) {
        setConfirmationEmail(values.email)
        notify({
          variant: 'info',
          title: 'Confirm your email',
          description: 'Check your inbox to verify your account before signing in.',
        })
        return
      }

      notify({
        variant: 'success',
        title: 'Account created',
        description: 'Complete your profile and privacy preferences.',
      })
      navigate('/onboarding', { replace: true })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to create account.'
      setServerError(message)
    }
  }

  if (confirmationEmail) {
    return (
      <AuthLayout
        title="Check your inbox"
        subtitle="One quick step before setting up your GATHR profile."
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-[var(--gathr-radius-md)] border border-emerald-500/35 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="font-medium">Verification link sent</p>
              <p className="mt-1 text-xs text-emerald-200/80">
                We sent a confirmation email to <strong>{confirmationEmail}</strong>. Open the link
                to activate your account and continue to onboarding.
              </p>
            </div>
          </div>

          <Link to="/login" className="block">
            <Button variant="secondary" className="w-full">
              Go to Sign In
            </Button>
          </Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Join GATHR"
      subtitle="Create your account. Your profile stays private by default."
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
            sign-up.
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

        <PasswordInput
          label="Password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          hint="Use 8+ characters with at least one uppercase letter and one number."
          error={errors.password?.message}
          {...register('password')}
        />

        <PasswordInput
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <Button type="submit" variant="primary" className="w-full" isLoading={isSubmitting}>
          Create Account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--gathr-text-secondary)]">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-[#FF6B93] hover:underline">
          Sign In
        </Link>
      </p>
    </AuthLayout>
  )
}
