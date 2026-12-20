import { useEffect, useId } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'

/**
 * Subscribes to Supabase Realtime message inserts for the active conversation
 * and conversation list updates.
 */
export function useChatRealtime(conversationId: string | undefined, userId: string | undefined) {
  const queryClient = useQueryClient()
  const instanceId = useId()

  useEffect(() => {
    const client = supabase
    if (!client || !userId) return

    const channel = client
      .channel(`gathr-chat-${userId}-${instanceId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          ...(conversationId ? { filter: `conversation_id=eq.${conversationId}` } : {}),
        },
        () => {
          if (conversationId) {
            void queryClient.invalidateQueries({ queryKey: ['chat-messages', conversationId] })
          }
          void queryClient.invalidateQueries({ queryKey: ['conversations', userId] })
          void queryClient.invalidateQueries({ queryKey: ['notifications', userId] })
        },
      )
      .subscribe()

    return () => {
      void client.removeChannel(channel)
    }
  }, [conversationId, instanceId, queryClient, userId])
}
