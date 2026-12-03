import type { ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import type { QueryClient } from '@tanstack/react-query'
import { useAuth } from '../features/auth/AuthContext'
import { CartProvider } from '../features/cart/CartProvider'
import { LiveProvider } from '../features/live/LiveProvider'
import { Notices } from '../features/live/Notices'
import { AccountIcon, CatalogIcon, MessagesIcon, OrdersIcon, StockIcon } from '../components/icons/nav'
import { BottomTabs, SideNav, TopBar, type NavItem, type NavSection } from './AppNav'

const TABS: NavItem[] = [
  { to: '/', label: 'Catalogue', icon: <CatalogIcon />, end: true },
  { to: '/commandes', label: 'Commandes', icon: <OrdersIcon /> },
  { to: '/messages', label: 'Messages', icon: <MessagesIcon /> },
  { to: '/compte', label: 'Compte', icon: <AccountIcon /> },
]
const SECTIONS: NavSection[] = [
  {
    title: 'Commander',
    items: [TABS[0], { to: '/panier', label: 'Mon panier', icon: <StockIcon /> }, { ...TABS[1], label: 'Mes commandes' }],
  },
  { title: 'Mon espace', items: [{ ...TABS[2], label: 'Écrire au boucher' }, { ...TABS[3], label: 'Mon compte' }] },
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
  return <BottomTabs items={TABS} label="Navigation principale" maxWidth={430} textClass="text-[13px]" />
}

/** Standard client page: centred mobile column, room for the bottom tabs. */
function roleLabel(type: string | null | undefined) {
  return type === 'restaurant' ? 'Restaurant' : 'Particulier'
}

export function ClientPage({ children, bottomSpace = 78 }: { children: ReactNode; bottomSpace?: number }) {
  const { user } = useAuth()
  return (
    <>
      <SideNav sections={SECTIONS} roleLabel={roleLabel(user?.client_type)} />
      <div className="lg:pl-[264px]">
        <div className="mx-auto w-full max-w-[430px] md:max-w-3xl lg:max-w-6xl">
          <TopBar sections={SECTIONS} messagesTo="/messages" accountTo="/compte" roleLabel={roleLabel(user?.client_type)} />
          <main className="flex min-h-dvh flex-col md:px-3 lg:pt-8 lg:!pb-12" style={{ paddingBottom: bottomSpace + 16 }}>
            {children}
          </main>
        </div>
      </div>
      <ClientTabs />
    </>
  )
}
