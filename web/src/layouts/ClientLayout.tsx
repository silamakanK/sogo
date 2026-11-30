import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import type { QueryClient } from '@tanstack/react-query'
import { useAuth } from '../features/auth/AuthContext'
import { CartProvider } from '../features/cart/CartProvider'
import { LiveProvider } from '../features/live/LiveProvider'
import { Notices } from '../features/live/Notices'

const TABS = [
  { to: '/', label: 'Catalogue', end: true },
  { to: '/commandes', label: 'Commandes', end: false },
  { to: '/messages', label: 'Messages', end: false },
  { to: '/compte', label: 'Compte', end: false },
]

function onClientMessage(message: Record<string, unknown>, queryClient: QueryClient) {
  if (message.type === 'order_updated') {
    queryClient.invalidateQueries({ queryKey: ['orders'] })
    queryClient.invalidateQueries({ queryKey: ['balance'] })
    return { text: String(message.message), tone: 'success' as const }
  }
  if (message.type === 'new_message') {
    queryClient.invalidateQueries({ queryKey: ['conversations'] })
    if (window.location.pathname.startsWith('/messages')) return null
    return { text: 'Nouveau message de votre boucher', tone: 'info' as const }
  }
  return null
}

/** Client space: page content above a fixed bottom navigation, live order statuses on top. */
export function ClientLayout() {
  const { user } = useAuth()
  return (
    <LiveProvider channel="OrdersChannel" onMessage={onClientMessage}>
      <CartProvider userId={user!.id}>
        <Notices />
        <Outlet />
      </CartProvider>
    </LiveProvider>
  )
}

export function ClientTabs() {
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-[#E2D6C6] bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex h-[76px] max-w-[430px] items-center justify-around text-xs">
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `flex h-11 min-w-16 items-center justify-center no-underline ${
                isActive ? 'font-semibold text-brand' : 'text-muted hover:text-ink'
              }`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

/** Standard client page: centred mobile column, room for the bottom tabs. */
export function ClientPage({ children, bottomSpace = 76 }: { children: ReactNode; bottomSpace?: number }) {
  return (
    <>
      <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col" style={{ paddingBottom: bottomSpace + 16 }}>
        {children}
      </main>
      <ClientTabs />
    </>
  )
}
