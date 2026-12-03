import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import logoUrl from '../assets/logo.svg'
import { CloseIcon, LogoutIcon, MenuIcon, MessagesIcon } from '../components/icons/nav'
import { useAuth } from '../features/auth/AuthContext'
import { useMediaQuery } from '../lib/media'

export interface NavItem {
  to: string
  label: string
  icon: ReactNode
  end?: boolean
  /** Also highlighted on these paths (e.g. the orders list belongs to "Aujourd'hui"). */
  also?: string
}

export interface NavSection {
  title: string
  items: NavItem[]
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('')
}

/**
 * Top bar in the logo colours: menu button (opens every page), the brand, messages
 * with their unread count, and the person's initials.
 */
export function TopBar({ sections, messagesTo, unread = 0, accountTo, roleLabel }: {
  sections: NavSection[]
  messagesTo: string
  unread?: number
  accountTo?: string
  roleLabel: string
}) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const avatar = (
    <span className="flex size-11 items-center justify-center rounded-full bg-ochre font-display text-base font-extrabold text-ink ring-2 ring-white/30">
      {user ? initials(user.name) : ''}
    </span>
  )

  return (
    <>
      <div className="sticky top-0 z-30 px-3 pt-[max(env(safe-area-inset-top),10px)] pb-2 lg:hidden">
        <div className="flex h-16 items-center gap-2 rounded-[20px] bg-[linear-gradient(135deg,#8E2A1C,#5E1A11)] px-2.5 text-sand shadow-[0_8px_24px_-12px_rgba(94,26,17,0.7)]">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Ouvrir le menu"
            aria-expanded={open}
            className="flex size-11 items-center justify-center rounded-xl bg-white/10 transition hover:bg-white/20 active:scale-95 lg:hidden"
          >
            <MenuIcon />
          </button>
          <span className="flex flex-1 items-center gap-2 pl-1 lg:invisible">
            <img src={logoUrl} width={32} height={32} alt="" className="rounded-[9px] ring-2 ring-sand/70" />
            <span className="font-display text-[24px] leading-none font-extrabold tracking-[-0.5px]">sogo</span>
          </span>
          <Link
            to={messagesTo}
            aria-label={unread > 0 ? `Messages, ${unread} non lu${unread > 1 ? 's' : ''}` : 'Messages'}
            className="relative flex size-11 items-center justify-center rounded-xl bg-white/10 text-sand transition hover:bg-white/20 active:scale-95"
          >
            <MessagesIcon />
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ochre px-1 text-xs font-bold text-ink ring-2 ring-[#7A2317]">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </Link>
          {accountTo ? (
            <Link to={accountTo} aria-label="Mon compte" className="rounded-full transition active:scale-95">
              {avatar}
            </Link>
          ) : (
            <button type="button" onClick={() => setOpen(true)} aria-label="Mon compte et menu" className="rounded-full transition active:scale-95">
              {avatar}
            </button>
          )}
        </div>
      </div>
      <NavDrawer open={open} onClose={close} sections={sections} roleLabel={roleLabel} />
    </>
  )
}

function NavDrawer(props: { open: boolean; onClose: () => void; sections: NavSection[]; roleLabel: string }) {
  return props.open ? <DrawerPanel {...props} /> : null
}

function DrawerPanel({ onClose, sections, roleLabel }: { onClose: () => void; sections: NavSection[]; roleLabel: string }) {
  const { user, signOut } = useAuth()
  const { pathname } = useLocation()
  const openedOn = useRef(pathname)
  const closeButton = useRef<HTMLButtonElement>(null)

  // Close after navigating and on Escape; focus the close button when opening.
  useEffect(() => {
    if (pathname !== openedOn.current) onClose()
  }, [pathname, onClose])
  useEffect(() => {
    closeButton.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50">
      <div onClick={onClose} className="absolute inset-0 animate-[sogo-fade_200ms_ease-out] bg-[#1E1916]/50 backdrop-blur-[2px]" />
      <nav
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className="absolute inset-y-0 left-0 flex w-[300px] max-w-[85vw] animate-[sogo-slide-in_220ms_ease-out] flex-col bg-ink text-sand shadow-2xl"
      >
        <div className="flex items-center gap-2 px-4 pt-[max(env(safe-area-inset-top),16px)] pb-3">
          <img src={logoUrl} width={36} height={36} alt="" />
          <span className="flex-1 font-display text-[26px] font-extrabold">sogo</span>
          <button
            ref={closeButton}
            type="button"
            onClick={onClose}
            aria-label="Fermer le menu"
            className="flex size-11 items-center justify-center rounded-xl bg-white/10 transition hover:bg-white/20"
          >
            <CloseIcon />
          </button>
        </div>

        <NavSections sections={sections} />

        <div className="border-t border-white/10 px-3 pt-3 pb-[max(env(safe-area-inset-bottom),16px)]">
          {user && (
            <div className="flex items-center gap-3 px-2 pb-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-ochre font-display font-extrabold text-ink">{initials(user.name)}</span>
              <span className="min-w-0">
                <span className="block truncate text-lg font-semibold">{user.name}</span>
                <span className="block text-base text-[#A89A8B]">{roleLabel}</span>
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={signOut}
            className="flex h-13 w-full items-center gap-3 rounded-2xl px-3 text-lg font-semibold text-[#F2B8AC] transition hover:bg-white/10"
          >
            <LogoutIcon />
            Se déconnecter
          </button>
        </div>
      </nav>
    </div>
  )
}

function NavSections({ sections, compact = false, badges = {} }: { sections: NavSection[]; compact?: boolean; badges?: Record<string, number> }) {
  const { pathname } = useLocation()
  return (
    <div className="flex-1 overflow-y-auto px-3 pb-3">
      {sections.map((section) => (
        <div key={section.title} className={compact ? 'mt-2' : 'mt-3'}>
          <div className="px-3 pb-1.5 text-sm font-semibold tracking-wide text-[#A89A8B] uppercase">{section.title}</div>
          <ul className="flex flex-col gap-1">
            {section.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => {
                    const active = isActive || (item.also !== undefined && pathname.startsWith(item.also))
                    return `flex items-center gap-3 rounded-2xl px-3 no-underline transition ${compact ? 'h-11 text-base' : 'h-13 text-lg'} ${
                      active ? 'bg-ochre font-bold text-ink shadow-sm' : 'text-[#EDE3D6] hover:bg-white/10 hover:text-white'
                    }`
                  }}
                >
                  {item.icon}
                  <span className="flex-1">{item.label}</span>
                  {(badges[item.to] ?? 0) > 0 && (
                    <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-brand px-1.5 text-sm font-bold text-white">{badges[item.to]}</span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

/** Desktop (≥ 1024 px): the menu stays open on the left; the bottom tabs and the menu button disappear. */
export function SideNav({ sections, roleLabel, badges }: { sections: NavSection[]; roleLabel: string; badges?: Record<string, number> }) {
  const { user, signOut } = useAuth()
  const desktop = useMediaQuery('(min-width: 1024px)')
  if (!desktop) return null
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col bg-ink text-sand lg:flex" aria-label="Menu">
      <div className="flex items-center gap-2 px-5 pt-5 pb-1">
        <img src={logoUrl} width={36} height={36} alt="" />
        <span className="font-display text-[26px] font-extrabold">sogo</span>
      </div>
      <NavSections sections={sections} compact badges={badges} />
      <div className="border-t border-white/10 px-3 pt-3 pb-5">
        {user && (
          <div className="flex items-center gap-3 px-2 pb-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-ochre font-display font-extrabold text-ink">{initials(user.name)}</span>
            <span className="min-w-0">
              <span className="block truncate text-base font-semibold">{user.name}</span>
              <span className="block text-sm text-[#A89A8B]">{roleLabel}</span>
            </span>
          </div>
        )}
        <button
          type="button"
          onClick={signOut}
          className="flex h-12 w-full items-center gap-3 rounded-2xl px-3 text-base font-semibold text-[#F2B8AC] transition hover:bg-white/10"
        >
          <LogoutIcon />
          Se déconnecter
        </button>
      </div>
    </aside>
  )
}

/** Bottom tabs: an icon above each label, the current page on a tinted pill. */
export function BottomTabs({ items, label, maxWidth, textClass = 'text-base' }: { items: NavItem[]; label: string; maxWidth: number; textClass?: string }) {
  const { pathname } = useLocation()
  return (
    <nav aria-label={label} className="fixed inset-x-0 bottom-0 z-20 border-t border-[#E2D6C6] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <div className="mx-auto flex h-[78px] items-center justify-around gap-1 px-1.5" style={{ maxWidth }}>
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => {
              const active = isActive || (item.also !== undefined && pathname.startsWith(item.also))
              return `flex h-[62px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl ${textClass} no-underline transition duration-150 active:scale-95 ${
                active ? 'bg-[#FBEDEA] font-bold text-brand' : 'font-medium text-muted hover:bg-sand hover:text-ink'
              }`
            }}
          >
            {item.icon}
            <span className="max-w-full truncate px-0.5">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
