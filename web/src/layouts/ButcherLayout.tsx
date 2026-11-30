import type { ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import type { QueryClient } from '@tanstack/react-query'
import { LiveProvider } from '../features/live/LiveProvider'
import { Notices } from '../features/live/Notices'

const TABS: { to: string; label: string; end: boolean; also?: string }[] = [
  // The orders list is reached from the Today tiles, so it keeps "Aujourd'hui" highlighted.
  { to: '/boucher', label: "Aujourd'hui", end: true, also: '/boucher/commandes' },
  { to: '/boucher/stock', label: 'Stock', end: false },
  { to: '/boucher/tournee', label: 'Tournée', end: false },
  { to: '/boucher/argent', label: 'Argent', end: false },
  { to: '/boucher/produits', label: 'Produits', end: false },
]

function onButcherMessage(message: Record<string, unknown>, queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: ['butcher'] })
  if (message.type === 'new_message') queryClient.invalidateQueries({ queryKey: ['conversations'] })
  switch (message.type) {
    case 'new_order':
      return { text: `Nouvelle commande n° ${message.order_id}`, tone: 'info' as const }
    case 'stock_alert':
      return { text: (message.alert as { message: string }).message, tone: 'alert' as const }
    case 'new_message':
      return { text: `Nouveau message de ${message.client_name}`, tone: 'info' as const }
    case 'settlement_reminder':
      return { text: String(message.message), tone: 'success' as const }
    default:
      return null
  }
}

/** Butcher space: big text (18 px minimum), five tabs at the bottom, live notices on top. */
export function ButcherLayout() {
  const { pathname } = useLocation()
  return (
    <LiveProvider channel="ButcherChannel" onMessage={onButcherMessage}>
      <Notices large />
      <Outlet />
      <nav
        aria-label="Navigation boucher"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-[#E2D6C6] bg-white pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto flex h-20 max-w-[480px] items-center justify-around">
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `flex h-12 items-center  justify-center px-1 text-lg no-underline ${
                  isActive || (tab.also !== undefined && pathname.startsWith(tab.also)) ? 'font-bold text-brand' : 'text-muted hover:text-ink'
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </LiveProvider>
  )
}

export function ButcherPage({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-4 px-5 pt-[52px] pb-28 text-lg">
      {children}
    </main>
  )
}
