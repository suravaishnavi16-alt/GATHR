import { Calendar, Flag, Lock, Trash2 } from 'lucide-react'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { formatTimeAgo } from '../../utils/date'
import type { EventExperience, ExperienceVisibility } from './experienceTypes'

interface ExperienceCardProps {
  experience: EventExperience
  currentUserId: string
  onDelete?: (experience: EventExperience) => void
  onReport?: (experienceId: string) => void
  isDeleting?: boolean
}

const VISIBILITY_LABELS: Record<ExperienceVisibility, string> = {
  private: 'Private',
  event_participants: 'Event Participants',
  accepted_connections: 'Accepted Connections',
  public: 'Public',
}

export function ExperienceCard({
  experience,
  currentUserId,
  onDelete,
  onReport,
  isDeleting = false,
}: ExperienceCardProps) {
  const isOwner = experience.author_id === currentUserId

  return (
    <article className="gathr-card p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar name={experience.author_name} src={experience.author_avatar_url} size="md" />
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-white">{experience.author_name}</h3>
            {experience.author_organization && (
              <p className="truncate text-xs text-[var(--gathr-text-muted)]">
                {experience.author_organization}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="neutral">
            <Lock className="h-3 w-3" />
            {VISIBILITY_LABELS[experience.visibility]}
          </Badge>
          <span className="text-[11px] text-[var(--gathr-text-muted)]">
            {formatTimeAgo(experience.created_at)}
          </span>
        </div>
      </div>

      <p className="flex items-center gap-1.5 text-xs text-[#FF85A6]">
        <Calendar className="h-3.5 w-3.5" />
        <span>{experience.event_title}</span>
      </p>

      <p className="text-sm leading-relaxed text-[var(--gathr-text-primary)]">
        {experience.content}
      </p>

      {(experience.project_highlights || experience.what_learned || experience.collaborators_note) && (
        <div className="space-y-1.5 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5 text-xs">
          {experience.project_highlights && (
            <p className="text-[var(--gathr-text-secondary)]">
              <strong className="text-white">Project highlight:</strong>{' '}
              {experience.project_highlights}
            </p>
          )}
          {experience.what_learned && (
            <p className="text-[var(--gathr-text-secondary)]">
              <strong className="text-white">What I learned:</strong> {experience.what_learned}
            </p>
          )}
          {experience.collaborators_note && (
            <p className="text-[var(--gathr-text-secondary)]">
              <strong className="text-white">Collaborated with:</strong>{' '}
              {experience.collaborators_note}
            </p>
          )}
        </div>
      )}

      {experience.media.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {experience.media.map((media) =>
            media.media_type === 'image' ? (
              <img
                key={media.id}
                src={media.public_url}
                alt={media.file_name}
                loading="lazy"
                className="max-h-64 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] object-cover"
              />
            ) : (
              <video
                key={media.id}
                src={media.public_url}
                controls
                preload="metadata"
                className="max-h-64 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-black"
              />
            ),
          )}
        </div>
      )}

      <div className="flex items-center justify-end gap-2 border-t border-[var(--gathr-border)] pt-3">
        {isOwner && onDelete && (
          <Button
            variant="ghost"
            size="sm"
            isLoading={isDeleting}
            leftIcon={<Trash2 className="h-3.5 w-3.5 text-[#FF6B93]" />}
            onClick={() => onDelete(experience)}
          >
            Delete
          </Button>
        )}
        {!isOwner && onReport && (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Flag className="h-3.5 w-3.5" />}
            onClick={() => onReport(experience.id)}
          >
            Report
          </Button>
        )}
      </div>
    </article>
  )
}
