export type ConnectionStatus = 'pending' | 'accepted' | 'rejected' | 'declined' | 'cancelled'

export const REPORT_REASONS = [
  'Harassment or unwanted contact',
  'Spam or solicitation',
  'Impersonation or fake profile',
  'Inappropriate behaviour',
  'Other',
] as const

export type ReportReason = (typeof REPORT_REASONS)[number]

export interface ConnectionOverviewItem {
  request_id: string
  event_id: string
  event_title: string
  sender_id: string
  receiver_id: string
  status: ConnectionStatus
  note: string | null
  created_at: string
  peer_id: string
  peer_display_name: string
  peer_avatar_url: string | null
  peer_organization: string | null
  peer_interests: string[]
  peer_participation_intent: string | null
  self_participation_intent: string | null
}
