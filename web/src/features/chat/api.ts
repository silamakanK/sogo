import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { Conversation, Message } from '../../api/types'

export function useConversations(enabled = true) {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: async () => (await api<{ conversations: Conversation[] }>('/conversations')).conversations,
    enabled,
  })
}

export function useMessages(conversationId: number | undefined) {
  return useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => api<{ conversation: Conversation; messages: Message[] }>(`/conversations/${conversationId}/messages`),
    enabled: conversationId !== undefined,
  })
}

export function useSendMessage(conversationId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: string) =>
      (await api<{ message: Message }>(`/conversations/${conversationId}/messages`, { method: 'POST', body: { body } })).message,
    onSuccess: (message) => appendMessage(queryClient, message),
  })
}

export function useOpenConversation() {
  return useMutation({
    mutationFn: async (clientId: number) =>
      (await api<{ conversation: Conversation }>('/conversations', { method: 'POST', body: { client_id: clientId } })).conversation,
  })
}

type MessagesData = { conversation: Conversation; messages: Message[] }

/** Adds a message to the cached thread once, whether it comes from our POST or from the WebSocket. */
export function appendMessage(queryClient: ReturnType<typeof useQueryClient>, message: Message) {
  queryClient.setQueryData<MessagesData>(['messages', message.conversation_id], (data) =>
    data && !data.messages.some((m) => m.id === message.id) ? { ...data, messages: [...data.messages, message] } : data,
  )
  queryClient.invalidateQueries({ queryKey: ['conversations'] })
}
