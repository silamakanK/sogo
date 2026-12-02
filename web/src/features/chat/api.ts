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

/** Replaces a message that changed (an order card was answered). */
export function replaceMessage(queryClient: ReturnType<typeof useQueryClient>, message: Message) {
  queryClient.setQueryData<MessagesData>(['messages', message.conversation_id], (data) =>
    data ? { ...data, messages: data.messages.map((m) => (m.id === message.id ? message : m)) } : data,
  )
}

export interface ProposalInput {
  items: { bag_format_id?: number; product_id?: number; quantity: number }[]
  fulfillment: 'delivery' | 'pickup'
  delivery_address?: string
  requested_for: string
}

/** The butcher posts a "Commande créée par le boucher" card in the thread. */
export function useProposeOrder(conversationId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: ProposalInput) =>
      (await api<{ message: Message }>(`/conversations/${conversationId}/order_proposals`, { method: 'POST', body: input })).message,
    onSuccess: (message) => appendMessage(queryClient, message),
  })
}

/** confirm / decline (client) or withdraw (butcher). */
export function useAnswerProposal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, decision }: { id: number; decision: 'confirm' | 'decline' | 'withdraw' }) =>
      (await api<{ message: Message }>(`/order_proposals/${id}/answer`, { method: 'POST', body: { decision } })).message,
    onSuccess: (message) => {
      replaceMessage(queryClient, message)
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })
}
