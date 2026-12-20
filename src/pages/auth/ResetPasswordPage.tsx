import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { resetPasswordSchema, type ResetPasswordFormValues } from '../../features/auth/authSchemas'
import { updateUserPassword } from '../../features/auth/authService'
import { useAuth } from '../../features/auth/useAuth'
import { useToast } from '../../features/notifications/ToastProvider'
import { AuthLayout } from '../../layouts/AuthLayout'

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const { notify } = useToast()
  const { isAuthenticated } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setServerError(null)
    try {
      await updateUserPassword(values.password)
      notify({
        variant: 'success',
        title: 'Password updated',
        description: 'Your password has been reset successfully.',
      })
      navigate('/dashboard', { replace: true })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to update password.'
      setServerError(message)
    }
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password for your GATHR account."
    >
      {!isAuthenticated ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[var(--gathr-radius-md)] border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Open this page from your password recovery email link so we can verify your reset
              session.
            </span>
          </div>
          <Link to="/forgot-password" className="block">
            <Button variant="secondary" className="w-full">
              Request New Reset Link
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
            <PasswordInput
              label="New password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              hint="Use 8+ characters with at least one uppercase letter and one number."
              error={errors.password?.message}
              {...register('password')}
            />

            <PasswordInput
              label="Confirm new password"
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />

            <Button type="submit" variant="primary" className="w-full" isLoading={isSubmitting}>
              Update Password
            </Button>
          </form>
        </>
      )}
    </AuthLayout>
  )
}
