import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { User, VoiceCommand } from '../../api/types'
import { AppRoutes } from '../../routes/AppRoutes'
import { jsonResponse, mockApi, renderWithProviders } from '../../test/render'

const butcher: User = {
  id: 1, name: 'Moussa Diallo', email: null, phone: '0600000000', role: 'butcher', client_type: null, address: null,
  active: true, whatsapp_opt_in: false,
}
const today = {
  to_prepare: { count: 0, new_count: 0 }, to_deliver: { count: 0, pickup_count: 0 },
  to_collect: { count: 0, amount_cents: 0 }, unread_messages: 0, alerts: [],
}
const proposal: VoiceCommand = {
  id: 7, transcript: 'ajoute dix sacs de côtes de dix kilos', status: 'proposed',
  summary: "Ajouter 10 sacs de Côtes d'agneau 10 kg au stock (3 → 13)", result: null, executed_at: null, created_at: '',
}

beforeEach(() => localStorage.setItem('sogo.token', 'jwt'))
afterEach(() => vi.unstubAllGlobals())

async function openAssistantAndType(text: string) {
  await userEvent.click(await screen.findByRole('button', { name: 'Parler à Sogo' }))
  const dialog = screen.getByRole('dialog', { name: 'Parler à Sogo' })
  // jsdom has no microphone: the assistant falls back to typing.
  await userEvent.type(within(dialog).getByLabelText('Votre demande'), text)
  await userEvent.click(within(dialog).getByRole('button', { name: 'Envoyer' }))
  return dialog
}

describe('Parler à Sogo', () => {
  it('shows what it understood and acts only after confirmation', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/today': today,
      'POST /butcher/voice_commands': () => jsonResponse({ voice_command: proposal }, 201),
      'POST /butcher/voice_commands/7/confirm': () =>
        jsonResponse({ voice_command: { ...proposal, status: 'executed', result: "Stock mis à jour : Côtes d'agneau 10 kg = 13 sacs" } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher' })

    const dialog = await openAssistantAndType('ajoute dix sacs de côtes de dix kilos')

    expect(await within(dialog).findByText("Ajouter 10 sacs de Côtes d'agneau 10 kg au stock (3 → 13)")).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/confirm'))).toBe(false)

    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmer' }))
    expect(await within(dialog).findByRole('status')).toHaveTextContent("C'est fait.")
    expect(within(dialog).getByText("Stock mis à jour : Côtes d'agneau 10 kg = 13 sacs")).toBeInTheDocument()
  })

  it('lists several requests of one sentence and confirms them together', async () => {
    const steps = ["Ajouter 5 sacs de Côtes d'agneau 10 kg au stock (3 → 8)", 'Ajouter 3 sacs de Viande hachée 5 kg au stock (1 → 4)']
    const several = { ...proposal, summary: steps.join('\n'), steps }
    vi.stubGlobal('fetch', mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/today': today,
      'POST /butcher/voice_commands': () => jsonResponse({ voice_command: several }, 201),
      'POST /butcher/voice_commands/7/confirm': () =>
        jsonResponse({ voice_command: { ...several, status: 'executed', result: "Stock mis à jour : Côtes d'agneau 10 kg = 8 sacs\nStock mis à jour : Viande hachée 5 kg = 4 sacs" } }),
    }))
    renderWithProviders(<AppRoutes />, { route: '/boucher' })

    const dialog = await openAssistantAndType("j'ai reçu 5 sacs de côtes et 3 de haché")
    const list = await within(dialog).findByRole('list', { name: 'Actions proposées' })
    expect(within(list).getAllByRole('listitem').map((li) => li.textContent)).toEqual([`1${steps[0]}`, `2${steps[1]}`])

    await userEvent.click(within(dialog).getByRole('button', { name: 'Tout confirmer (2)' }))
    expect(await within(dialog).findByText('Stock mis à jour : Viande hachée 5 kg = 4 sacs')).toBeInTheDocument()
    expect(within(dialog).getByText("Stock mis à jour : Côtes d'agneau 10 kg = 8 sacs")).toBeInTheDocument()
  })

  it('explains what is missing when it did not understand', async () => {
    vi.stubGlobal('fetch', mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/today': today,
      'POST /butcher/voice_commands': () => jsonResponse({
        voice_command: { ...proposal, status: 'not_understood', summary: null, transcript: 'ajoute des côtes', result: 'Quel format : 5, 10 ou 20 kg ?' },
      }, 201),
    }))
    renderWithProviders(<AppRoutes />, { route: '/boucher' })

    const dialog = await openAssistantAndType('ajoute des côtes')
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Quel format : 5, 10 ou 20 kg ?')
    expect(within(dialog).queryByRole('button', { name: 'Confirmer' })).not.toBeInTheDocument()
  })

  it('says when the assistant is not configured yet', async () => {
    vi.stubGlobal('fetch', mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/today': today,
      'POST /butcher/voice_commands': () => jsonResponse({ error: "L'assistant vocal n'est pas encore configuré" }, 503),
    }))
    renderWithProviders(<AppRoutes />, { route: '/boucher' })

    const dialog = await openAssistantAndType('ajoute')
    expect(await within(dialog).findByRole('alert')).toHaveTextContent("L'assistant vocal n'est pas encore configuré")
  })
})

describe('WhatsApp opt-in', () => {
  it('lets the butcher turn WhatsApp alerts on', async () => {
    const fetchMock = mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/today': today,
      'GET /features': { whatsapp: true, voice: true, google: false },
      'GET /butcher/shop': { shop: {} },
      'PATCH /me': () => jsonResponse({ user: { ...butcher, whatsapp_opt_in: true } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/boucher/compte' })

    const toggle = await screen.findByRole('switch', { name: 'Nouvelles commandes et alertes sur WhatsApp' })
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(toggle)

    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH')!
    expect(JSON.parse(String(patch[1]!.body))).toEqual({ user: { whatsapp_opt_in: true } })
    expect(await screen.findByRole('switch', { name: 'Nouvelles commandes et alertes sur WhatsApp' })).toHaveAttribute('aria-checked', 'true')
  })
  it('says WhatsApp is not switched on yet instead of a switch that does nothing', async () => {
    vi.stubGlobal('fetch', mockApi({
      'GET /auth/me': { user: butcher },
      'GET /butcher/today': today,
      'GET /features': { whatsapp: false, voice: true, google: false },
      'GET /butcher/shop': { shop: {} },
    }))
    renderWithProviders(<AppRoutes />, { route: '/boucher/compte' })
    expect(await screen.findByText(/Pas encore activé/)).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Nouvelles commandes et alertes sur WhatsApp' })).toBeDisabled()
  })

})
