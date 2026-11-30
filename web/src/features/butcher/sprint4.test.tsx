import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ButcherOrder, ButcherProduct, Customer, Settlement, User } from '../../api/types'
import { AppRoutes } from '../../routes/AppRoutes'
import { jsonResponse, mockApi, renderWithProviders } from '../../test/render'

const butcher: User = {
  id: 1, name: 'Moussa Diallo', email: null, phone: '0600000000', role: 'butcher', client_type: null, address: null, active: true,
}

function order(overrides: Partial<ButcherOrder> = {}): ButcherOrder {
  return {
    id: 12, status: 'ready', sale_type: 'stock', fulfillment: 'delivery', delivery_address: '8 rue Oberkampf',
    requested_for: null, total_cents: 25_000, paid_at: null, note: null, created_at: '2026-11-30T10:00:00Z', bags_count: 3,
    items: [], customer: { id: 2, name: 'Le Petit Zinc', phone: '0611111111', client_type: 'restaurant', address: null },
    available_events: [{ name: 'deliver', label: 'Livrée' }], ...overrides,
  }
}

const body = (call: unknown[]) => JSON.parse(String((call[1] as RequestInit).body))
const euros = (text: string | null | undefined) => text?.replace(/\s/g, ' ')

beforeEach(() => localStorage.setItem('sogo.token', 'jwt'))
afterEach(() => vi.unstubAllGlobals())

describe('route', () => {
  it('numbers deliveries, opens the itinerary and marks a cash delivery', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/delivery_route': {
        maps_url: 'https://www.google.com/maps/dir/?api=1&destination=x',
        orders: [
          order(),
          order({ id: 13, customer: { id: 5, name: 'Awa Traoré', phone: '0644444444', client_type: 'individual', address: null } }),
          order({ id: 14, status: 'validated', available_events: [] }),
        ],
      },
      'PATCH /butcher/orders/13/transition': () => jsonResponse({ order: order({ id: 13, status: 'delivered' }) }),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher/tournee' })

    expect(await screen.findByText(/3 livraisons aujourd'hui · 2 prêtes/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: "Ouvrir l'itinéraire" })).toHaveAttribute('href', expect.stringContaining('google.com/maps'))
    const second = screen.getByRole('listitem', { name: 'Livraison 2 : Awa Traoré' })
    await userEvent.click(within(second).getByRole('button', { name: 'Livrée et payée' }))
    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH')!
    expect(body(patch)).toEqual({ event: 'deliver' })
    expect(screen.getByRole('listitem', { name: /Livraison 3/ })).toHaveTextContent('Pas encore prête')
  })
})

describe('money', () => {
  const settlement: Settlement = {
    id: 9, week_start: new Date().toISOString().slice(0, 10), amount_cents: 29_500, status: 'open', paid_at: null, orders_count: 2,
    customer: { id: 2, name: 'Le Petit Zinc', phone: '0611111111' },
  }

  it('shows the total due and cashes a restaurant in two taps', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/settlements': { total_cents: 29_500, restaurants_count: 1, open: [settlement], paid: [] },
      'PATCH /butcher/settlements/9/pay': () => jsonResponse({ settlement: { ...settlement, status: 'paid' } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher/argent' })

    const total = await screen.findByRole('region', { name: 'Total dû' })
    await within(total).findByText(/295,00/)
    expect(euros(total.textContent)).toContain('295,00 €')
    expect(screen.getByText(/2 livraisons/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Encaissé' }))
    await userEvent.click(screen.getByRole('button', { name: /^Oui, 295,00/ }))
    expect(fetchMock.mock.calls.some(([url, init]) => init?.method === 'PATCH' && String(url).endsWith('/butcher/settlements/9/pay'))).toBe(true)
  })
})

describe('products', () => {
  const products: ButcherProduct[] = [
    {
      id: 1, name: "Côtes d'agneau", description: null, category: 'Agneau', sale_type: 'stock', unit_price_cents: null, active: true,
      bag_formats: [
        { id: 1, weight_kg: 5, price_cents: 6_500, stock_quantity: 6, alert_threshold: 3, below_threshold: false },
        { id: 2, weight_kg: 10, price_cents: 12_500, stock_quantity: 3, alert_threshold: 2, below_threshold: false },
      ],
    },
    { id: 6, name: 'Agneau entier', description: null, category: null, sale_type: 'on_order', unit_price_cents: 22_000, active: true, bag_formats: [] },
  ]

  it('updates prices and the alert threshold in euros', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/products': { products },
      'PATCH /butcher/products/1': () => jsonResponse({ product: products[0] }),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher/produits' })

    const form = await screen.findByRole('form', { name: "Côtes d'agneau" })
    expect(within(form).getByLabelText('Prix sac 5 kg')).toHaveValue('65,00')
    expect(within(form).getByLabelText('Prix sac 20 kg')).toHaveValue('')
    expect(within(form).getByLabelText("Seuil d'alerte")).toHaveValue('3')

    const price = within(form).getByLabelText('Prix sac 10 kg')
    await userEvent.clear(price)
    await userEvent.type(price, '130,50')
    await userEvent.click(within(form).getByRole('button', { name: 'Enregistrer' }))

    expect(await within(form).findByText('Enregistré')).toBeInTheDocument()
    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH')!
    expect(body(patch).product).toEqual({
      formats: [{ weight_kg: 5, price_cents: 6_500 }, { weight_kg: 10, price_cents: 13_050 }, { weight_kg: 20, price_cents: '' }],
      alert_threshold: 3,
    })
  })

  it('rejects a price that is not a number', async () => {
    vi.stubGlobal('fetch', mockApi({ 'GET /auth/me': { user: butcher }, 'GET /butcher/products': { products } }))
    renderWithProviders(<AppRoutes />, { route: '/boucher/produits' })
    const form = await screen.findByRole('form', { name: "Côtes d'agneau" })
    await userEvent.type(within(form).getByLabelText('Prix sac 20 kg'), 'abc')
    await userEvent.click(within(form).getByRole('button', { name: 'Enregistrer' }))
    expect(within(form).getByRole('alert')).toHaveTextContent('Prix du sac de 20 kg invalide')
  })

  it('creates a whole animal sold on order', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/products': { products },
      'POST /butcher/products': () => jsonResponse({ product: products[1] }, 201),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher/produits' })

    await userEvent.click(await screen.findByRole('button', { name: '+ Nouveau produit' }))
    const form = screen.getByRole('form', { name: 'Nouveau produit' })
    await userEvent.click(within(form).getByRole('radio', { name: 'Sur commande' }))
    await userEvent.type(within(form).getByLabelText('Nom'), 'Chevreau entier')
    await userEvent.type(within(form).getByLabelText('Prix de la bête'), '180')
    await userEvent.click(within(form).getByRole('button', { name: 'Créer le produit' }))

    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(body(post).product).toEqual({ name: 'Chevreau entier', sale_type: 'on_order', unit_price_cents: 18_000 })
  })
})

describe('customers', () => {
  it('searches and deactivates a client', async () => {
    const customer: Customer = {
      id: 3, name: 'Chez Fatou', email: null, phone: '0622222222', client_type: 'restaurant', address: '41 bd de Belleville',
      active: true, orders_count: 4,
    }
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/customers': { customers: [customer] },
      'PATCH /butcher/customers/3': () => jsonResponse({ customer: { ...customer, active: false } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher/clients' })

    const card = await screen.findByRole('article', { name: 'Chez Fatou' })
    expect(card).toHaveTextContent('Restaurant · 4 commandes')
    await userEvent.type(screen.getByRole('searchbox', { name: 'Chercher un client' }), 'fat')
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/butcher/customers?q=fat'))).toBe(true)

    const refreshed = await screen.findByRole('article', { name: 'Chez Fatou' })
    await userEvent.click(within(refreshed).getByRole('button', { name: 'Désactiver' }))
    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH')!
    expect(body(patch)).toEqual({ customer: { active: false } })
  })
})
