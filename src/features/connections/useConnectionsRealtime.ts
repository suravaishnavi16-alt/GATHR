import { useEffect, useId } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'

/**
 * Subscribes to authorised Realtime changes on connection_requests and notifications
 * for the authenticated user, keeping request lists and dashboard counts live.
 */
export function useConnectionsRealtime(userId: string | undefined) {
  const queryClient = useQueryClient()
  const instanceId = useId()

  useEffect(() => {
    const client = supabase
    if (!client || !userId) return

    const invalidate = () => {
      void queryClient.invalidateQueries({ queryKey: ['connections', userId] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard', userId] })
      void queryClient.invalidateQueries({ queryKey: ['notifications', userId] })
    }

    const channel = client
      .channel(`gathr-connections-${userId}-${instanceId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'connection_requests',
          filter: `receiver_id=eq.${userId}`,
        },
        invalidate,
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'connection_requests',
          filter: `sender_id=eq.${userId}`,
        },
        invalidate,
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        invalidate,
      )
      .subscribe()

    return () => {
      void client.removeChannel(channel)
    }
  }, [queryClient, userId, instanceId])
}
