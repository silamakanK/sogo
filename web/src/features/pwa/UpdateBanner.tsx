import { useRegisterSW } from 'virtual:pwa-register/react'

/** A new version was deployed: offer to reload instead of reloading in the middle of an order. */
export function UpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()
  if (!needRefresh) return null

  return (
    <div role="status" className="fixed inset-x-0 top-0 z-50 flex justify-center p-3">
      <div className="flex w-full max-w-[480px] items-center gap-3 rounded-2xl bg-ink p-3 pl-4 text-sand shadow-lg">
        <span className="flex-1 text-[15px]">Une nouvelle version de Sogo est prête.</span>
        <button type="button" onClick={() => setNeedRefresh(false)} className="h-11 px-2 text-[15px] text-[#CFC3B5]">
          Plus tard
        </button>
        <button type="button" onClick={() => updateServiceWorker(true)} className="h-11 rounded-xl bg-ochre px-3 text-[15px] font-semibold text-ink">
          Mettre à jour
        </button>
      </div>
    </div>
  )
}
