import { describe, expect, it } from 'vitest'
import { createApiClient } from '../src/api.ts'
import { sample } from '../src/sample.ts'

describe('API client response validation', () => {
  it('accepts a valid response', async () => {
    await expect(createApiClient(async () => sample).load()).resolves.toEqual(sample)
  })

  it.each([
    [null, 'dashboard'],
    [{ ...sample, customers: [{ ...sample.customers[0], email: 'invalid' }] }, 'customers[0].email'],
    [{ ...sample, orders: [{ ...sample.orders[0], status: 'Unknown' }] }, 'orders[0].status'],
    [{ ...sample, orders: [{ ...sample.orders[0], customerId: 'missing' }] }, 'orders.customerId'],
    [{ ...sample, orders: [{ ...sample.orders[0], items: [{ description: 'A', quantity: -1, unitPriceCents: 100 }] }] }, 'orders[0].items[0].quantity'],
    [{ ...sample, activity: [{ ...sample.activity[0], timestamp: 'yesterday' }] }, 'activity[0].timestamp'],
  ])('rejects invalid data at %j (%s)', async (payload, path) => {
    await expect(createApiClient(async () => payload).load()).rejects.toThrow(`Invalid dashboard data at ${path}.`)
  })

  it('validates mutation responses too', async () => {
    const client = createApiClient(async () => ({ customers: [], orders: [], activity: 'invalid' }))
    await expect(client.updateStatus('ORD-1003', 'Completed')).rejects.toThrow('Invalid dashboard data at activity.')
  })
})
