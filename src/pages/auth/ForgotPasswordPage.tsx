import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from '../../features/auth/authSchemas'
import { requestPasswordReset } from '../../features/auth/authService'
import { useToast } from '../../features/notifications/ToastProvider'
import { AuthLayout } from '../../layouts/AuthLayout'

export function ForgotPasswordPage() {
  const { notify } = useToast()
  const [serverError, setServerError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setServerError(null)
    try {
      await requestPasswordReset(values.email)
      setSentTo(values.email)
      notify({
        variant: 'success',
        title: 'Reset email sent',
        description: 'Check your inbox for password reset instructions.',
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to send reset email.'
      setServerError(message)
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email address and we will send you a recovery link."
    >
      {sentTo ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-[var(--gathr-radius-md)] border border-emerald-500/35 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="font-medium">Recovery email sent</p>
              <p className="mt-1 text-xs text-emerald-200/80">
                If an account exists for <strong>{sentTo}</strong>, you will receive a password
                reset link shortly.
              </p>
            </div>
          </div>
          <Link to="/login" className="block">
            <Button variant="secondary" className="w-full">
              Back to Sign In
            </Button>
          </Link>
        </div>
      ) : (
        <>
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

            <Button type="submit" variant="primary" className="w-full" isLoading={isSubmitting}>
              Send Reset Link
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[var(--gathr-text-secondary)]">
            Remembered your password?{' '}
            <Link to="/login" className="font-medium text-[#FF6B93] hover:underline">
              Sign In
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  )
}
