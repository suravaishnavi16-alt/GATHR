import { supabase } from '../../lib/supabase'
import type { ChatMessage, ConversationSummary } from './chatTypes'

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }
  return supabase
}

export async function getUserConversations(): Promise<ConversationSummary[]> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('get_user_conversations')

  if (error) {
    throw new Error(error.message || 'Unable to load conversations.')
  }

  return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
    ...(row as unknown as ConversationSummary),
    unread_count: Number(row.unread_count ?? 0),
  }))
}

export async function getOrCreateDirectConversation(
  eventId: string,
  peerId: string,
): Promise<string> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('get_or_create_direct_conversation', {
    target_event_id: eventId,
    target_peer_id: peerId,
  })

  if (error) {
    throw new Error(error.message || 'Unable to start conversation.')
  }

  return data as string
}

export async function getConversationMessages(conversationId: string): Promise<ChatMessage[]> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(200)

  if (error) {
    throw new Error(error.message || 'Unable to load messages.')
  }

  return (data ?? []) as ChatMessage[]
}

export async function sendDirectMessage(conversationId: string, content: string): Promise<string> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('send_direct_message', {
    target_conversation_id: conversationId,
    message_content: content,
  })

  if (error) {
    throw new Error(error.message || 'Unable to send message.')
  }

  return data as string
}

export async function markConversationRead(conversationId: string, userId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client
    .from('conversation_members')
    .update({ last_read_at: new Date().toISOString() })
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)

  if (error) {
    console.error('Failed to mark conversation read:', error.message)
  }
}
