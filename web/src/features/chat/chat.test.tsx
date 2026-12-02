import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Conversation, Message, User } from '../../api/types'
import { AppRoutes } from '../../routes/AppRoutes'
import { cableSubscriptions } from '../../test/setup'
import { jsonResponse, mockApi, renderWithProviders } from '../../test/render'

const client: User = {
  id: 2, name: 'Le Petit Zinc', email: null, phone: '0611111111', role: 'client', client_type: 'restaurant', address: null, active: true,
}
const conversation: Conversation = {
  id: 5, last_message_at: null, client: { id: 2, name: 'Le Petit Zinc', phone: '0611111111', client_type: 'restaurant', address: null },
  last_message: null, unread_count: 0,
}
const message = (id: number, sender: number, text: string): Message => ({
  id, conversation_id: 5, sender_id: sender, body: text, read_at: null, created_at: new Date().toISOString(),
})

beforeEach(() => {
  localStorage.setItem('sogo.token', 'jwt')
  cableSubscriptions.length = 0
})
afterEach(() => vi.unstubAllGlobals())

describe('client chat', () => {
  it('sends a message and receives the reply live', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: client },
      'GET /conversations': { conversations: [conversation] },
      'GET /conversations/5/messages': { conversation, messages: [message(1, 2, 'Des côtes jeudi ?')] },
      'POST /conversations/5/messages': () => jsonResponse({ message: message(2, 2, 'Deux sacs de 20 kg') }, 201),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/messages' })

    expect(await screen.findByText('Des côtes jeudi ?')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Votre boucher' })).toBeInTheDocument()

    await userEvent.type(screen.getByRole('textbox', { name: 'Écrire un message' }), 'Deux sacs de 20 kg')
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer' }))
    expect(await screen.findByText('Deux sacs de 20 kg')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Écrire un message' })).toHaveValue('')

    const thread = cableSubscriptions.find((s) => JSON.stringify(s.channel).includes('ConversationChannel'))!
    act(() => thread.received({ type: 'message', message: message(3, 1, 'Oui, arrivage jeudi.') }))
    act(() => thread.received({ type: 'message', message: message(2, 2, 'Deux sacs de 20 kg') }))
    expect(await screen.findByText('Oui, arrivage jeudi.')).toBeInTheDocument()
    expect(screen.getAllByText('Deux sacs de 20 kg')).toHaveLength(1)
  })
})

describe('client live statuses', () => {
  it('refreshes orders and shows a notice when the butcher moves an order', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: client },
      'GET /orders': { orders: [] },
      'GET /me/balance': { amount_cents: 29_500, week_start: '2026-11-30', settlements: [] },
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/commandes' })

    const balance = await screen.findByRole('region', { name: 'Solde de la semaine' })
    expect(balance.textContent?.replace(/\s/g, ' ')).toContain('295,00 €')
    const before = fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/orders')).length

    const feed = cableSubscriptions.find((s) => s.channel === 'OrdersChannel')!
    act(() => feed.received({ type: 'order_updated', order_id: 12, status: 'ready', message: 'Commande n° 12 : prête' }))

    expect(await screen.findByRole('button', { name: 'Commande n° 12 : prête' })).toBeInTheDocument()
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/orders')).length).toBeGreaterThan(before)
  })
})
