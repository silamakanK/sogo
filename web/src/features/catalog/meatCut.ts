import type { Product } from '../../api/types'

export const MEAT_CUTS = ['bete-entiere', 'steak', 'cotes', 'gigot', 'epaule', 'hache', 'poulet', 'viande'] as const
export type MeatCut = (typeof MEAT_CUTS)[number]

// Most specific first: "entrecôte" must match steak before "côte" matches chops.
const BY_NAME: [RegExp, MeatCut][] = [
  [/entier|entiere/, 'bete-entiere'],
  [/entrecote|steak|bavette|faux.?filet|rumsteck|onglet/, 'steak'],
  [/cote|cotelette|carre/, 'cotes'],
  [/gigot|souris/, 'gigot'],
  [/epaule|collier/, 'epaule'],
  [/hache|kefta|merguez/, 'hache'],
  [/poulet|volaille|cuisse|aile|dinde|canard/, 'poulet'],
]

const BY_CATEGORY: [RegExp, MeatCut][] = [
  [/entier|entiere/, 'bete-entiere'],
  [/agneau|mouton/, 'cotes'],
  [/boeuf|veau/, 'steak'],
  [/volaille/, 'poulet'],
]

function normalize(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').toLowerCase()
}

/** Picks the cut from the product name (côtes, gigot, épaule…), then from its category. */
export function meatCut(product: Pick<Product, 'name' | 'category' | 'sale_type'>): MeatCut {
  if (product.sale_type === 'on_order') return 'bete-entiere'
  const name = normalize(product.name)
  const category = normalize(product.category ?? '')
  return (
    BY_NAME.find(([pattern]) => pattern.test(name))?.[1] ??
    BY_CATEGORY.find(([pattern]) => pattern.test(category))?.[1] ??
    'viande'
  )
}
