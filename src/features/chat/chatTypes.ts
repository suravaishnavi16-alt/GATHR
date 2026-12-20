export interface ConversationSummary {
  conversation_id: string
  event_id: string
  event_title: string
  peer_id: string
  peer_display_name: string
  peer_avatar_url: string | null
  peer_organization: string | null
  last_message_content: string | null
  last_message_at: string
  unread_count: number
}

export interface ChatMessage {
  id: string
  conversation_id: string
  sender_id: string
  content: string
  created_at: string
}
