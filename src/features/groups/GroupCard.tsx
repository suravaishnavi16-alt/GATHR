import { Link } from 'react-router-dom'
import { ArrowRight, Calendar, Globe, Lock, Users } from 'lucide-react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import type { GroupOverviewItem } from './groupTypes'

interface GroupCardProps {
  group: GroupOverviewItem
}

export function GroupCard({ group }: GroupCardProps) {
  return (
    <article className="gathr-card flex flex-col justify-between p-5 space-y-4 transition-colors hover:border-[#C3073F]/45">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="wine">{group.group_type}</Badge>
          <div className="flex items-center gap-1.5">
            <Badge variant={group.visibility === 'public' ? 'neutral' : 'accent'}>
              {group.visibility === 'public' ? (
                <>
                  <Globe className="h-3 w-3" />
                  Public
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3" />
                  Invite-Only
                </>
              )}
            </Badge>
            {group.status === 'closed' && <Badge variant="warning">Closed</Badge>}
          </div>
        </div>

        <div>
          <h3 className="font-[var(--gathr-font-display)] text-lg font-semibold text-white">
            {group.name}
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--gathr-text-muted)]">
            <Calendar className="h-3.5 w-3.5 text-[#FF6B93]" />
            <span className="truncate">{group.event_title}</span>
          </p>
        </div>

        <p className="text-sm text-[var(--gathr-text-secondary)]">{group.purpose}</p>

        {group.skills_needed.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {group.skills_needed.slice(0, 3).map((skill) => (
              <Badge key={skill} variant="neutral">
                {skill}
              </Badge>
            ))}
          </div>
        )}

        {group.my_status && (
          <div>
            <Badge
              variant={
                group.my_status === 'accepted'
                  ? 'success'
                  : group.my_status === 'pending'
                    ? 'warning'
                    : 'neutral'
              }
            >
              {group.my_role === 'owner'
                ? 'Owner'
                : group.my_status === 'pending' && group.my_origin === 'invite'
                  ? 'Invited'
                  : `Status: ${group.my_status}`}
            </Badge>
          </div>
        )}
      </div>

      <div className="space-y-3 border-t border-[var(--gathr-border)] pt-3">
        <div className="flex items-center justify-between text-xs text-[var(--gathr-text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-[#FF6B93]" />
            {group.accepted_count} / {group.max_members} members
          </span>
          <span>
            {group.vacancy_count} {group.vacancy_count === 1 ? 'spot' : 'spots'} left
          </span>
        </div>

        <Link to={`/groups/${group.group_id}`} className="block">
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
          >
            View Group
          </Button>
        </Link>
      </div>
    </article>
  )
}
