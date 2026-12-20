import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, ArrowLeft, Calendar, MessageSquare, Send } from 'lucide-react'
import { EmptyState } from '../components/common/EmptyState'
import { PageHeader } from '../components/common/PageHeader'
import { Avatar } from '../components/ui/Avatar'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Skeleton } from '../components/ui/Skeleton'
import { useAuth } from '../features/auth/useAuth'
import {
  getConversationMessages,
  getUserConversations,
  markConversationRead,
  sendDirectMessage,
} from '../features/chat/chatService'
import { useChatRealtime } from '../features/chat/useChatRealtime'
import { useToast } from '../features/notifications/ToastProvider'
import { cn } from '../utils/cn'
import { formatTimeAgo } from '../utils/date'

export function ChatPage() {
  const { conversationId } = useParams<{ conversationId: string }>()
  const { user } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [draft, setDraft] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  const {
    data: conversations = [],
    isLoading: isConvsLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['conversations', user?.id],
    queryFn: getUserConversations,
    enabled: Boolean(user?.id),
  })

  // On desktop (lg+), auto-select first conversation; on mobile/tablet, show list first unless URL has :conversationId
  const activeConversationId = conversationId || conversations[0]?.conversation_id || ''
  const activeConversation = conversations.find((c) => c.conversation_id === activeConversationId)
  const hasSelectedThreadOnMobile = Boolean(conversationId && activeConversation)

  useChatRealtime(activeConversationId || undefined, user?.id)

  const { data: messages = [], isLoading: isMessagesLoading } = useQuery({
    queryKey: ['chat-messages', activeConversationId],
    queryFn: () => getConversationMessages(activeConversationId),
    enabled: Boolean(activeConversationId),
  })

  useEffect(() => {
    if (activeConversationId && user?.id && activeConversation?.unread_count) {
      void markConversationRead(activeConversationId, user.id).then(() => {
        void queryClient.invalidateQueries({ queryKey: ['conversations', user.id] })
      })
    }
  }, [activeConversationId, activeConversation?.unread_count, queryClient, user?.id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  const sendMutation = useMutation({
    mutationFn: (text: string) => sendDirectMessage(activeConversationId, text),
    onSuccess: async () => {
      setDraft('')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['chat-messages', activeConversationId] }),
        queryClient.invalidateQueries({ queryKey: ['conversations', user?.id] }),
      ])
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Message failed',
        description: err instanceof Error ? err.message : 'Unable to send message.',
      })
    },
  })

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed || !activeConversationId || sendMutation.isPending) return
    sendMutation.mutate(trimmed)
  }

  return (
    <div className="space-y-6">
      <div className={cn(hasSelectedThreadOnMobile && 'hidden lg:block')}>
        <PageHeader
          title="Messages"
          description="Direct 1-to-1 conversations unlocked exclusively after an accepted event connection."
          actions={
            <Link to="/connections">
              <Button variant="outline" size="sm">
                Manage Connections
              </Button>
            </Link>
          }
        />
      </div>

      {isError && (
        <div
          role="alert"
          className="gathr-card flex flex-wrap items-center justify-between gap-4 border-[var(--gathr-crimson)]/50 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--gathr-rose)]" />
            <div>
              <p className="text-sm font-semibold text-white">Unable to load conversations</p>
              <p className="text-xs text-[var(--gathr-text-secondary)]">
                {error instanceof Error ? error.message : 'Please try again.'}
              </p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      )}

      {isConvsLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : conversations.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" />}
          title="No conversations yet"
          description="Accept a connection request—or wait for yours to be accepted—then click Message to start chatting."
          action={
            <Link to="/connections">
              <Button variant="primary">View Connections</Button>
            </Link>
          }
        />
      ) : (
        <div className="gathr-card grid min-h-[460px] lg:h-[600px] overflow-hidden lg:grid-cols-12">
          {/* Conversation List (shown on desktop, or on mobile/tablet when no thread is open) */}
          <aside
            className={cn(
              'border-[var(--gathr-border)] lg:col-span-4 lg:border-r lg:flex lg:flex-col',
              hasSelectedThreadOnMobile ? 'hidden' : 'flex flex-col',
            )}
          >
            <div className="border-b border-[var(--gathr-border)] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--gathr-text-muted)]">
              Accepted Connections ({conversations.length})
            </div>
            <div className="divide-y divide-[var(--gathr-border)] flex-1 overflow-y-auto">
              {conversations.map((conv) => {
                const active = conv.conversation_id === activeConversationId
                return (
                  <button
                    key={conv.conversation_id}
                    type="button"
                    onClick={() => navigate(`/chat/${conv.conversation_id}`)}
                    className={cn(
                      'flex min-h-[64px] w-full items-start gap-3 p-4 text-left transition-colors hover:bg-white/5 cursor-pointer',
                      active && 'lg:bg-[var(--gathr-wine)]/25',
                    )}
                  >
                    <Avatar name={conv.peer_display_name} src={conv.peer_avatar_url} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-white">
                          {conv.peer_display_name}
                        </p>
                        {conv.unread_count > 0 && (
                          <Badge variant="accent">{conv.unread_count}</Badge>
                        )}
                      </div>
                      <p className="truncate text-[11px] text-[var(--gathr-rose)]">
                        {conv.event_title}
                      </p>
                      {conv.last_message_content && (
                        <p className="mt-1 truncate text-xs text-[var(--gathr-text-muted)]">
                          {conv.last_message_content}
                        </p>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </aside>

          {/* Active Thread (shown on desktop, or on mobile/tablet when a thread is selected) */}
          <div
            className={cn(
              'flex flex-col lg:col-span-8 min-w-0 h-[calc(100dvh-11rem)] lg:h-full',
              hasSelectedThreadOnMobile ? 'flex' : 'hidden lg:flex',
            )}
          >
            {activeConversation ? (
              <>
                <div className="flex items-center justify-between gap-3 border-b border-[var(--gathr-border)] px-4 py-3 sm:px-5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => navigate('/chat')}
                      aria-label="Back to conversations"
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] text-[var(--gathr-text-secondary)] hover:bg-white/5 hover:text-white lg:hidden cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <Avatar
                      name={activeConversation.peer_display_name}
                      src={activeConversation.peer_avatar_url}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {activeConversation.peer_display_name}
                      </p>
                      <p className="flex items-center gap-1 truncate text-xs text-[var(--gathr-text-muted)]">
                        <Calendar className="h-3 w-3 shrink-0 text-[var(--gathr-rose)]" />
                        <span className="truncate">{activeConversation.event_title}</span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
                  {isMessagesLoading ? (
                    <Skeleton className="h-32 w-full" />
                  ) : messages.length === 0 ? (
                    <p className="py-12 text-center text-xs text-[var(--gathr-text-muted)]">
                      No messages yet. Say hello to start coordinating!
                    </p>
                  ) : (
                    messages.map((msg) => {
                      const isSelf = msg.sender_id === user?.id
                      return (
                        <div
                          key={msg.id}
                          className={cn('flex flex-col', isSelf ? 'items-end' : 'items-start')}
                        >
                          <div
                            className={cn(
                              'max-w-[85%] sm:max-w-[75%] rounded-[var(--gathr-radius-md)] px-3.5 py-2.5 text-sm',
                              isSelf
                                ? 'bg-[var(--gathr-wine)] text-white border border-[var(--gathr-crimson)]/40'
                                : 'bg-[var(--gathr-bg-input)] text-[var(--gathr-text-primary)] border border-[var(--gathr-border)]',
                            )}
                          >
                            <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                          </div>
                          <span className="mt-1 text-[10px] text-[var(--gathr-text-muted)]">
                            {isSelf ? 'You' : activeConversation.peer_display_name} ·{' '}
                            {formatTimeAgo(msg.created_at)}
                          </span>
                        </div>
                      )
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-2 border-t border-[var(--gathr-border)] p-3 sm:p-4"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a message..."
                    aria-label="Write a message"
                    maxLength={2000}
                    className="gathr-control h-11 min-w-0 flex-1 px-3.5"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    className="h-11 shrink-0"
                    disabled={!draft.trim()}
                    isLoading={sendMutation.isPending}
                    rightIcon={<Send className="h-4 w-4" />}
                  >
                    Send
                  </Button>
                </form>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}
