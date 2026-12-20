import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Navigate, useNavigate } from 'react-router-dom'
import { AlertCircle, Lock, ShieldCheck } from 'lucide-react'
import { GathrWordmark } from '../components/common/GathrWordmark'
import { Avatar } from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { TagInput } from '../components/ui/TagInput'
import { useAuth } from '../features/auth/useAuth'
import { useToast } from '../features/notifications/ToastProvider'
import {
  onboardingSchema,
  type OnboardingFormValues,
  type ProfileVisibility,
} from '../features/profile/profileSchema'
import { upsertUserProfile } from '../features/profile/profileService'
import { cn } from '../utils/cn'

const PARTICIPATION_OPTIONS = [
  'Hackathons',
  'Workshops',
  'Study Circles',
  'Design Jams',
  'Tech Talks',
  'Cultural Events',
  'Volunteering',
  'Competitions',
]

const VISIBILITY_CHOICES: Array<{
  value: ProfileVisibility
  title: string
  description: string
}> = [
  {
    value: 'private',
    title: 'Private (Recommended default)',
    description: 'Only you see your profile unless you explicitly opt in for a specific event.',
  },
  {
    value: 'connections_only',
    title: 'Connections only',
    description: 'Visible to people you have mutually connected with.',
  },
  {
    value: 'event_opt_in',
    title: 'Event-scoped opt-in',
    description: 'Visible to attendees only at events where you turn discoverability on.',
  },
]

export function OnboardingPage() {
  const navigate = useNavigate()
  const { notify } = useToast()
  const { user, profile, isOnboarded, setProfileState, logout } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    control,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      displayName: profile?.display_name ?? '',
      avatarUrl: profile?.avatar_url ?? '',
      organization: profile?.organization ?? '',
      bio: profile?.bio ?? '',
      skills: profile?.skills ?? [],
      interests: profile?.interests ?? [],
      languages: profile?.languages?.length ? profile.languages : ['English'],
      participationInterests: profile?.participation_interests ?? [],
      profileVisibility: profile?.profile_visibility ?? 'private',
      defaultEventDiscoverable: profile?.default_event_discoverable ?? false,
      acceptsConnectionRequests: profile?.accepts_connection_requests ?? true,
      acceptsGroupRequests: profile?.accepts_group_requests ?? true,
    },
  })

  const watchedName = watch('displayName')
  const watchedAvatar = watch('avatarUrl')

  if (isOnboarded) {
    return <Navigate to="/dashboard" replace />
  }

  const onSubmit = async (values: OnboardingFormValues) => {
    if (!user) {
      setServerError('You must be signed in to complete onboarding.')
      return
    }

    setServerError(null)
    try {
      const savedProfile = await upsertUserProfile(user.id, values)
      setProfileState(savedProfile)
      notify({
        variant: 'success',
        title: 'Profile saved',
        description: 'Welcome to GATHR. Your privacy preferences are active.',
      })
      navigate('/dashboard', { replace: true })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save profile.'
      setServerError(message)
    }
  }

  return (
    <div className="min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <GathrWordmark />
          <Button variant="ghost" size="sm" onClick={() => void logout()}>
            Sign Out
          </Button>
        </div>

        <div className="gathr-card-accent p-6 sm:p-8">
          <div className="space-y-2 border-b border-[var(--gathr-border)] pb-6">
            <h1 className="font-[var(--gathr-font-display)] text-2xl font-bold text-white sm:text-3xl">
              Set up your GATHR profile
            </h1>
            <p className="text-sm text-[var(--gathr-text-secondary)]">
              Share what helps you collaborate at events, and choose your exact privacy defaults.
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-[var(--gathr-radius-md)] border border-[#C3073F]/50 bg-[#6F2232]/25 p-3.5 text-xs text-[#FF85A6]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-8" noValidate>
            {/* Identity */}
            <section className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar name={watchedName || 'GATHR User'} src={watchedAvatar || null} size="lg" />
                <div>
                  <h2 className="text-base font-semibold text-white">Identity</h2>
                  <p className="text-xs text-[var(--gathr-text-muted)]">
                    Personal contact details are never publicly exposed.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Display name"
                  placeholder="e.g. Ananya Rao"
                  error={errors.displayName?.message}
                  {...register('displayName')}
                />
                <Input
                  label="College or organisation (optional)"
                  placeholder="e.g. IIIT Hyderabad"
                  error={errors.organization?.message}
                  {...register('organization')}
                />
              </div>

              <Input
                label="Profile image URL (optional)"
                type="url"
                placeholder="https://..."
                error={errors.avatarUrl?.message}
                {...register('avatarUrl')}
              />

              <div className="flex flex-col gap-1.5">
                <label htmlFor="bio" className="text-sm font-medium text-[var(--gathr-text-primary)]">
                  Bio
                </label>
                <textarea
                  id="bio"
                  rows={3}
                  placeholder="What are you excited to build, learn, or explore at events?"
                  aria-invalid={Boolean(errors.bio)}
                  className={cn(
                    'w-full rounded-[var(--gathr-radius-md)] bg-[#1F1F23] p-3 text-sm text-[var(--gathr-text-primary)] placeholder:text-[var(--gathr-text-muted)] border transition-colors',
                    errors.bio
                      ? 'border-[#C3073F]'
                      : 'border-[var(--gathr-border-strong)] hover:border-white/25 focus:border-[#C3073F]',
                  )}
                  {...register('bio')}
                />
                {errors.bio && <p className="text-xs text-[#FF5C85]">{errors.bio.message}</p>}
              </div>
            </section>

            {/* Skills, Interests, Languages */}
            <section className="space-y-5 border-t border-[var(--gathr-border)] pt-6">
              <h2 className="text-base font-semibold text-white">Skills &amp; Interests</h2>

              <Controller
                name="skills"
                control={control}
                render={({ field }) => (
                  <TagInput
                    id="skills"
                    label="Skills"
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="e.g. React, UI Design, Python"
                    suggestions={['TypeScript', 'UI/UX', 'Python', 'Product', 'ML', 'Public Speaking']}
                    error={errors.skills?.message}
                  />
                )}
              />

              <Controller
                name="interests"
                control={control}
                render={({ field }) => (
                  <TagInput
                    id="interests"
                    label="Interests"
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="e.g. Open Source, Civic Tech, Photography"
                    suggestions={['AI Systems', 'Design Systems', 'Startups', 'Music', 'Robotics']}
                    error={errors.interests?.message}
                  />
                )}
              />

              <Controller
                name="languages"
                control={control}
                render={({ field }) => (
                  <TagInput
                    id="languages"
                    label="Languages"
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="e.g. English, Hindi, Telugu"
                    suggestions={['English', 'Hindi', 'Telugu', 'Tamil', 'Spanish']}
                    error={errors.languages?.message}
                    maxItems={10}
                  />
                )}
              />

              <Controller
                name="participationInterests"
                control={control}
                render={({ field }) => (
                  <div className="space-y-2">
                    <span className="block text-sm font-medium text-[var(--gathr-text-primary)]">
                      Participation interests
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {PARTICIPATION_OPTIONS.map((option) => {
                        const selected = field.value.includes(option)
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => {
                              const next = selected
                                ? field.value.filter((item) => item !== option)
                                : [...field.value, option]
                              field.onChange(next)
                            }}
                            aria-pressed={selected}
                            className={cn(
                              'rounded-[var(--gathr-radius-md)] border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                              selected
                                ? 'border-[#C3073F] bg-[#6F2232]/45 text-white'
                                : 'border-[var(--gathr-border-strong)] bg-[#1F1F23] text-[var(--gathr-text-secondary)] hover:text-white',
                            )}
                          >
                            {option}
                          </button>
                        )
                      })}
                    </div>
                    {errors.participationInterests && (
                      <p className="text-xs text-[#FF5C85]">
                        {errors.participationInterests.message}
                      </p>
                    )}
                  </div>
                )}
              />
            </section>

            {/* Privacy Preferences */}
            <section className="space-y-4 border-t border-[var(--gathr-border)] pt-6">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6B93]" />
                <div>
                  <h2 className="text-base font-semibold text-white">Privacy Preferences</h2>
                  <p className="text-xs text-[var(--gathr-text-secondary)]">
                    GATHR never enables public discovery automatically. You can change these at any
                    time.
                  </p>
                </div>
              </div>

              <Controller
                name="profileVisibility"
                control={control}
                render={({ field }) => (
                  <div className="space-y-2" role="radiogroup" aria-label="Profile visibility">
                    <span className="block text-sm font-medium text-[var(--gathr-text-primary)]">
                      Profile visibility
                    </span>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      {VISIBILITY_CHOICES.map((choice) => {
                        const active = field.value === choice.value
                        return (
                          <button
                            key={choice.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => field.onChange(choice.value)}
                            className={cn(
                              'rounded-[var(--gathr-radius-md)] border p-3.5 text-left transition-colors cursor-pointer',
                              active
                                ? 'border-[#C3073F] bg-[#6F2232]/25'
                                : 'border-[var(--gathr-border)] bg-[#1F1F23] hover:border-white/25',
                            )}
                          >
                            <p className="text-xs font-semibold text-white">{choice.title}</p>
                            <p className="mt-1 text-[11px] leading-relaxed text-[var(--gathr-text-secondary)]">
                              {choice.description}
                            </p>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              />

              <div className="space-y-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 accent-[#C3073F]"
                    {...register('defaultEventDiscoverable')}
                  />
                  <div>
                    <span className="flex items-center gap-1.5 text-sm font-medium text-white">
                      <Lock className="h-3.5 w-3.5 text-[#FF6B93]" />
                      Default to discoverable when I join an event
                    </span>
                    <p className="text-xs text-[var(--gathr-text-muted)]">
                      Off by default. When off, you stay hidden at every event unless you explicitly
                      opt in for that event.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 accent-[#C3073F]"
                    {...register('acceptsConnectionRequests')}
                  />
                  <div>
                    <span className="text-sm font-medium text-white">
                      Accept connection requests
                    </span>
                    <p className="text-xs text-[var(--gathr-text-muted)]">
                      Allow opted-in attendees from shared events to send you connection requests.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 accent-[#C3073F]"
                    {...register('acceptsGroupRequests')}
                  />
                  <div>
                    <span className="text-sm font-medium text-white">
                      Accept group invitations
                    </span>
                    <p className="text-xs text-[var(--gathr-text-muted)]">
                      Separate from connections—allow event groups to invite you to collaborate.
                    </p>
                  </div>
                </label>
              </div>
            </section>

            <div className="flex items-center justify-end gap-3 border-t border-[var(--gathr-border)] pt-6">
              <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting}>
                Complete Setup &amp; Continue
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
