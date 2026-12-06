export interface CustomerInput {
  name: string
  email: string
  company: string
}

export interface Customer extends CustomerInput {
  id: string
}

export const statuses = ['Pending', 'Processing', 'Completed', 'Cancelled'] as const
export type OrderStatus = typeof statuses[number]

const transitions: Record<OrderStatus, readonly OrderStatus[]> = {
  Pending: ['Processing', 'Cancelled'],
  Processing: ['Completed', 'Cancelled'],
  Completed: [],
  Cancelled: [],
}

export const nextStatuses = (status: OrderStatus) => transitions[status]
export const lowStockThreshold = 5
export const maxStock = 1_000_000
export const maxPriceCents = 100_000_000

export interface ProductInput {
  name: string
  sku: string
  unitPriceCents: number
}

export interface Product extends ProductInput {
  id: string
  stock: number
}

export const isLowStock = (product: Product) => product.stock <= lowStockThreshold

export interface LineItem {
  productId?: string
  description: string
  unitPriceCents: number
  quantity: number
}

export interface CatalogOrderInput {
  customerId: string
  items: { productId: string; quantity: number }[]
  discountPercent: number
}

export interface OrderInput {
  customerId: string
  items: LineItem[]
  discountPercent: number
}

export interface Order extends OrderInput {
  id: string
  status: OrderStatus
  createdAt: string
}

export interface Activity {
  id: string
  kind: 'customer' | 'order' | 'product' | 'stock'
  message: string
  timestamp: string
}

export interface Snapshot {
  products: Product[]
  customers: Customer[]
  orders: Order[]
  activity: Activity[]
}

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const money = (cents: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)

export function orderSubtotal(items: readonly LineItem[]) {
  return items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0)
}

export function orderTotal({ items, discountPercent }: OrderInput) {
  const discounted = BigInt(orderSubtotal(items)) * BigInt(100 - discountPercent)
  return Number((discounted + 50n) / 100n)
}

export function isStatus(value: unknown): value is OrderStatus {
  return statuses.some((status) => status === value)
}
