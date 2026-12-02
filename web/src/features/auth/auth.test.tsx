import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../../routes/AppRoutes'
import { jsonResponse, mockApi, renderWithProviders } from '../../test/render'

const butcher = {
  id: 1, name: 'Moussa Diallo', email: null, phone: '0600000000',
  role: 'butcher', client_type: null, address: null, active: true,
}
const restaurant = { ...butcher, id: 2, name: 'Le Petit Zinc', role: 'client', client_type: 'restaurant' }

afterEach(() => vi.unstubAllGlobals())

describe('LoginPage', () => {
  it('validates the form before calling the API', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/connexion' })

    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))

    expect(await screen.findByText('Entrez votre numéro de téléphone')).toBeInTheDocument()
    expect(screen.getByText('Entrez votre mot de passe')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('logs the butcher in and opens the butcher space', async () => {
    const fetchMock = mockApi({
      'POST /auth/login': () => jsonResponse({ token: 'jwt-123', user: butcher }),
      'GET /butcher/today': {
        to_prepare: { count: 0, new_count: 0 }, to_deliver: { count: 0, pickup_count: 0 },
        to_collect: { count: 0, amount_cents: 0 }, alerts: [],
      },
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/connexion' })

    await userEvent.type(screen.getByLabelText('Téléphone'), '06 00 00 00 00')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'sogo1234')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))

    expect(await screen.findByRole('heading', { name: "Aujourd'hui" })).toBeInTheDocument()
    expect(localStorage.getItem('sogo.token')).toBe('jwt-123')
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toMatch(/\/api\/v1\/auth\/login$/)
    expect(JSON.parse(String(init?.body))).toEqual({ login: '06 00 00 00 00', password: 'sogo1234' })
  })

  it('shows the server error on wrong credentials', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ error: 'Téléphone ou mot de passe incorrect' }, 401)))
    renderWithProviders(<AppRoutes />, { route: '/connexion' })

    await userEvent.type(screen.getByLabelText('Téléphone'), '0600000000')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'mauvais')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Téléphone ou mot de passe incorrect')
    expect(localStorage.getItem('sogo.token')).toBeNull()
  })

  it('passes the selected account type to the signup page', async () => {
    renderWithProviders(<AppRoutes />, { route: '/connexion' })
    await userEvent.click(screen.getByRole('radio', { name: 'Particulier' }))
    await userEvent.click(screen.getByRole('link', { name: 'Créer un compte' }))

    expect(await screen.findByRole('heading', { name: 'Créer un compte' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Particulier' })).toHaveAttribute('aria-checked', 'true')
  })
})

describe('SignupPage', () => {
  it('requires an address for restaurants', async () => {
    vi.stubGlobal('fetch', vi.fn())
    renderWithProviders(<AppRoutes />, { route: '/inscription?type=restaurant' })

    await userEvent.type(screen.getByLabelText('Nom du restaurant'), 'Le Petit Zinc')
    await userEvent.type(screen.getByLabelText('Téléphone'), '0611111111')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'motdepasse')
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))

    expect(await screen.findByText('Adresse de livraison du restaurant requise')).toBeInTheDocument()
  })

  it('maps API validation errors onto the fields', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      jsonResponse({ error: 'Téléphone est déjà utilisé(e)', details: { phone: ['est déjà utilisé(e)'] } }, 422),
    ))
    renderWithProviders(<AppRoutes />, { route: '/inscription?type=individual' })

    await userEvent.type(screen.getByLabelText('Nom et prénom'), 'Awa Traoré')
    await userEvent.type(screen.getByLabelText('Téléphone'), '0644444444')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'motdepasse')
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))

    expect(await screen.findByText('est déjà utilisé(e)')).toBeInTheDocument()
  })

  it('creates the account and opens the client space', async () => {
    const fetchMock = mockApi({
      'POST /auth/signup': () => jsonResponse({ token: 'jwt-456', user: restaurant }, 201),
      'GET /products': { products: [] },
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/inscription' })

    await userEvent.type(screen.getByLabelText('Nom du restaurant'), 'Le Petit Zinc')
    await userEvent.type(screen.getByLabelText('Téléphone'), '0611111111')
    await userEvent.type(screen.getByLabelText('Adresse de livraison'), '8 rue Oberkampf')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'motdepasse')
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))

    expect(await screen.findByText('Le Petit Zinc')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Navigation principale' })).toBeInTheDocument()
    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body))
    expect(body.user).toMatchObject({ client_type: 'restaurant', name: 'Le Petit Zinc', address: '8 rue Oberkampf' })
    expect(body.user.email).toBeUndefined()
  })
})

describe('route guards', () => {
  it('sends anonymous visitors to the login page', async () => {
    renderWithProviders(<AppRoutes />, { route: '/boucher' })
    expect(await screen.findByRole('heading', { name: 'Bienvenue' })).toBeInTheDocument()
  })

  it('restores the session from a stored token', async () => {
    localStorage.setItem('sogo.token', 'jwt-123')
    vi.stubGlobal('fetch', mockApi({ 'GET /auth/me': { user: restaurant }, 'GET /products': { products: [] } }))
    renderWithProviders(<AppRoutes />, { route: '/boucher' })
    await waitFor(() => expect(screen.getByText('Le Petit Zinc')).toBeInTheDocument())
  })

  it('drops an invalid stored token', async () => {
    localStorage.setItem('sogo.token', 'expired')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ error: 'Connexion requise' }, 401)))
    renderWithProviders(<AppRoutes />, { route: '/' })
    expect(await screen.findByRole('heading', { name: 'Bienvenue' })).toBeInTheDocument()
    expect(localStorage.getItem('sogo.token')).toBeNull()
  })
})

describe('Google sign-up', () => {
  it('asks a new Google user for a phone and the account type, then opens the client space', async () => {
    localStorage.removeItem('sogo.token')
    const fetchMock = mockApi({
      'POST /auth/google/signup': () =>
        jsonResponse({ token: 'jwt-google', user: { id: 9, name: 'Awa', email: 'awa@gmail.com', phone: '0612345678', role: 'client', client_type: 'individual', address: null, active: true } }, 201),
      'GET /products': { products: [] },
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, {
      route: { pathname: '/inscription/google', state: { signupToken: 'signup-123', profile: { name: 'Awa', email: 'awa@gmail.com' } } },
    })

    expect(await screen.findByText(/awa@gmail.com/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: 'Particulier' }))
    await userEvent.type(screen.getByLabelText('Téléphone'), '0612345678')
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))

    await waitFor(() => expect(localStorage.getItem('sogo.token')).toBe('jwt-google'))
    const call = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/auth/google/signup'))!
    expect(JSON.parse(String(call[1]?.body))).toEqual({
      signup_token: 'signup-123',
      user: { client_type: 'individual', name: 'Awa', phone: '0612345678', whatsapp_opt_in: false },
    })
  })

  it('goes back to the login page without a Google sign-up in progress', async () => {
    localStorage.removeItem('sogo.token')
    renderWithProviders(<AppRoutes />, { route: '/inscription/google' })
    expect(await screen.findByRole('heading', { name: 'Bienvenue' })).toBeInTheDocument()
  })
})
