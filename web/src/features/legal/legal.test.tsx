import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Customer, User } from '../../api/types'
import { AppRoutes } from '../../routes/AppRoutes'
import { mockApi, renderWithProviders } from '../../test/render'

const shop = { name: 'Boucherie Diallo', address: '12 rue de Belleville, Paris', phone: '0145000000', siret: '12345678900012', vat_number: null }

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('legal pages', () => {
  it('shows the legal notice with the shop details, without signing in', async () => {
    vi.stubGlobal('fetch', mockApi({ 'GET /shop': { shop } }))
    renderWithProviders(<AppRoutes />, { route: '/mentions-legales' })

    expect(screen.getByRole('heading', { name: 'Mentions légales' })).toBeInTheDocument()
    expect(await screen.findByText('SIRET : 12345678900012')).toBeInTheDocument()
    expect(screen.getByText('12 rue de Belleville, Paris')).toBeInTheDocument()
  })

  it('links the privacy policy and terms from the sign-up page', async () => {
    vi.stubGlobal('fetch', mockApi({ 'GET /shop': { shop } }))
    renderWithProviders(<AppRoutes />, { route: '/inscription' })

    await userEvent.click(screen.getByRole('link', { name: 'politique de confidentialité' }))
    expect(screen.getByRole('heading', { name: 'Politique de confidentialité' })).toBeInTheDocument()
    expect(await screen.findAllByText(/par téléphone au 0145000000/)).not.toHaveLength(0)

    await userEvent.click(within(screen.getByRole('navigation', { name: 'Informations légales' })).getByRole('link', { name: 'Conditions de vente' }))
    expect(screen.getByRole('heading', { name: 'Conditions générales de vente' })).toBeInTheDocument()
    expect(screen.getByText(/exclues du droit de rétractation/)).toBeInTheDocument()
  })
})

describe('forgotten password', () => {
  it('tells the client to call the butcher, with his number', async () => {
    vi.stubGlobal('fetch', mockApi({ 'GET /shop': { shop } }))
    renderWithProviders(<AppRoutes />, { route: '/connexion' })

    await userEvent.click(screen.getByRole('button', { name: 'Mot de passe oublié ?' }))
    expect(screen.getByRole('status')).toHaveTextContent('Appelez votre boucher')
    expect(await screen.findByRole('link', { name: 'Appeler Boucherie Diallo · 0145000000' })).toHaveAttribute('href', 'tel:0145000000')
  })

  it('lets the butcher give a client a new password in two taps', async () => {
    const butcher: User = {
      id: 1, name: 'Moussa Diallo', email: null, phone: '0600000000', role: 'butcher', client_type: null, address: null, active: true,
    }
    const customer: Customer = {
      id: 3, name: 'Chez Fatou', email: null, phone: '0622222222', client_type: 'restaurant', address: null, active: true, orders_count: 4,
    }
    localStorage.setItem('sogo.token', 'jwt')
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/customers': { customers: [customer] },
      'POST /butcher/customers/3/reset_password': { password: 'k7mq2xpa' },
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher/clients' })

    const card = await screen.findByRole('article', { name: 'Chez Fatou' })
    await userEvent.click(within(card).getByRole('button', { name: 'Mot de passe oublié' }))
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
    await userEvent.click(within(card).getByRole('button', { name: 'Lui donner un nouveau mot de passe' }))

    const result = await within(card).findByRole('status')
    expect(result).toHaveTextContent('Nouveau mot de passe de Chez Fatou :k7mq2xpa')
    const sms = within(result).getByRole('link', { name: 'Envoyer par SMS' })
    expect(sms.getAttribute('href')).toMatch(/^sms:0622222222\?body=.*k7mq2xpa/)

    await userEvent.click(within(result).getByRole('button', { name: 'Fermer' }))
    expect(within(card).queryByText('k7mq2xpa')).not.toBeInTheDocument()
  })
})
