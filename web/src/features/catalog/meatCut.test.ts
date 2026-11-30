import { describe, expect, it } from 'vitest'
import { meatCut } from './meatCut'

const stock = (name: string, category: string | null = null) => ({ name, category, sale_type: 'stock' as const })

describe('meatCut', () => {
  it.each([
    [stock("Côtes d'agneau", 'Agneau'), 'cotes'],
    [stock("Gigot d'agneau", 'Agneau'), 'gigot'],
    [stock("Épaule d'agneau", 'Agneau'), 'epaule'],
    [stock('Viande hachée de bœuf', 'Bœuf'), 'hache'],
    [stock('Entrecôte', 'Bœuf'), 'steak'],
    [stock('Poulet fermier découpé', 'Volaille'), 'poulet'],
    [stock('Selle', 'Agneau'), 'cotes'],
    [stock('Joue', 'Bœuf'), 'steak'],
    [stock('Abats'), 'viande'],
    [{ name: 'Mouton entier', category: 'Bête entière', sale_type: 'on_order' as const }, 'bete-entiere'],
  ])('%o → %s', (product, expected) => {
    expect(meatCut(product)).toBe(expected)
  })
})
