// @vitest-environment jsdom
import { beforeEach, expect, it } from 'vitest'
import { api } from '../src/api.ts'
import { orderTotal } from '../src/domain.ts'

beforeEach(() => localStorage.clear())

it('persists customer and order changes with their associated events', async () => {
  const initial = await api.load()
  const created = await api.saveCustomer({ name: 'Sam Lee', company: 'Grids', email: 'sam@example.com' })
  const customer = created.customers[0]
  await api.saveCustomer({ ...customer, company: 'Updated Company' }, customer.id)
  const ordered = await api.createOrder({
    customerId: customer.id,
    items: [{ productId: 'notebook-set', quantity: 3 }],
    discountPercent: 10,
  })
  const order = ordered.orders[0]
  expect(orderTotal(order)).toBe(4860)
  await api.updateStatus(order.id, 'Processing')
  await api.updateStatus(order.id, 'Completed')
  await api.updateStatus(order.id, 'Completed')

  const persisted = await api.load()
  expect(persisted.customers[0].company).toBe('Updated Company')
  expect(persisted.orders[0].status).toBe('Completed')
  expect(persisted.activity).toHaveLength(initial.activity.length + 6)
  expect(persisted.activity.slice(0, 6).map(({ message }) => message)).toEqual([
    `Changed ${order.id} status to completed.`,
    `Committed 3 units of Notebook set (NOTE-01) for ${order.id}. 21 available.`,
    `Changed ${order.id} status to processing.`,
    `Created order ${order.id}.`,
    'Updated customer Sam Lee.',
    'Added customer Sam Lee.',
  ])
})

it('leaves storage and activity untouched when a mutation fails validation', async () => {
  const initial = await api.load()
  await expect(api.createOrder({ customerId: 'missing', items: [], discountPercent: 0 })).rejects.toThrow()
  expect(await api.load()).toEqual(initial)
})

