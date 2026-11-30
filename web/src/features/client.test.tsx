import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Order, Product, User } from '../api/types'
import { AppRoutes } from '../routes/AppRoutes'
import { jsonResponse, mockApi, renderWithProviders } from '../test/render'

const restaurant: User = {
  id: 2, name: 'Le Petit Zinc', email: null, phone: '0611111111', role: 'client',
  client_type: 'restaurant', address: '8 rue Oberkampf', active: true,
}

const products: Product[] = [
  {
    id: 1, name: "Côtes d'agneau", description: null, category: 'Agneau', sale_type: 'stock', unit_price_cents: null,
    bag_formats: [
      { id: 11, weight_kg: 5, price_cents: 6_500, available: true, remaining: null },
      { id: 12, weight_kg: 10, price_cents: 12_500, available: true, remaining: null },
      { id: 13, weight_kg: 20, price_cents: 24_000, available: true, remaining: null },
    ],
  },
  {
    id: 2, name: 'Viande hachée', description: null, category: 'Bœuf', sale_type: 'stock', unit_price_cents: null,
    bag_formats: [
      { id: 21, weight_kg: 5, price_cents: 4_500, available: true, remaining: null },
      { id: 22, weight_kg: 10, price_cents: 8_500, available: true, remaining: 2 },
      { id: 23, weight_kg: 20, price_cents: 16_000, available: false, remaining: null },
    ],
  },
  { id: 3, name: 'Agneau entier', description: null, category: 'Bête entière', sale_type: 'on_order', unit_price_cents: 22_000, bag_formats: [] },
  { id: 4, name: 'Mouton entier', description: null, category: 'Bête entière', sale_type: 'on_order', unit_price_cents: 30_000, bag_formats: [] },
]

function order(overrides: Partial<Order>): Order {
  return {
    id: 1042, status: 'validated', sale_type: 'stock', fulfillment: 'delivery', delivery_address: '8 rue Oberkampf',
    requested_for: null, total_cents: 25_000, paid_at: null, note: null, created_at: '2026-11-28T10:00:00Z',
    bags_count: 3, items: [], ...overrides,
  }
}

const euros = (text: string | null) => text?.replace(/\s/g, ' ')

beforeEach(() => localStorage.setItem('sogo.token', 'jwt'))
afterEach(() => vi.unstubAllGlobals())

describe('catalogue', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', mockApi({ 'GET /auth/me': { user: restaurant }, 'GET /products': { products } }))
  })

  it('shows formats, low stock and unavailable bags', async () => {
    renderWithProviders(<AppRoutes />)
    const minced = (await screen.findByRole('heading', { name: 'Viande hachée' })).closest('article')!
    expect(within(minced).getByText('Plus que 2 sacs de 10 kg')).toBeInTheDocument()
    expect(within(minced).getByRole('button', { name: /20 kg.*Indisponible/s })).toBeDisabled()
  })

  it('adds a bag in one tap and shows the cart bar', async () => {
    renderWithProviders(<AppRoutes />)
    await userEvent.click(await screen.findByRole('button', { name: /sac de 10 kg de Côtes d'agneau/ }))
    await userEvent.click(screen.getByRole('button', { name: /sac de 10 kg de Côtes d'agneau/ }))

    const bar = screen.getByRole('link', { name: /Voir le panier/ })
    expect(euros(bar.textContent)).toContain('2 sacs')
    expect(euros(bar.textContent)).toContain('250,00 €')
  })

  it('lets the client lower the quantity from the catalogue', async () => {
    renderWithProviders(<AppRoutes />)
    const tile = await screen.findByRole('button', { name: /sac de 10 kg de Côtes d'agneau/ })
    await userEvent.click(tile)
    await userEvent.click(tile)
    await userEvent.click(tile)
    expect(screen.getByLabelText("Quantité : Côtes d'agneau 10 kg")).toHaveTextContent('3')

    await userEvent.click(screen.getByRole('button', { name: "Retirer un sac : Côtes d'agneau 10 kg" }))
    expect(screen.getByLabelText("Quantité : Côtes d'agneau 10 kg")).toHaveTextContent('2')
    expect(euros(screen.getByRole('link', { name: /Voir le panier/ }).textContent)).toContain('2 sacs')

    await userEvent.click(screen.getByRole('button', { name: "Retirer un sac : Côtes d'agneau 10 kg" }))
    await userEvent.click(screen.getByRole('button', { name: "Retirer un sac : Côtes d'agneau 10 kg" }))
    expect(screen.queryByLabelText("Quantité : Côtes d'agneau 10 kg")).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Voir le panier/ })).not.toBeInTheDocument()
  })

  it('shows an image for each cut of meat', async () => {
    renderWithProviders(<AppRoutes />)
    const chops = (await screen.findByRole('heading', { name: "Côtes d'agneau" })).closest('article')!
    const minced = screen.getByRole('heading', { name: 'Viande hachée' }).closest('article')!
    expect(chops.querySelector('img')).toHaveAttribute('data-cut', 'cotes')
    expect(minced.querySelector('img')).toHaveAttribute('data-cut', 'hache')
  })

  it('filters by category and search', async () => {
    renderWithProviders(<AppRoutes />)
    await userEvent.click(await screen.findByRole('button', { name: 'Bœuf' }))
    expect(screen.queryByRole('heading', { name: "Côtes d'agneau" })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Viande hachée' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Tout' }))
    await userEvent.type(screen.getByRole('searchbox', { name: 'Chercher une viande' }), 'cotes')
    expect(screen.getByRole('heading', { name: "Côtes d'agneau" })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Viande hachée' })).not.toBeInTheDocument()
  })

  it('lets the client request a whole animal', async () => {
    renderWithProviders(<AppRoutes />)
    await userEvent.click(await screen.findByRole('button', { name: 'Demander' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter une bête : Mouton entier' }))
    expect(euros(screen.getByRole('link', { name: /Voir le panier/ }).textContent)).toContain('1 bête')

    await userEvent.click(screen.getByRole('button', { name: 'Retirer une bête : Mouton entier' }))
    expect(screen.queryByRole('link', { name: /Voir le panier/ })).not.toBeInTheDocument()
  })
})

describe('cart', () => {
  it('sends the order and shows the confirmation', async () => {
    localStorage.setItem('sogo.cart.2', JSON.stringify({ 'bag:12': 2, 'animal:3': 1 }))
    const fetchMock = mockApi({
      'GET /auth/me': { user: restaurant },
      'GET /products': { products },
      'POST /orders': () => jsonResponse({ orders: [order({ id: 7 }), order({ id: 8, sale_type: 'on_order' })] }, 201),
      'GET /orders': { orders: [] },
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/panier' })

    expect(await screen.findByText(/Ajouté à votre solde de la semaine/)).toBeInTheDocument()
    expect(euros(screen.getByText(/Total ·/).textContent)).toContain('2 sacs · 1 bête')
    expect(screen.getByRole('radio', { name: 'Livraison' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByLabelText('Adresse de livraison')).toHaveValue('8 rue Oberkampf')

    await userEvent.click(screen.getByRole('button', { name: 'Valider la commande' }))

    expect(await screen.findByText('Commandes n° 7 et 8 envoyées au boucher.')).toBeInTheDocument()
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
    const body = JSON.parse(String(post[1]!.body))
    expect(body.order).toMatchObject({
      fulfillment: 'delivery',
      delivery_address: '8 rue Oberkampf',
      items: [{ bag_format_id: 12, quantity: 2 }, { product_id: 3, quantity: 1 }],
    })
    expect(body.order.requested_for).toEqual(expect.any(String))
    expect(JSON.parse(localStorage.getItem('sogo.cart.2')!)).toEqual({})
  })

  it('adjusts quantities and hides the address for a pickup', async () => {
    localStorage.setItem('sogo.cart.2', JSON.stringify({ 'bag:11': 1 }))
    vi.stubGlobal('fetch', mockApi({ 'GET /auth/me': { user: restaurant }, 'GET /products': { products } }))
    renderWithProviders(<AppRoutes />, { route: '/panier' })

    await userEvent.click(await screen.findByRole('button', { name: "Ajouter un sac : Côtes d'agneau 5 kg" }))
    expect(screen.getByLabelText("Quantité : Côtes d'agneau 5 kg")).toHaveTextContent('2')

    await userEvent.click(screen.getByRole('radio', { name: 'Je passe la chercher' }))
    expect(screen.queryByLabelText('Adresse de livraison')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: "Retirer un sac : Côtes d'agneau 5 kg" }))
    await userEvent.click(screen.getByRole('button', { name: "Retirer un sac : Côtes d'agneau 5 kg" }))
    expect(screen.getByText('Votre panier est vide.')).toBeInTheDocument()
  })

  it('shows the server error when the stock ran out meanwhile', async () => {
    localStorage.setItem('sogo.cart.2', JSON.stringify({ 'bag:12': 9 }))
    vi.stubGlobal('fetch', mockApi({
      'GET /auth/me': { user: restaurant },
      'GET /products': { products },
      'POST /orders': () => jsonResponse({ error: "Plus que 5 sac(s) de Côtes d'agneau 10 kg" }, 422),
    }))
    renderWithProviders(<AppRoutes />, { route: '/panier' })

    await userEvent.click(await screen.findByRole('button', { name: 'Valider la commande' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Plus que 5 sac(s)')
  })
})

describe('my orders', () => {
  it('shows progress for open orders and lets the client reorder', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: restaurant },
      'GET /orders': {
        orders: [
          order({ id: 1042, status: 'validated' }),
          order({ id: 1038, status: 'delivered', bags_count: 4 }),
        ],
      },
      'POST /orders/1038/reorder': () => jsonResponse({ orders: [order({ id: 1050, status: 'pending' })] }, 201),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/commandes' })

    const card = await screen.findByRole('article', { name: 'Commande n° 1042' })
    expect(within(card).getByText('En préparation')).toBeInTheDocument()
    expect(within(card).getByText('Préparation')).toHaveAttribute('aria-current', 'step')

    expect(screen.getByText('n° 1038 · 4 sacs')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Recommander la commande n° 1038' }))
    expect(await screen.findByText('Commande n° 1050 envoyée au boucher.')).toBeInTheDocument()
  })
})
