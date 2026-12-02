import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ButcherProduct, Conversation, Message, OrderProposal, User } from '../../api/types'
import { AppRoutes } from '../../routes/AppRoutes'
import { cableSubscriptions } from '../../test/setup'
import { jsonResponse, mockApi, renderWithProviders } from '../../test/render'

const client: User = { id: 2, name: 'Le Petit Zinc', email: null, phone: '0611111111', role: 'client', client_type: 'restaurant', address: '8 rue Oberkampf', active: true }
const butcher: User = { id: 1, name: 'Moussa', email: null, phone: '0600000000', role: 'butcher', client_type: null, address: null, active: true }
const conversation: Conversation = {
  id: 5, last_message_at: null, client: { id: 2, name: 'Le Petit Zinc', phone: '0611111111', client_type: 'restaurant', address: '8 rue Oberkampf' },
  last_message: null, unread_count: 0,
}
const proposal = (overrides: Partial<OrderProposal> = {}): OrderProposal => ({
  id: 3, status: 'pending', fulfillment: 'delivery', delivery_address: '8 rue Oberkampf', requested_for: null,
  lines: [{ label: "Côtes d'agneau 20 kg", quantity: 2, unit_price_cents: 24_000 }], total_cents: 48_000, order_ids: [], ...overrides,
})
const card = (p: OrderProposal): Message => ({ id: 40, conversation_id: 5, sender_id: 1, body: null, read_at: null, created_at: new Date().toISOString(), order_proposal: p })
const body = (call: unknown[]) => JSON.parse(String((call[1] as RequestInit).body))

beforeEach(() => {
  localStorage.setItem('sogo.token', 'jwt')
  cableSubscriptions.length = 0
})
afterEach(() => vi.unstubAllGlobals())

describe('order created by the butcher in the chat', () => {
  it('lets the client confirm it into an order', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: client },
      'GET /conversations': { conversations: [conversation] },
      'GET /conversations/5/messages': { conversation, messages: [card(proposal())] },
      'POST /order_proposals/3/answer': () => jsonResponse({ message: card(proposal({ status: 'confirmed', order_ids: [15] })), order_ids: [15] }),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/messages' })

    const box = await screen.findByRole('region', { name: 'Commande créée par le boucher' })
    expect(box).toHaveTextContent("2 × Côtes d'agneau 20 kg")
    expect(box.textContent?.replace(/\s/g, ' ')).toContain('480,00 €')
    await userEvent.click(within(box).getByRole('button', { name: 'Confirmer' }))

    expect(await within(box).findByRole('status')).toHaveTextContent('Confirmée · commande n° 15')
    const answer = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/order_proposals/3/answer'))!
    expect(body(answer)).toEqual({ decision: 'confirm' })
  })

  it('shows the butcher when the client answers, live', async () => {
    vi.stubGlobal('fetch', mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/today': { to_prepare: { count: 0, new_count: 0 }, to_deliver: { count: 0, pickup_count: 0 }, to_collect: { count: 0, amount_cents: 0 }, unread_messages: 0, alerts: [] },
      'GET /conversations/5/messages': { conversation, messages: [card(proposal())] },
    }))
    renderWithProviders(<AppRoutes />, { route: '/boucher/messages/5' })

    const box = await screen.findByRole('region', { name: 'Commande créée par le boucher' })
    expect(box).toHaveTextContent('En attente du client')
    expect(within(box).getByRole('button', { name: 'Retirer' })).toBeInTheDocument()

    const thread = cableSubscriptions.find((s) => JSON.stringify(s.channel).includes('ConversationChannel'))!
    act(() => thread.received({ type: 'message_updated', message: card(proposal({ status: 'confirmed', order_ids: [15] })) }))
    expect(await screen.findByText(/Confirmée · commande n° 15/)).toBeInTheDocument()
  })

  it('lets the butcher prepare an order from the chat', async () => {
    const products: ButcherProduct[] = [{
      id: 1, name: "Côtes d'agneau", description: null, category: 'Agneau', sale_type: 'stock', unit_price_cents: null, active: true,
      bag_formats: [{ id: 9, weight_kg: 20, price_cents: 24_000, stock_quantity: 5, alert_threshold: 1, below_threshold: false }],
    }]
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/today': { to_prepare: { count: 0, new_count: 0 }, to_deliver: { count: 0, pickup_count: 0 }, to_collect: { count: 0, amount_cents: 0 }, unread_messages: 0, alerts: [] },
      'GET /conversations/5/messages': { conversation, messages: [] },
      'GET /butcher/products': { products },
      'POST /conversations/5/order_proposals': () => jsonResponse({ message: card(proposal()) }, 201),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher/messages/5' })

    await userEvent.click(await screen.findByRole('button', { name: 'Préparer une commande pour ce client' }))
    const sheet = screen.getByRole('dialog', { name: 'Préparer une commande' })
    const add = await within(sheet).findByRole('button', { name: "Ajouter un sac : Côtes d'agneau 20 kg" })
    await userEvent.click(add)
    await userEvent.click(add)
    expect(within(sheet).getByLabelText('Adresse')).toHaveValue('8 rue Oberkampf')
    await userEvent.click(within(sheet).getByRole('button', { name: /Envoyer au client · 480,00/ }))

    expect(await screen.findByRole('region', { name: 'Commande créée par le boucher' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Préparer une commande' })).not.toBeInTheDocument()
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(body(post)).toMatchObject({ items: [{ bag_format_id: 9, quantity: 2 }], fulfillment: 'delivery', delivery_address: '8 rue Oberkampf' })
  })
})
