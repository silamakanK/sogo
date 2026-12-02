import { Link } from 'react-router-dom'
import type { OrderProposal } from '../../api/types'
import { FormError } from '../../components/FormError'
import { CheckIcon } from '../../components/icons/nav'
import { formatCents } from '../../lib/money'
import { describeSlot } from '../cart/slots'
import { useAnswerProposal } from './api'

/** "Commande créée par le boucher": the client confirms it into a real order in one tap. */
export function OrderProposalCard({ proposal, viewer, large }: { proposal: OrderProposal; viewer: 'client' | 'butcher'; large: boolean }) {
  const answer = useAnswerProposal()
  const when = describeSlot(proposal.requested_for)
  const text = large ? 'text-lg' : 'text-[15px]'
  const busy = answer.isPending

  return (
    <section
      aria-label="Commande créée par le boucher"
      className={`w-[min(320px,85%)] rounded-2xl border border-[#E2D6C6] bg-white p-4 shadow-sm ${viewer === 'butcher' ? 'self-end' : 'self-start'}`}
    >
      <div className="text-[13px] font-bold tracking-wide text-success uppercase">Commande créée par le boucher</div>
      <ul className="mt-1.5 flex flex-col gap-0.5">
        {proposal.lines.map((line) => (
          <li key={line.label} className={`font-bold ${large ? 'text-xl' : 'text-[17px]'}`}>
            {line.quantity} × {line.label}
          </li>
        ))}
      </ul>
      <div className={`mt-1 text-muted ${text}`}>
        {proposal.fulfillment === 'delivery' ? 'Livraison' : 'Retrait en boutique'}
        {when ? ` ${when}` : ''} · {formatCents(proposal.total_cents)}
      </div>
      {proposal.fulfillment === 'delivery' && proposal.delivery_address && (
        <div className={`text-muted ${text}`}>{proposal.delivery_address}</div>
      )}

      <div className="mt-3 flex flex-col gap-2">
        <FormError message={answer.error?.message} />
        {proposal.status === 'pending' && viewer === 'client' && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => answer.mutate({ id: proposal.id, decision: 'confirm' })}
              className={`flex h-12 items-center justify-center gap-2 rounded-xl bg-success font-bold text-white shadow-[0_6px_16px_-8px_rgba(47,93,70,0.9)] transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 active:scale-[0.98] disabled:opacity-50 ${text}`}
            >
              {busy ? 'Un instant…' : 'Confirmer'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => answer.mutate({ id: proposal.id, decision: 'decline' })}
              className={`h-10 rounded-xl font-semibold text-muted transition hover:bg-sand hover:text-brand ${text}`}
            >
              Refuser
            </button>
          </>
        )}
        {proposal.status === 'pending' && viewer === 'butcher' && (
          <div className={`flex items-center justify-between gap-2 ${text}`}>
            <span className="text-muted">En attente du client</span>
            <button
              type="button"
              disabled={busy}
              onClick={() => answer.mutate({ id: proposal.id, decision: 'withdraw' })}
              className="h-11 rounded-xl px-3 font-semibold text-brand transition hover:bg-[#FBEDEA]"
            >
              Retirer
            </button>
          </div>
        )}
        {proposal.status === 'confirmed' && (
          <div role="status" className={`flex items-center gap-2 rounded-xl bg-[#E4EDE7] px-3 py-2 font-semibold text-success ${text}`}>
            <CheckIcon />
            Confirmée · commande n° {proposal.order_ids.join(' et ')}
            {viewer === 'client' && (
              <Link to="/commandes" className="ml-auto text-success underline">
                Suivre
              </Link>
            )}
          </div>
        )}
        {proposal.status === 'declined' && <div className={`text-muted ${text}`}>Refusée par le client</div>}
        {proposal.status === 'withdrawn' && <div className={`text-muted ${text}`}>Retirée par le boucher</div>}
      </div>
    </section>
  )
}
