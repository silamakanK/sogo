import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Conversation, Message, User } from '../../api/types'
import { AppRoutes } from '../../routes/AppRoutes'
import { jsonResponse, mockApi, renderWithProviders } from '../../test/render'

const client: User = { id: 2, name: 'Awa', email: null, phone: '0644444444', role: 'client', client_type: 'individual', address: null, active: true }
const conversation: Conversation = {
  id: 5, last_message_at: null, client: { id: 2, name: 'Awa', phone: '0644444444', client_type: 'individual', address: null }, last_message: null, unread_count: 0,
}
const voice = (id: number, sender: number, duration: number): Message => ({
  id, conversation_id: 5, sender_id: sender, body: null, audio_duration: duration, read_at: null, created_at: new Date().toISOString(),
})

class FakeRecorder {
  static isTypeSupported = () => true
  mimeType = 'audio/webm'
  ondataavailable: ((event: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  start() {}
  stop() {
    this.ondataavailable?.({ data: new Blob(['voice'], { type: 'audio/webm' }) })
    this.onstop?.()
  }
}

beforeEach(() => localStorage.setItem('sogo.token', 'jwt'))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('voice messages', () => {
  it('records and sends a voice message from the microphone button', async () => {
    const getUserMedia = vi.fn(async () => ({ getTracks: () => [{ stop: vi.fn() }] }))
    vi.stubGlobal('MediaRecorder', FakeRecorder)
    vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { mediaDevices: { getUserMedia } }))
    const fetchMock = mockApi({
      'GET /auth/me': { user: client },
      'GET /conversations': { conversations: [conversation] },
      'GET /conversations/5/messages': { conversation, messages: [] },
      'POST /conversations/5/messages': () => jsonResponse({ message: voice(9, 2, 4) }, 201),
    })
    vi.stubGlobal('fetch', fetchMock)
    const now = vi.spyOn(Date, 'now')
    now.mockReturnValue(1_000_000)
    renderWithProviders(<AppRoutes />, { route: '/messages' })

    await userEvent.click(await screen.findByRole('button', { name: 'Enregistrer un message vocal' }))
    expect(screen.getByRole('status', { name: 'Enregistrement en cours' })).toBeInTheDocument()
    now.mockReturnValue(1_004_200)
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer le message vocal' }))

    expect(await screen.findByRole('button', { name: 'Écouter le message vocal' })).toBeInTheDocument()
    expect(screen.getByText('0:04')).toBeInTheDocument()
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
    const form = post[1]?.body as FormData
    expect(form.get('duration')).toBe('4')
    expect((form.get('audio') as File).name).toBe('vocal.webm')
    now.mockRestore()
  })

  it('cancels a recording without sending anything', async () => {
    vi.stubGlobal('MediaRecorder', FakeRecorder)
    vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [] }) } }))
    const fetchMock = mockApi({
      'GET /auth/me': { user: client },
      'GET /conversations': { conversations: [conversation] },
      'GET /conversations/5/messages': { conversation, messages: [] },
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/messages' })

    await userEvent.click(await screen.findByRole('button', { name: 'Enregistrer un message vocal' }))
    await userEvent.click(screen.getByRole('button', { name: "Annuler l'enregistrement" }))
    expect(screen.getByRole('button', { name: 'Enregistrer un message vocal' })).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
  })

  it('plays a received voice message, fetched with the session token', async () => {
    const play = vi.fn(async () => {})
    vi.stubGlobal('Audio', class { ontimeupdate = null; onended = null; currentTime = 0; duration = 4; play = play; pause = vi.fn() })
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:voice'), revokeObjectURL: vi.fn() }))
    const fetchMock = mockApi({
      'GET /auth/me': { user: client },
      'GET /conversations': { conversations: [conversation] },
      'GET /conversations/5/messages': { conversation, messages: [voice(3, 1, 75)] },
      'GET /conversations/5/messages/3/audio': () => new Response(new Blob(['voice'], { type: 'audio/webm' }), { status: 200 }),
    })
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<AppRoutes />, { route: '/messages' })

    expect(await screen.findByText('1:15')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Écouter le message vocal' }))
    await waitFor(() => expect(play).toHaveBeenCalled())
    expect(screen.getByRole('button', { name: 'Mettre en pause le message vocal' })).toBeInTheDocument()
    const audioCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/audio'))!
    expect((audioCall[1]?.headers as Record<string, string>).Authorization).toBe('Bearer jwt')
  })

  it('sizes the chat on the part of the screen visible above the keyboard', async () => {
    vi.stubGlobal('visualViewport', Object.assign(new EventTarget(), { height: 420, offsetTop: 0 }))
    vi.stubGlobal('fetch', mockApi({
      'GET /auth/me': { user: client },
      'GET /conversations': { conversations: [conversation] },
      'GET /conversations/5/messages': { conversation, messages: [] },
    }))
    renderWithProviders(<AppRoutes />, { route: '/messages' })
    const input = await screen.findByRole('textbox', { name: 'Écrire un message' })
    expect(input.closest('main')).toHaveStyle({ height: '420px' })
  })
})
