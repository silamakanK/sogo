import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Customer, TodaySummary, User } from '../api/types'
import { AppRoutes } from '../routes/AppRoutes'
import { jsonResponse, mockApi, renderWithProviders } from '../test/render'

const butcher: User = { id: 1, name: 'Moussa Diallo', email: null, phone: '0600000000', role: 'butcher', client_type: null, address: null, active: true }
const client: User = { id: 2, name: 'Awa Traoré', email: null, phone: '0644444444', role: 'client', client_type: 'individual', address: '15 rue de la Roquette', active: true }
const alert = (id: number, name: string, stock: number) => ({
  bag_format_id: id, product_name: name, weight_kg: 10, stock_quantity: stock, alert_threshold: 2,
  message: `${name} 10 kg : ${stock === 0 ? 'rupture' : `plus que ${stock} sac`}`,
})
const today: TodaySummary = {
  to_prepare: { count: 0, new_count: 0 }, to_deliver: { count: 0, pickup_count: 0 }, to_collect: { count: 0, amount_cents: 0 },
  unread_messages: 3,
  alerts: [alert(1, 'Gigot', 0), alert(2, 'Épaule', 0), alert(3, 'Poulet', 1)],
}
const body = (call: unknown[]) => JSON.parse(String((call[1] as RequestInit).body))

beforeEach(() => localStorage.setItem('sogo.token', 'jwt'))
afterEach(() => vi.unstubAllGlobals())

describe('top bar and menu', () => {
  it('lists every butcher page, shows unread messages and closes after navigating', async () => {
    vi.stubGlobal('fetch', mockApi({ 'GET /auth/me': { user: butcher }, 'GET /butcher/today': today, 'GET /butcher/customers': { customers: [] } }))
    renderWithProviders(<AppRoutes />, { route: '/boucher' })

    expect(await screen.findByRole('link', { name: 'Messages, 3 non lus' })).toHaveAttribute('href', '/boucher/messages')
    await userEvent.click(screen.getByRole('button', { name: 'Ouvrir le menu' }))
    const menu = screen.getByRole('dialog', { name: 'Menu' })
    for (const page of ["Aujourd'hui", 'Commandes', 'Stock', 'Arrivage', 'Tournée', 'Argent', 'Statistiques', 'Produits', 'Clients', 'Messages']) {
      expect(within(menu).getByRole('link', { name: page })).toBeInTheDocument()
    }
    expect(within(menu).getByRole('link', { name: "Aujourd'hui" })).toHaveAttribute('aria-current', 'page')

    await userEvent.click(within(menu).getByRole('link', { name: 'Clients' }))
    expect(await screen.findByRole('heading', { name: 'Mes clients' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument()
  })

  it('signs out from the menu with a second tap', async () => {
    vi.stubGlobal('fetch', mockApi({ 'GET /auth/me': { user: butcher }, 'GET /butcher/today': today }))
    renderWithProviders(<AppRoutes />, { route: '/boucher' })
    await userEvent.click(await screen.findByRole('button', { name: 'Ouvrir le menu' }))
    const menu = screen.getByRole('dialog', { name: 'Menu' })
    await userEvent.click(within(menu).getByRole('button', { name: 'Se déconnecter' }))
    expect(localStorage.getItem('sogo.token')).toBe('jwt')
    await userEvent.click(within(menu).getByRole('button', { name: 'Toucher encore pour se déconnecter' }))
    expect(await screen.findByRole('heading', { name: 'Bienvenue' })).toBeInTheDocument()
  })

  it('highlights the current tab at the bottom', async () => {
    vi.stubGlobal('fetch', mockApi({ 'GET /auth/me': { user: butcher }, 'GET /butcher/today': today }))
    renderWithProviders(<AppRoutes />, { route: '/boucher' })
    const tabs = await screen.findByRole('navigation', { name: 'Navigation boucher' })
    expect(within(tabs).getByRole('link', { name: 'Accueil' })).toHaveAttribute('aria-current', 'page')
    expect(within(tabs).getByRole('link', { name: 'Stock' })).not.toHaveAttribute('aria-current')
  })
})

describe('stock alerts', () => {
  it('sums them up in one card and lists them in a sheet', async () => {
    vi.stubGlobal('fetch', mockApi({ 'GET /auth/me': { user: butcher }, 'GET /butcher/today': today }))
    renderWithProviders(<AppRoutes />, { route: '/boucher' })

    const card = await screen.findByRole('button', { name: /Stock bas : 3 formats/ })
    expect(card).toHaveTextContent('2 en rupture · 1 presque vide')
    expect(screen.queryByText('Gigot 10 kg : rupture')).not.toBeInTheDocument()

    await userEvent.click(card)
    const sheet = screen.getByRole('dialog', { name: 'Stock à surveiller' })
    expect(within(sheet).getAllByRole('listitem')).toHaveLength(3)
    expect(within(sheet).getByRole('link', { name: 'Faire un arrivage' })).toHaveAttribute('href', '/boucher/stock/arrivage')
    await userEvent.click(within(sheet).getByRole('button', { name: 'Fermer' }))
    expect(screen.queryByRole('dialog', { name: 'Stock à surveiller' })).not.toBeInTheDocument()
  })
})

describe('editing details', () => {
  it('lets a customer correct their own details', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: client },
      'PATCH /me': (init?: RequestInit) => jsonResponse({ user: { ...client, ...JSON.parse(String(init?.body)).user } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/compte' })

    await userEvent.click(await screen.findByRole('button', { name: 'Modifier' }))
    const form = screen.getByRole('form', { name: 'Modifier mes informations' })
    const address = within(form).getByLabelText('Adresse de livraison')
    await userEvent.clear(address)
    await userEvent.type(address, '2 rue Neuve')
    await userEvent.click(within(form).getByRole('button', { name: 'Enregistrer' }))

    expect(await screen.findByText('2 rue Neuve')).toBeInTheDocument()
    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH')!
    expect(body(patch).user).toMatchObject({ name: 'Awa Traoré', phone: '0644444444', email: null, address: '2 rue Neuve' })
  })

  it('lets the butcher edit a customer', async () => {
    const customer: Customer = { id: 3, name: 'Chez Fatou', email: null, phone: '0622222222', client_type: 'restaurant', address: null, active: true, orders_count: 4 }
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/today': today,
      'GET /butcher/customers': { customers: [customer] },
      'PATCH /butcher/customers/3': () => jsonResponse({ customer: { ...customer, phone: '0633333333' } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher/clients' })

    await userEvent.click(await screen.findByRole('button', { name: 'Modifier Chez Fatou' }))
    const form = screen.getByRole('form', { name: 'Modifier Chez Fatou' })
    const phone = within(form).getByLabelText('Téléphone')
    await userEvent.clear(phone)
    await userEvent.type(phone, '0633333333')
    await userEvent.click(within(form).getByRole('button', { name: 'Enregistrer' }))

    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH')!
    expect(body(patch).customer).toMatchObject({ phone: '0633333333', client_type: 'restaurant', email: null, address: null })
    expect(await screen.findByRole('article', { name: 'Chez Fatou' })).toBeInTheDocument()
  })
})
