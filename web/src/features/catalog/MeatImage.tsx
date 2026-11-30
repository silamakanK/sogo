import beteEntiere from '../../assets/meats/bete-entiere.jpg'
import cotes from '../../assets/meats/cotes.jpg'
import epaule from '../../assets/meats/epaule.jpg'
import gigot from '../../assets/meats/gigot.jpg'
import hache from '../../assets/meats/hache.jpg'
import poulet from '../../assets/meats/poulet.jpg'
import steak from '../../assets/meats/steak.jpg'
import viande from '../../assets/meats/viande.jpg'
import type { Product } from '../../api/types'
import { meatCut, type MeatCut } from './meatCut'

// Photos under Creative Commons licences: see src/assets/meats/credits.json (shown on the account page).
const PHOTOS: Record<MeatCut, string> = {
  'bete-entiere': beteEntiere,
  steak,
  cotes,
  gigot,
  epaule,
  hache,
  poulet,
  viande,
}

export function MeatImage({ product, size = 56, className = '' }: {
  product: Pick<Product, 'name' | 'category' | 'sale_type'>
  size?: number
  className?: string
}) {
  const cut = meatCut(product)
  return (
    <img
      src={PHOTOS[cut]}
      data-cut={cut}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      className={`shrink-0 object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  )
}
