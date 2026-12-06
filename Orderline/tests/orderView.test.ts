import { expect, it } from 'vitest'
import { defaultOrderControls, visibleOrders } from '../src/orderView.ts'
import { sample } from '../src/sample.ts'

it('sorts a copy by creation date and discounted totals', () => {
  const [first, second, third] = sample.orders
  const orders = Object.freeze([third, first, second])
  const names = new Map(sample.customers.map(({ id, name }) => [id, name]))
  expect(visibleOrders(orders, names, defaultOrderControls)).toEqual([first, second, third])
  expect(visibleOrders(orders, names, { ...defaultOrderControls, sort: 'highest' })).toEqual([second, third, first])
  expect(visibleOrders(orders, names, { ...defaultOrderControls, sort: 'lowest' })).toEqual([first, third, second])
  expect(orders).toEqual([third, first, second])
})
