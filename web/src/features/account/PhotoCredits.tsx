import credits from '../../assets/meats/credits.json'

/** Attribution required by the Creative Commons licences of the product photos. */
export function PhotoCredits() {
  return (
    <details className="rounded-2xl bg-white px-4 py-3 text-[13px] text-muted">
      <summary className="cursor-pointer py-1 text-sm font-semibold text-ink">Crédits photos</summary>
      <ul className="mt-2 flex flex-col gap-1.5">
        {credits.map((c) => (
          <li key={c.cut}>
            <a href={c.source} target="_blank" rel="noreferrer">
              {c.title}
            </a>{' '}
            par {c.creator},{' '}
            <a href={c.license_url} target="_blank" rel="noreferrer">
              {c.license}
            </a>
            , recadrée
          </li>
        ))}
      </ul>
    </details>
  )
}
