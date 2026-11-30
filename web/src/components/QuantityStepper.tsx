interface Props {
  quantity: number
  /** What is being counted, e.g. "Côtes d'agneau 10 kg". */
  name: string
  unit: 'sac' | 'bête'
  onAdd: () => void
  onRemove: () => void
  canAdd?: boolean
  tone?: 'light' | 'dark'
}

/** "− 2 +" control with 44 px touch targets, shared by the catalogue and the cart. */
export function QuantityStepper({ quantity, name, unit, onAdd, onRemove, canAdd = true, tone = 'light' }: Props) {
  const article = unit === 'sac' ? 'un sac' : 'une bête'
  const minus = tone === 'dark' ? 'border border-[#5E5249] bg-transparent text-sand' : 'border border-line bg-[#FBF7F1] text-ink'
  const plus = tone === 'dark' ? 'bg-ochre text-ink' : 'bg-brand text-white'
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Retirer ${article} : ${name}`}
        className={`size-11 rounded-xl text-lg font-semibold ${minus}`}
      >
        −
      </button>
      <span className="w-6 text-center font-semibold" aria-label={`Quantité : ${name}`}>
        {quantity}
      </span>
      <button
        type="button"
        onClick={onAdd}
        disabled={!canAdd}
        aria-label={`Ajouter ${article} : ${name}`}
        className={`size-11 rounded-xl text-lg font-semibold disabled:opacity-40 ${plus}`}
      >
        +
      </button>
    </div>
  )
}
