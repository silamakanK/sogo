import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PdfButton } from './PdfButton'

describe('PdfButton', () => {
  beforeEach(() => {
    localStorage.setItem('sogo.token', 'jwt')
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:pdf'), revokeObjectURL: vi.fn() }))
  })
  afterEach(() => vi.unstubAllGlobals())

  it('downloads the PDF with the session token and the server file name', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(new Blob(['%PDF-1.4'], { type: 'application/pdf' }), {
        status: 200,
        headers: { 'Content-Disposition': 'inline; filename="facture-2026-000001.pdf"' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const clicked: HTMLAnchorElement[] = []
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this)
    })

    render(<PdfButton path="/orders/7/invoice" filename="facture.pdf" label="Facture" />)
    await userEvent.click(screen.getByRole('button', { name: 'Facture' }))

    expect(clicked[0]?.download).toBe('facture-2026-000001.pdf')
    expect(clicked[0]?.href).toBe('blob:pdf')
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toMatch(/\/api\/v1\/orders\/7\/invoice$/)
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer jwt')
    click.mockRestore()
  })

  it('says when the download failed', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'Non' }), { status: 403 })))
    render(<PdfButton path="/orders/7/invoice" filename="facture.pdf" label="Facture" />)
    await userEvent.click(screen.getByRole('button', { name: 'Facture' }))
    expect(await screen.findByText('Échec, réessayer')).toBeInTheDocument()
  })
})
