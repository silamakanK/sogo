import logoUrl from '../assets/logo.svg'

export function Logo({ size = 52, withName = true }: { size?: number; withName?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <img src={logoUrl} width={size} height={size} alt={withName ? '' : 'Sogo'} />
      {withName && (
        <span className="font-display text-[40px] font-extrabold tracking-[-1px] text-brand">sogo</span>
      )}
    </div>
  )
}
