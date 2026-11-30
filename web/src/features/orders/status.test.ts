import { describe, expect, it } from 'vitest'
import type { Order } from '../../api/types'
import { progressSteps } from './status'

const base = { fulfillment: 'pickup', sale_type: 'on_order' } as Order

describe('progressSteps', () => {
  it('follows the on_order workflow', () => {
    expect(progressSteps({ ...base, status: 'ordered_from_supplier' }).map((s) => s.state))
      .toEqual(['done', 'done', 'todo', 'todo'])
    expect(progressSteps({ ...base, status: 'picked_up' }).map((s) => s.label))
      .toEqual(['Demandée', 'Commandée', 'Préparation', 'Retirée'])
  })
})
