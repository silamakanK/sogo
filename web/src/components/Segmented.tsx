interface Option<T extends string> {
  value: T
  label: string
}

interface Props<T extends string> {
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}

export function Segmented<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-[14px] bg-sand-deep p-1">
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={`h-12 flex-1 rounded-[11px] text-[15px] transition-colors ${
              active ? 'bg-white font-semibold text-ink shadow-sm' : 'font-medium text-muted'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
