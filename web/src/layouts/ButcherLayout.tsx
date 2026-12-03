import type { ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import type { QueryClient } from '@tanstack/react-query'
import { LiveProvider } from '../features/live/LiveProvider'
import { Notices } from '../features/live/Notices'
import { useToday } from '../features/butcher/api'
import {
  AccountIcon, ArrivalIcon, CustomersIcon, MessagesIcon, MoneyIcon, OrdersIcon, ProductsIcon, RouteIcon, StatsIcon, StockIcon, TodayIcon,
} from '../components/icons/nav'
import { BottomTabs, SideNav, TopBar, type NavItem, type NavSection } from './AppNav'

const TODAY: NavItem = { to: '/boucher', label: "Aujourd'hui", icon: <TodayIcon />, end: true, also: '/boucher/commandes' }
const STOCK: NavItem = { to: '/boucher/stock', label: 'Stock', icon: <StockIcon />, end: true }
const ROUTE: NavItem = { to: '/boucher/tournee', label: 'Tournée', icon: <RouteIcon /> }
const MONEY: NavItem = { to: '/boucher/argent', label: 'Argent', icon: <MoneyIcon />, end: true }
const PRODUCTS: NavItem = { to: '/boucher/produits', label: 'Produits', icon: <ProductsIcon /> }

// Five tabs at the bottom (as in the brief); the menu lists every page.
// "Accueil" at the bottom so the five labels fit on a phone; the menu says "Aujourd'hui".
const TABS: NavItem[] = [{ ...TODAY, label: 'Accueil' }, { ...STOCK, end: false }, ROUTE, { ...MONEY, end: false }, PRODUCTS]
const SECTIONS: NavSection[] = [
  {
    title: 'Au quotidien',
    items: [
      { ...TODAY, also: undefined },
      { to: '/boucher/commandes', label: 'Commandes', icon: <OrdersIcon /> },
      STOCK,
      { to: '/boucher/stock/arrivage', label: 'Arrivage', icon: <ArrivalIcon /> },
      ROUTE,
    ],
  },
  {
    title: 'Gestion',
    items: [
      MONEY,
      { to: '/boucher/argent/stats', label: 'Statistiques', icon: <StatsIcon /> },
      PRODUCTS,
      { to: '/boucher/clients', label: 'Clients', icon: <CustomersIcon /> },
      { to: '/boucher/messages', label: 'Messages', icon: <MessagesIcon /> },
    ],
  },
  { title: 'Moi', items: [{ to: '/boucher/compte', label: 'Mon compte', icon: <AccountIcon /> }] },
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
      return { text: `${message.voice ? 'Nouveau message vocal' : 'Nouveau message'} de ${message.client_name}`, tone: 'info' as const }
    case 'settlement_reminder':
      return { text: String(message.message), tone: 'success' as const }
    default:
      return null
  }
}

/** Butcher space: big text (18 px minimum), five tabs at the bottom, live notices on top. */
export function ButcherLayout() {
  return (
    <LiveProvider channel="ButcherChannel" onMessage={onButcherMessage}>
      <Notices large />
      <Outlet />
      <BottomTabs items={TABS} label="Navigation boucher" maxWidth={480} />
    </LiveProvider>
  )
}

function ButcherTopBar() {
  const today = useToday()
  return <TopBar sections={SECTIONS} messagesTo="/boucher/messages" unread={today.data?.unread_messages ?? 0} accountTo="/boucher/compte" roleLabel="Boucher" />
}

function ButcherSideNav() {
  const today = useToday()
  return <SideNav sections={SECTIONS} roleLabel="Boucher" badges={{ '/boucher/messages': today.data?.unread_messages ?? 0 }} />
}

export function ButcherPage({ children }: { children: ReactNode }) {
  return (
    <>
      <ButcherSideNav />
      <div className="lg:pl-[264px]">
        <div className="mx-auto w-full max-w-[480px] md:max-w-3xl lg:max-w-5xl">
          <ButcherTopBar />
          <main className="flex min-h-dvh flex-col gap-4 px-5 pt-3 pb-28 text-lg md:px-8 lg:pt-10 lg:pb-12">{children}</main>
        </div>
      </div>
    </>
  )
}
