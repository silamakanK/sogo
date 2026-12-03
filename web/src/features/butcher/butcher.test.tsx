import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ButcherOrder, ButcherProduct, TodaySummary, User } from '../../api/types'
import { AppRoutes } from '../../routes/AppRoutes'
import { cableSubscriptions } from '../../test/setup'
import { jsonResponse, mockApi, renderWithProviders } from '../../test/render'

const butcher: User = {
  id: 1, name: 'Moussa Diallo', email: null, phone: '0600000000', role: 'butcher',
  client_type: null, address: null, active: true,
}

const today: TodaySummary = {
  to_prepare: { count: 5, new_count: 2 },
  to_deliver: { count: 3, pickup_count: 1 },
  to_collect: { count: 4, amount_cents: 123_400 },
  unread_messages: 2,
  alerts: [{ bag_format_id: 8, product_name: 'Viande hachée', weight_kg: 10, stock_quantity: 2, alert_threshold: 3,
             message: 'Viande hachée 10 kg : plus que 2 sacs' }],
}

function order(overrides: Partial<ButcherOrder> = {}): ButcherOrder {
  return {
    id: 12, status: 'pending', sale_type: 'stock', fulfillment: 'delivery', delivery_address: '8 rue Oberkampf',
    requested_for: null, total_cents: 25_000, paid_at: null, note: null, created_at: '2026-11-30T10:00:00Z', bags_count: 2,
    items: [{ id: 1, product_id: 1, bag_format_id: 2, product_name: "Côtes d'agneau", weight_kg: 10, quantity: 2,
              unit_price_cents: 12_500, subtotal_cents: 25_000 }],
    customer: { id: 2, name: 'Le Petit Zinc', phone: '0611111111', client_type: 'restaurant', address: '8 rue Oberkampf' },
    available_events: [{ name: 'validate', label: 'Valider' }, { name: 'refuse', label: 'Refuser' }, { name: 'cancel', label: 'Annuler' }],
    ...overrides,
  }
}

const products: ButcherProduct[] = [{
  id: 3, name: 'Viande hachée', description: null, category: 'Bœuf', sale_type: 'stock', unit_price_cents: null, active: true,
  bag_formats: [
    { id: 7, weight_kg: 5, price_cents: 4_500, stock_quantity: 6, alert_threshold: 2, below_threshold: false },
    { id: 8, weight_kg: 10, price_cents: 8_500, stock_quantity: 2, alert_threshold: 3, below_threshold: true },
  ],
}]

beforeEach(() => {
  localStorage.setItem('sogo.token', 'jwt')
  cableSubscriptions.length = 0
})
afterEach(() => vi.unstubAllGlobals())

describe("butcher's day", () => {
  it('shows the three tiles and the stock alerts', async () => {
    vi.stubGlobal('fetch', mockApi({ 'GET /auth/me': { user: butcher }, 'GET /butcher/today': today }))
    renderWithProviders(<AppRoutes />, { route: '/boucher' })

    await screen.findByText('2 nouvelles à valider')
    const prepare = screen.getByRole('link', { name: /À préparer/ })
    expect(prepare).toHaveTextContent('5')
    expect(screen.getByRole('link', { name: /À livrer/ })).toHaveTextContent('+ 1 retrait en boutique')
    expect(screen.getByRole('link', { name: /À encaisser/ }).textContent?.replace(/\s/g, ' ')).toContain('1 234,00 €')
    expect(screen.getByText('Viande hachée 10 kg : plus que 2 sacs')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Navigation boucher' })).toBeInTheDocument()
  })

  it('signs out from his account page in one tap', async () => {
    vi.stubGlobal('fetch', mockApi({
      'GET /auth/me': { user: butcher }, 'GET /butcher/today': today,
      'GET /butcher/shop': { shop: { name: null, address: null, phone: null, siret: null, vat_number: null, vat_rate: null, effective_vat_rate: '5.5' } },
    }))
    renderWithProviders(<AppRoutes />, { route: '/boucher/compte' })

    expect(await screen.findByRole('heading', { name: 'Mon compte' })).toBeInTheDocument()
    await userEvent.click(within(screen.getByRole('region', { name: 'Sécurité' })).getByRole('button', { name: 'Se déconnecter' }))

    expect(await screen.findByRole('heading', { name: 'Bienvenue' })).toBeInTheDocument()
    expect(localStorage.getItem('sogo.token')).toBeNull()
  })

  it('fills the shop details printed on invoices', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher }, 'GET /butcher/today': today,
      'GET /butcher/shop': { shop: { name: null, address: null, phone: null, siret: null, vat_number: null, vat_rate: null, effective_vat_rate: '5.5' } },
      'PATCH /butcher/shop': (init?: RequestInit) =>
        jsonResponse({ shop: { name: 'Boucherie Diallo', address: null, phone: null, siret: null, vat_number: null, vat_rate: '0.0', effective_vat_rate: '0.0', ...JSON.parse(String(init?.body)).shop } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher/compte' })

    const form = await screen.findByRole('form', { name: 'Ma boutique' })
    await userEvent.type(within(form).getByLabelText('Nom de la boutique'), 'Boucherie Diallo')
    await userEvent.click(within(form).getByRole('radio', { name: 'Pas de TVA' }))
    expect(within(form).getByText(/article 293 B du CGI/)).toBeInTheDocument()
    await userEvent.click(within(form).getByRole('button', { name: 'Enregistrer la boutique' }))

    expect(await within(form).findByText('Boutique enregistrée')).toBeInTheDocument()
    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH')!
    expect(JSON.parse(String(patch[1]?.body))).toEqual({ shop: { name: 'Boucherie Diallo', vat_rate: '0.0' } })
  })

  it('changes the password and keeps the butcher signed in with the new token', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/today': today,
      'GET /butcher/shop': { shop: { name: null, address: null, phone: null, siret: null, vat_number: null, vat_rate: null, effective_vat_rate: '5.5' } },
      'PATCH /me/password': { token: 'new-jwt', user: butcher },
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher/compte' })

    await userEvent.click(await screen.findByRole('button', { name: 'Changer mon mot de passe' }))
    const form = screen.getByRole('form', { name: 'Changer mon mot de passe' })
    await userEvent.type(within(form).getByLabelText('Mot de passe actuel'), 'passer123')
    await userEvent.type(within(form).getByLabelText('Nouveau mot de passe'), 'un-vrai-secret')
    await userEvent.type(within(form).getByLabelText('Confirmer le nouveau mot de passe'), 'autre-chose')
    await userEvent.click(within(form).getByRole('button', { name: 'Enregistrer' }))
    expect(await within(form).findByText('Les deux mots de passe ne sont pas identiques')).toBeInTheDocument()

    const confirmation = within(form).getByLabelText('Confirmer le nouveau mot de passe')
    await userEvent.clear(confirmation)
    await userEvent.type(confirmation, 'un-vrai-secret')
    await userEvent.click(within(form).getByRole('button', { name: 'Enregistrer' }))

    expect(await screen.findByText('Mot de passe changé. Vos autres appareils ont été déconnectés.')).toBeInTheDocument()
    expect(localStorage.getItem('sogo.token')).toBe('new-jwt')
    const call = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/me/password'))
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({
      current_password: 'passer123', password: 'un-vrai-secret', password_confirmation: 'un-vrai-secret',
    })
  })

  it('refreshes and shows a notice when a new order arrives live', async () => {
    const fetchMock = mockApi({ 'GET /auth/me': { user: butcher }, 'GET /butcher/today': today })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher' })
    await screen.findByRole('link', { name: /À préparer/ })
    const calls = fetchMock.mock.calls.length

    const feed = cableSubscriptions.find((s) => s.channel === 'ButcherChannel')!
    act(() => feed.received({ type: 'new_order', order_id: 42 }))

    expect(await screen.findByRole('button', { name: 'Nouvelle commande n° 42' })).toBeInTheDocument()
    expect(fetchMock.mock.calls.length).toBeGreaterThan(calls)
  })
})

describe('orders', () => {
  it('validates an order in one tap', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/orders': { orders: [order()] },
      'PATCH /butcher/orders/12/transition': () => jsonResponse({ order: order({ status: 'validated' }) }),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher/commandes' })

    const card = await screen.findByRole('article', { name: 'Commande n° 12' })
    expect(within(card).getByText("Côtes d'agneau 10 kg", { exact: false })).toBeInTheDocument()
    expect(within(card).getByRole('link', { name: 'Appeler' })).toHaveAttribute('href', 'tel:0611111111')

    await userEvent.click(within(card).getByRole('button', { name: 'Valider' }))

    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH')!
    expect(JSON.parse(String(patch[1]!.body))).toEqual({ event: 'validate' })
  })

  it('asks for a second tap before refusing', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/orders': { orders: [order()] },
      'PATCH /butcher/orders/12/transition': () => jsonResponse({ order: order({ status: 'refused' }) }),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher/commandes' })

    const card = await screen.findByRole('article', { name: 'Commande n° 12' })
    await userEvent.click(within(card).getByRole('button', { name: 'Refuser' }))
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(false)

    await userEvent.click(within(card).getByRole('button', { name: 'Confirmer le refus' }))
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(true)
  })

  it('shows why a validation is impossible', async () => {
    vi.stubGlobal('fetch', mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/orders': { orders: [order()] },
      'PATCH /butcher/orders/12/transition': () => jsonResponse({ error: 'Stock insuffisant : Côtes 10 kg' }, 422),
    }))
    renderWithProviders(<AppRoutes />, { route: '/boucher/commandes' })

    await userEvent.click(await screen.findByRole('button', { name: 'Valider' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Stock insuffisant')
  })
})

describe('stock', () => {
  it('highlights low stock and corrects a count', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/products': { products },
      'POST /butcher/stock_movements': () => jsonResponse({ stock_quantity: 1 }, 201),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher/stock' })

    const card = await screen.findByRole('region', { name: 'Viande hachée' })
    expect(within(card).getByText('Stock bas')).toBeInTheDocument()

    await userEvent.click(within(card).getByRole('button', { name: '2 sacs de 10 kg, corriger' }))
    await userEvent.click(screen.getByRole('button', { name: 'Un sac de moins' }))
    await userEvent.click(screen.getByRole('button', { name: 'Corriger à 1 sac' }))

    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(JSON.parse(String(post[1]!.body))).toEqual({ kind: 'adjustment', bag_format_id: 8, counted: 1 })
  })

  it('records an arrival with + taps', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/products': { products },
      'POST /butcher/stock_movements': () => jsonResponse({ bags: 3, movements: 2 }, 201),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher/stock/arrivage' })

    await userEvent.click(await screen.findByRole('button', { name: 'Ajouter un sac : Viande hachée 10 kg' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un sac : Viande hachée 10 kg' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un sac : Viande hachée 5 kg' }))
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer 3 sacs' }))

    expect(await screen.findByText('Arrivage enregistré : 3 sacs ajoutés.')).toBeInTheDocument()
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(JSON.parse(String(post[1]!.body))).toEqual({
      kind: 'arrival',
      items: [{ bag_format_id: 7, quantity: 1 }, { bag_format_id: 8, quantity: 2 }],
    })
  })
})
