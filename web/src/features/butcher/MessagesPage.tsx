import { Link, useParams } from 'react-router-dom'
import { FormError } from '../../components/FormError'
import { ButcherPage } from '../../layouts/ButcherLayout'
import { useConversations, useMessages } from '../chat/api'
import { ChatThread } from '../chat/ChatThread'

const timeFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export function ButcherMessagesPage() {
  const conversations = useConversations()

  return (
    <ButcherPage>
      <h1 className="font-display text-[32px] font-bold">Messages</h1>
      {conversations.isError && <FormError message={conversations.error.message} />}
      {conversations.isSuccess && conversations.data.length === 0 && (
        <p className="rounded-2xl bg-white p-5 text-center text-lg text-muted">Aucun message pour l'instant.</p>
      )}
      <div className="grid gap-3 md:grid-cols-2">
      {conversations.data?.map((c) => (
        <Link
          key={c.id}
          to={`/boucher/messages/${c.id}`}
          className={`flex items-center gap-3 rounded-[18px] bg-white p-4 text-ink no-underline ${c.unread_count ? 'border-2 border-brand' : ''}`}
        >
          <div className="flex-1">
            <div className="text-xl font-bold">{c.client.name}</div>
            <div className="line-clamp-1 text-lg text-muted">{c.last_message?.body ?? 'Pas encore de message'}</div>
            {c.last_message && <div className="text-[15px] text-muted">{timeFormat.format(new Date(c.last_message.created_at))}</div>}
          </div>
          {c.unread_count > 0 && (
            <span className="flex size-9 items-center justify-center rounded-full bg-brand text-lg font-bold text-white" aria-label={`${c.unread_count} non lu`}>
              {c.unread_count}
            </span>
          )}
        </Link>
      ))}
      </div>
    </ButcherPage>
  )
}

export function ButcherChatPage() {
  const id = Number(useParams().id)
  const thread = useMessages(id)
  const client = thread.data?.conversation.client
  return (
    <ChatThread
      conversationId={id}
      title={client?.name ?? '…'}
      subtitle={client ? (client.client_type === 'restaurant' ? 'Restaurant' : 'Particulier') : undefined}
      backTo="/boucher/messages"
      large
      proposeOrder={client ? { clientAddress: client.address ?? null } : undefined}
    />
  )
}
