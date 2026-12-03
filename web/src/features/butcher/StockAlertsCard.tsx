import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { StockAlert } from '../../api/types'
import { AlertIcon } from '../../components/icons/Alert'
import { CloseIcon } from '../../components/icons/nav'

/**
 * Stock alerts in one compact card instead of one banner per format; the list
 * opens in a bottom sheet with shortcuts to the stock and to a new arrival.
 */
export function StockAlertsCard({ alerts }: { alerts: StockAlert[] }) {
  const [open, setOpen] = useState(false)
  if (alerts.length === 0) return null

  const empty = alerts.filter((a) => a.stock_quantity === 0).length
  const low = alerts.length - empty
  const summary = [empty > 0 && `${empty} en rupture`, low > 0 && `${low} presque vide${low > 1 ? 's' : ''}`].filter(Boolean).join(' · ')

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-16 w-full items-center gap-3 rounded-2xl bg-[#FBEDEA] px-4 py-3 text-left text-[#6E1F14] transition hover:bg-[#F7DFD9] active:scale-[0.99]"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand">
          <AlertIcon />
        </span>
        <span className="flex-1">
          <span className="block text-lg font-bold">
            {alerts.length === 1 ? alerts[0].message : `Stock bas : ${alerts.length} formats`}
          </span>
          {alerts.length > 1 && <span className="block text-lg">{summary}</span>}
        </span>
        <span className="text-lg font-semibold text-brand">Voir</span>
      </button>
      {open && <AlertsSheet alerts={alerts} onClose={() => setOpen(false)} />}
    </>
  )
}

function AlertsSheet({ alerts, onClose }: { alerts: StockAlert[]; onClose: () => void }) {
  const closeButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    closeButton.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const sorted = [...alerts].sort((a, b) => a.stock_quantity - b.stock_quantity)

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <div onClick={onClose} className="absolute inset-0 animate-[sogo-fade_200ms_ease-out] bg-[#1E1916]/50" />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="alerts-title"
        className="relative flex max-h-[80dvh] w-full max-w-[480px] animate-[sogo-sheet-up_220ms_ease-out] flex-col rounded-t-[28px] bg-sand md:rounded-[28px] pb-[max(env(safe-area-inset-bottom),16px)] shadow-2xl"
      >
        <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-line" aria-hidden="true" />
        <div className="flex items-center gap-3 px-5 pt-3 pb-2">
          <h2 id="alerts-title" className="flex-1 font-display text-[24px] font-bold">
            Stock à surveiller
          </h2>
          <button
            ref={closeButton}
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex size-11 items-center justify-center rounded-xl bg-white text-ink transition hover:bg-sand-deep"
          >
            <CloseIcon />
          </button>
        </div>
        <ul className="flex-1 overflow-y-auto px-5">
          {sorted.map((alert) => (
            <li key={alert.bag_format_id} className="flex items-center gap-3 border-b border-[#E2D6C6] py-3 last:border-0">
              <span className="flex-1 text-lg">
                <span className="font-semibold">{alert.product_name}</span> {alert.weight_kg} kg
              </span>
              <span
                className={`rounded-full px-3 py-1 text-base font-bold ${
                  alert.stock_quantity === 0 ? 'bg-brand text-white' : 'bg-[#F6E4C4] text-[#6B4A0E]'
                }`}
              >
                {alert.stock_quantity === 0 ? 'Rupture' : `${alert.stock_quantity} sac${alert.stock_quantity > 1 ? 's' : ''}`}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex gap-2 px-5 pt-3">
          <Link
            to="/boucher/stock"
            className="flex h-14 flex-1 items-center justify-center rounded-2xl border-2 border-line bg-white text-lg font-semibold text-ink no-underline transition hover:border-ink"
          >
            Voir le stock
          </Link>
          <Link
            to="/boucher/stock/arrivage"
            className="flex h-14 flex-1 items-center justify-center rounded-2xl bg-brand text-lg font-bold text-white no-underline transition hover:bg-brand-dark hover:text-white"
          >
            Faire un arrivage
          </Link>
        </div>
      </section>
    </div>
  )
}
