import { FormError } from '../../components/FormError'
import { useConversations } from './api'
import { ChatThread } from './ChatThread'

export function ClientChatPage() {
  const conversations = useConversations()
  const conversation = conversations.data?.[0]

  if (conversations.isError) return <div className="p-5"><FormError message={conversations.error.message} /></div>
  if (!conversation) return <p className="p-10 text-center text-muted">Chargement…</p>
  return <ChatThread conversationId={conversation.id} title="Votre boucher" subtitle="Répond dès que possible" backTo="/commandes" />
}
