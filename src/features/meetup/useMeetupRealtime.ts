import { useEffect, useId } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'

/**
 * Subscribes to authorised Supabase Realtime updates for a group's meetup plan
 * and member arrival statuses without requiring manual refresh.
 */
export function useMeetupRealtime(groupId: string | undefined, enabled: boolean) {
  const queryClient = useQueryClient()
  const instanceId = useId()

  useEffect(() => {
    const client = supabase
    if (!client || !groupId || !enabled) return

    const invalidate = () => {
      void queryClient.invalidateQueries({ queryKey: ['meetup-plan', groupId] })
      void queryClient.invalidateQueries({ queryKey: ['group-members', groupId] })
      void queryClient.invalidateQueries({ queryKey: ['group', groupId] })
      void queryClient.invalidateQueries({ queryKey: ['groups'] })
    }

    const channel = client
      .channel(`gathr-meetup-${groupId}-${instanceId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'meetup_plans',
          filter: `group_id=eq.${groupId}`,
        },
        invalidate,
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'group_members',
          filter: `group_id=eq.${groupId}`,
        },
        invalidate,
      )
      .subscribe()

    return () => {
      void client.removeChannel(channel)
    }
  }, [enabled, groupId, instanceId, queryClient])
}
