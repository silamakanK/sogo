import { useState } from 'react'
import { usePublicShop } from '../../lib/shop'

/** No e-mail or SMS service: the butcher gives a new password from the client's card (Mes clients). */
export function ForgotPassword() {
  const [open, setOpen] = useState(false)
  const shop = usePublicShop({ enabled: open })
  const phone = shop.data?.phone

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="-mt-3 self-end text-sm font-semibold text-brand hover:underline">
        Mot de passe oublié ?
      </button>
    )
  }

  return (
    <div role="status" className="-mt-2 flex flex-col gap-3 rounded-2xl bg-sand-deep p-4 text-[15px]">
      <p>
        Appelez votre boucher : il vous donne un nouveau mot de passe en quelques secondes. Vous pourrez ensuite le changer dans
        « Mon compte ».
      </p>
      {phone && (
        <a
          href={`tel:${phone}`}
          className="flex h-12 items-center justify-center rounded-[14px] bg-brand font-semibold text-white no-underline hover:text-white"
        >
          Appeler {shop.data?.name ?? 'la boucherie'} · {phone}
        </a>
      )}
      {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
        <p className="text-muted">Vous avez créé votre compte avec Google ? Utilisez « Continuer avec Google ».</p>
      )}
    </div>
  )
}
