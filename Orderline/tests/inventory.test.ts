// @vitest-environment jsdom
import { beforeEach, expect, it } from 'vitest'
import { api } from '../src/api.ts'
import { orderTotal } from '../src/domain.ts'
import { sample } from '../src/sample.ts'

beforeEach(() => localStorage.clear())

it('rejects insufficient aggregate stock without committing any line or event', async () => {
  const pending = await api.createOrder({ customerId: '1', discountPercent: 0, items: [
    { productId: 'notebook-set', quantity: 2 },
    { productId: 'desk-organizer', quantity: 5 },
    { productId: 'desk-organizer', quantity: 4 },
  ] })
  await expect(api.updateStatus(pending.orders[0].id, 'Processing')).rejects.toThrow('9 needed, 8 available')
  await expect(api.load()).resolves.toEqual(pending)
})

it('deducts all products once and restores each exactly once on cancellation', async () => {
  const pending = await api.createOrder({ customerId: '1', discountPercent: 10, items: [
    { productId: 'desk-organizer', quantity: 2 },
    { productId: 'desk-organizer', quantity: 2 },
    { productId: 'notebook-set', quantity: 1 },
  ] })
  const { id } = pending.orders[0]
  expect(pending.products).toEqual(sample.products)
  await expect(api.updateStatus(id, 'Completed')).rejects.toThrow('cannot move')
  const [committed, repeated] = await Promise.all([api.updateStatus(id, 'Processing'), api.updateStatus(id, 'Processing')])
  expect(repeated).toEqual(committed)
  expect(committed.products.map(({ stock }) => stock)).toEqual([4, 23, 4])
  const [cancelled, repeatCancellation] = await Promise.all([api.updateStatus(id, 'Cancelled'), api.updateStatus(id, 'Cancelled')])
  expect(repeatCancellation).toEqual(cancelled)
  expect(cancelled.products).toEqual(sample.products)
  expect(cancelled.activity.filter(({ kind }) => kind === 'stock')).toHaveLength(4)
  await expect(api.updateStatus(id, 'Processing')).rejects.toThrow('cannot move')
})

it('preserves pre-catalog records and never matches legacy lines by name', async () => {
  const { customers, orders, activity } = sample
  localStorage.setItem('typed-operations-dashboard.v1', JSON.stringify({ customers, orders, activity }))
  const migrated = await api.load()
  expect(migrated).toEqual(sample)
  const cancelled = await api.updateStatus('ORD-1003', 'Cancelled')
  expect(cancelled.products).toEqual(sample.products)
  expect(cancelled.activity.slice(1)).toEqual(activity)
})

it('validates product changes and preserves historical prices and names', async () => {
  const input = { name: 'Pen', sku: ' pen-01 ', unitPriceCents: 250 }
  const created = await api.addProduct(input, 3)
  const product = created.products[0]
  expect(product.sku).toBe('PEN-01')
  await expect(api.addProduct({ ...input, sku: 'Pen-01' }, 0)).rejects.toThrow('already in use')
  await expect(api.addProduct({ ...input, sku: 'OTHER', unitPriceCents: 12.5 }, 0)).rejects.toThrow('unitPriceCents')
  await expect(api.replenish(product.id, -1)).rejects.toThrow('replenishment.quantity')
  const ordered = await api.createOrder({ customerId: '1', items: [{ productId: product.id, quantity: 2 }], discountPercent: 10 })
  await api.editProduct(product.id, { ...input, name: 'Marker', unitPriceCents: 500 })
  const replenished = await api.replenish(product.id, 4)
  expect(replenished.products[0].stock).toBe(7)
  expect(replenished.activity[0].kind).toBe('stock')
  expect(replenished.orders[0]).toEqual(ordered.orders[0])
  expect(orderTotal(replenished.orders[0])).toBe(450)
})
