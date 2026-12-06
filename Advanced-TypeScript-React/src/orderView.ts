import { orderTotal } from './domain.ts'
import type { Order, OrderStatus } from './domain.ts'

export const orderSortLabels = {
  newest: 'Newest first',
  highest: 'Highest total',
  lowest: 'Lowest total',
}

export type OrderSort = keyof typeof orderSortLabels

export interface OrderControls {
  query: string
  status: OrderStatus | ''
  sort: OrderSort
}

export const defaultOrderControls: OrderControls = { query: '', status: '', sort: 'newest' }

export function isOrderSort(value: string): value is OrderSort {
  return Object.hasOwn(orderSortLabels, value)
}

export function visibleOrders(orders: readonly Order[], customerNames: ReadonlyMap<string, string>, controls: OrderControls) {
  const query = controls.query.trim().toLowerCase()
  return orders.filter((order) =>
    (!controls.status || order.status === controls.status) &&
    [order.id, customerNames.get(order.customerId) ?? ''].some((value) => value.toLowerCase().includes(query)),
  ).sort((a, b) => {
    const newestFirst = b.createdAt.localeCompare(a.createdAt)
    switch (controls.sort) {
      case 'newest': return newestFirst
      case 'highest': return orderTotal(b) - orderTotal(a) || newestFirst
      case 'lowest': return orderTotal(a) - orderTotal(b) || newestFirst
    }
  })
}
