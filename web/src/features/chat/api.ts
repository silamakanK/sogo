import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { audioExtension } from '../../lib/recorder'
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

export type NewMessage = { body: string } | { audio: Blob; duration: number }

export function useSendMessage(conversationId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: NewMessage) => {
      let body: FormData | { body: string }
      if ('audio' in input) {
        body = new FormData()
        body.append('audio', input.audio, `vocal.${audioExtension(input.audio.type)}`)
        body.append('duration', String(Math.max(1, Math.round(input.duration))))
      } else {
        body = { body: input.body }
      }
      return (await api<{ message: Message }>(`/conversations/${conversationId}/messages`, { method: 'POST', body })).message
    },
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
