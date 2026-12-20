import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'
import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react'
import { PageHeader } from '../components/common/PageHeader'
import { Avatar } from '../components/ui/Avatar'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { TagInput } from '../components/ui/TagInput'
import { useAuth } from '../features/auth/useAuth'
import { useToast } from '../features/notifications/ToastProvider'
import {
  onboardingSchema,
  type OnboardingFormValues,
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

export function ProfilePage() {
  const { user, profile, setProfileState } = useAuth()
  const { notify } = useToast()
  const [serverError, setServerError] = useState<string | null>(null)
  const [savedBanner, setSavedBanner] = useState(false)

  const {
    register,
    control,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    values: profile
      ? {
          displayName: profile.display_name,
          avatarUrl: profile.avatar_url ?? '',
          organization: profile.organization ?? '',
          bio: profile.bio,
          skills: profile.skills,
          interests: profile.interests,
          languages: profile.languages.length ? profile.languages : ['English'],
          participationInterests: profile.participation_interests,
          profileVisibility: profile.profile_visibility,
          defaultEventDiscoverable: profile.default_event_discoverable,
          acceptsConnectionRequests: profile.accepts_connection_requests,
          acceptsGroupRequests: profile.accepts_group_requests,
        }
      : undefined,
  })

  const watchedName = watch('displayName')
  const watchedAvatar = watch('avatarUrl')

  const onSubmit = async (values: OnboardingFormValues) => {
    if (!user) return
    setServerError(null)
    setSavedBanner(false)

    try {
      const updated = await upsertUserProfile(user.id, values)
      setProfileState(updated)
      setSavedBanner(true)
      notify({
        variant: 'success',
        title: 'Profile updated',
        description: 'Your changes are saved in Supabase.',
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save profile.'
      setServerError(message)
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Your Profile"
        description="View and edit your persistent GATHR profile, skills, interests, and participation preferences."
        actions={
          <>
            <Link to="/portfolio">
              <Button variant="outline" size="sm">
                View Portfolio
              </Button>
            </Link>
            <Link to="/settings">
              <Button variant="secondary" size="sm" leftIcon={<ShieldCheck className="h-4 w-4" />}>
                Privacy Settings
              </Button>
            </Link>
          </>
        }
      />

      {/* Current Profile Summary */}
      <section className="gathr-card-accent flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
        <Avatar
          name={watchedName || profile?.display_name || 'GATHR Member'}
          src={watchedAvatar || profile?.avatar_url}
          size="lg"
        />
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-white">
              {watchedName || profile?.display_name}
            </h2>
            <Badge variant="wine">{profile?.profile_visibility ?? 'private'}</Badge>
          </div>
          {profile?.organization && (
            <p className="text-sm text-[var(--gathr-text-secondary)]">{profile.organization}</p>
          )}
          <p className="text-xs text-[var(--gathr-text-muted)]">{user?.email}</p>
        </div>
      </section>

      {savedBanner && (
        <div className="flex items-center gap-2.5 rounded-[var(--gathr-radius-md)] border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>Profile changes saved and persisted to your account.</span>
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-crimson)]/50 bg-[var(--gathr-wine)]/25 p-3.5 text-xs text-[var(--gathr-rose)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="gathr-card p-6 sm:p-8 space-y-6" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Display name"
            error={errors.displayName?.message}
            {...register('displayName')}
          />
          <Input
            label="College or organisation (optional)"
            error={errors.organization?.message}
            {...register('organization')}
          />
        </div>

        <Input
          label="Profile image URL (optional)"
          type="url"
          error={errors.avatarUrl?.message}
          {...register('avatarUrl')}
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="profile-bio" className="text-sm font-medium text-white">
            Bio
          </label>
          <textarea
            id="profile-bio"
            rows={3}
            className={cn(
              'gathr-control w-full p-3',
              errors.bio && 'border-[var(--gathr-crimson)]',
            )}
            {...register('bio')}
          />
          {errors.bio && <p className="text-xs text-[var(--gathr-error)]">{errors.bio.message}</p>}
        </div>

        <Controller
          name="skills"
          control={control}
          render={({ field }) => (
            <TagInput
              id="profile-skills"
              label="Skills"
              value={field.value ?? []}
              onChange={field.onChange}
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
              id="profile-interests"
              label="Interests"
              value={field.value ?? []}
              onChange={field.onChange}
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
              id="profile-languages"
              label="Languages"
              value={field.value ?? []}
              onChange={field.onChange}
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
              <span className="block text-sm font-medium text-white">Participation preferences</span>
              <div className="flex flex-wrap gap-2">
                {PARTICIPATION_OPTIONS.map((option) => {
                  const selected = (field.value ?? []).includes(option)
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        const current = field.value ?? []
                        const next = selected
                          ? current.filter((item) => item !== option)
                          : [...current, option]
                        field.onChange(next)
                      }}
                      aria-pressed={selected}
                      className={cn(
                        'rounded-[var(--gathr-radius-md)] border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                        selected
                          ? 'border-[var(--gathr-crimson)] bg-[var(--gathr-wine)]/45 text-white'
                          : 'border-[var(--gathr-border-strong)] bg-[var(--gathr-bg-input)] text-[var(--gathr-text-secondary)] hover:text-white',
                      )}
                    >
                      {option}
                    </button>
                  )
                })}
              </div>
              {errors.participationInterests && (
                <p className="text-xs text-[var(--gathr-error)]">
                  {errors.participationInterests.message}
                </p>
              )}
            </div>
          )}
        />

        <div className="flex justify-end border-t border-[var(--gathr-border)] pt-5">
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            Save Profile Changes
          </Button>
        </div>
      </form>
    </div>
  )
}
