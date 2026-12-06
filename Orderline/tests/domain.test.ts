import { describe, expect, it } from 'vitest'
import { orderTotal } from '../src/domain.ts'

describe('orderTotal', () => {
  const input = {
    customerId: '1',
    items: [
      { description: 'A', unitPriceCents: 1999, quantity: 3 },
      { description: 'B', unitPriceCents: 250, quantity: 2 },
    ],
    discountPercent: 0,
  }

  it('adds unit prices multiplied by quantities', () => {
    expect(orderTotal(input)).toBe(6497)
  })

  it('applies a percentage to the subtotal and rounds once', () => {
    expect(orderTotal({ ...input, discountPercent: 15 })).toBe(5522)
    expect(orderTotal({ ...input, items: [{ description: 'A', unitPriceCents: 101, quantity: 1 }], discountPercent: 50 })).toBe(51)
    expect(orderTotal({ ...input, discountPercent: 100 })).toBe(0)
  })
})
