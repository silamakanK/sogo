import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ButcherStats, User } from '../../api/types'
import { AppRoutes } from '../../routes/AppRoutes'
import { mockApi, renderWithProviders } from '../../test/render'

const butcher: User = {
  id: 1, name: 'Moussa Diallo', email: null, phone: '0600000000', role: 'butcher', client_type: null, address: null, active: true,
}

function stats(period: ButcherStats['period'], revenue: number): ButcherStats {
  return {
    period, from: '2026-12-01', to: '2026-12-31', revenue_cents: revenue, previous_revenue_cents: 50_000,
    orders_count: 3, average_basket_cents: 19_833, bags_sold: 3, whole_animals: 1, cancelled_count: 1, unpaid_cents: 37_500,
    by_client_type: { restaurant: { revenue_cents: 37_500, orders_count: 2 }, individual: { revenue_cents: 22_000, orders_count: 1 } },
    series: [
      { label: '1', date: '2026-12-01', revenue_cents: 0 },
      { label: '2', date: '2026-12-02', revenue_cents: 34_500 },
    ],
    top_products: [{ name: "Côtes d'agneau", quantity: 3, revenue_cents: 37_500 }],
    top_customers: [{ id: 2, name: 'Le Petit Zinc', client_type: 'restaurant', orders_count: 2, revenue_cents: 37_500 }],
  }
}

beforeEach(() => localStorage.setItem('sogo.token', 'jwt'))
afterEach(() => vi.unstubAllGlobals())

describe('butcher statistics', () => {
  it('shows the month, its evolution, the split and the rankings, then switches period', async () => {
    const fetchMock = mockApi({ 'GET /auth/me': { user: butcher } })
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith('/butcher/stats')) {
        const period = url.searchParams.get('period') as ButcherStats['period']
        return new Response(JSON.stringify(stats(period, period === 'year' ? 900_000 : 59_500)), { status: 200 })
      }
      return fetchMock(input, init)
    }))
    renderWithProviders(<AppRoutes />, { route: '/boucher/argent/stats' })

    const hero = await screen.findByRole('region', { name: "Chiffre d'affaires" })
    expect(hero.textContent?.replace(/\s/g, ' ')).toContain('595,00 €')
    expect(hero).toHaveTextContent('+19 %')
    expect(hero).toHaveTextContent('par rapport au mois dernier')
    expect(screen.getByText('Restaurants').nextElementSibling).toHaveTextContent('2 commandes')
    expect(screen.getByRole('heading', { name: 'Produits les plus vendus' })).toBeInTheDocument()
    expect(screen.getByText('Le Petit Zinc')).toBeInTheDocument()
    expect(within(screen.getByRole('table', { hidden: true })).getAllByRole('row', { hidden: true })).toHaveLength(2)

    await userEvent.click(screen.getByRole('radio', { name: 'Année' }))
    expect((await screen.findByText(/9\s000,00\s€/)).closest('section')).toBe(screen.getByRole('region', { name: "Chiffre d'affaires" }))
  })

  it('is reached from the Argent tab', async () => {
    vi.stubGlobal('fetch', mockApi({ 'GET /auth/me': { user: butcher }, 'GET /butcher/settlements': { total_cents: 0, restaurants_count: 0, open: [], paid: [] } }))
    renderWithProviders(<AppRoutes />, { route: '/boucher/argent' })
    expect(await screen.findByRole('link', { name: 'Statistiques →' })).toHaveAttribute('href', '/boucher/argent/stats')
  })
})
