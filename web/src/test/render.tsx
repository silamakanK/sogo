import { vi } from 'vitest'
import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, type InitialEntry } from 'react-router-dom'
import { AuthProvider } from '../features/auth/AuthProvider'

export function renderWithProviders(ui: ReactElement, { route = '/' }: { route?: InitialEntry } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

type Handler = (init: RequestInit | undefined) => Response | Promise<Response>

/** Minimal fetch router: keys are "METHOD /path" relative to /api/v1. */
export function mockApi(routes: Record<string, Handler | unknown>) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input))
    const key = `${init?.method ?? 'GET'} ${url.pathname.replace('/api/v1', '')}`
    if (!(key in routes)) return jsonResponse({ error: `Unmocked ${key}` }, 500)
    const route = routes[key]
    return typeof route === 'function' ? (route as Handler)(init) : jsonResponse(route)
  })
}
