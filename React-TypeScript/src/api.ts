import { emailPattern, isStatus, maxPriceCents, maxStock, nextStatuses } from './domain.ts'
import type { Activity, CatalogOrderInput, Customer, CustomerInput, LineItem, Order, OrderStatus, Product, ProductInput, Snapshot } from './domain.ts'
import { sample, sampleProducts } from './sample.ts'

function invalid(path: string): never {
  throw new Error(`Invalid dashboard data at ${path}.`)
}

function record(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) invalid(path)
  return Object.fromEntries(Object.entries(value))
}

function string(value: unknown, path: string): string {
  if (typeof value !== 'string' || !value.trim()) invalid(path)
  return value
}

function date(value: unknown, path: string): string {
  const timestamp = string(value, path)
  if (!Number.isFinite(Date.parse(timestamp)) || new Date(timestamp).toISOString() !== timestamp) invalid(path)
  return timestamp
}

function integer(value: unknown, min: number, max: number, path: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) invalid(path)
  return value
}

function list<T>(value: unknown, path: string, parse: (entry: unknown, path: string) => T): T[] {
  if (!Array.isArray(value)) invalid(path)
  return Array.from(value, (entry: unknown, index) => parse(entry, `${path}[${index}]`))
}

function parseCustomer(value: unknown, path: string): Customer {
  const data = record(value, path)
  const email = string(data.email, `${path}.email`)
  if (!emailPattern.test(email)) invalid(`${path}.email`)
  return { id: string(data.id, `${path}.id`), name: string(data.name, `${path}.name`),
    company: string(data.company, `${path}.company`), email }
}

function parseItem(value: unknown, path: string): LineItem {
  const data = record(value, path)
  return {
    ...(data.productId === undefined ? {} : { productId: string(data.productId, `${path}.productId`) }),
    description: string(data.description, `${path}.description`),
    unitPriceCents: integer(data.unitPriceCents, 0, 100_000_000, `${path}.unitPriceCents`),
    quantity: integer(data.quantity, 1, 10_000, `${path}.quantity`),
  }
}

function parseProduct(value: unknown, path: string): Product {
  const data = record(value, path)
  return {
    id: string(data.id, `${path}.id`), name: string(data.name, `${path}.name`).trim(),
    sku: string(data.sku, `${path}.sku`).trim().toUpperCase(),
    unitPriceCents: integer(data.unitPriceCents, 0, maxPriceCents, `${path}.unitPriceCents`),
    stock: integer(data.stock, 0, maxStock, `${path}.stock`),
  }
}

function parseOrder(value: unknown, path: string): Order {
  const data = record(value, path)
  if (!isStatus(data.status)) invalid(`${path}.status`)
  const items = list(data.items, `${path}.items`, parseItem)
  if (!items.length || items.length > 100) invalid(`${path}.items`)
  return {
    id: string(data.id, `${path}.id`), customerId: string(data.customerId, `${path}.customerId`),
    status: data.status, items, createdAt: date(data.createdAt, `${path}.createdAt`),
    discountPercent: integer(data.discountPercent, 0, 100, `${path}.discountPercent`),
  }
}

function parseActivity(value: unknown, path: string): Activity {
  const data = record(value, path)
  if (data.kind !== 'customer' && data.kind !== 'order' && data.kind !== 'product' && data.kind !== 'stock') invalid(`${path}.kind`)
  return { id: string(data.id, `${path}.id`), kind: data.kind, message: string(data.message, `${path}.message`),
    timestamp: date(data.timestamp, `${path}.timestamp`) }
}

export function parseSnapshot(value: unknown): Snapshot {
  const data = record(value, 'dashboard')
  const customers = list(data.customers, 'customers', parseCustomer)
  const orders = list(data.orders, 'orders', parseOrder)
  const activity = list(data.activity, 'activity', parseActivity)
  const products = list(data.products, 'products', parseProduct)
  for (const [name, rows] of Object.entries({ customers, orders, activity, products })) {
    if (new Set(rows.map(({ id }) => id)).size !== rows.length) invalid(`${name}.id`)
  }
  const customerIds = new Set(customers.map(({ id }) => id))
  if (orders.some(({ customerId }) => !customerIds.has(customerId))) invalid('orders.customerId')
  if (new Set(products.map(({ sku }) => sku)).size !== products.length) invalid('products.sku')
  const productIds = new Set(products.map(({ id }) => id))
  for (const { items } of orders) {
    if (items.some(({ productId }) => productId !== undefined) &&
      items.some(({ productId }) => productId === undefined || !productIds.has(productId))) invalid('orders.items.productId')
  }
  return { customers, orders, activity, products }
}

type Command =
  | { type: 'load' }
  | { type: 'saveCustomer'; input: CustomerInput; id?: string }
  | { type: 'createOrder'; input: CatalogOrderInput }
  | { type: 'saveProduct'; input: ProductInput; target: { id: string } | { initialStock: number } }
  | { type: 'replenish'; id: string; quantity: number }
  | { type: 'updateStatus'; id: string; status: OrderStatus }

const storageKey = 'typed-operations-dashboard.v1'

async function mockRequest(command: Command): Promise<unknown> {
  await new Promise((resolve) => setTimeout(resolve, 180))
  if (command.type !== 'load' && navigator.locks) {
    return navigator.locks.request(storageKey, () => handleCommand(command))
  }
  return handleCommand(command)
}

function handleCommand(command: Command): Snapshot {
  const stored = localStorage.getItem(storageKey)
  const raw = record(stored === null ? sample : JSON.parse(stored) as unknown, 'dashboard')
  // Existing snapshots predate the catalog. Keep their orders and activity intact.
  const current = parseSnapshot(Object.hasOwn(raw, 'products') ? raw : { ...raw, products: sampleProducts })
  if (command.type === 'load') return current
  const timestamp = new Date().toISOString()
  const stockEvents: string[] = []
  let event: Pick<Activity, 'kind' | 'message'>
  switch (command.type) {
    case 'saveCustomer': {
      const { id, input } = command
      if (id && !current.customers.some((customer) => customer.id === id)) throw new Error('Customer no longer exists.')
      const customer = { ...input, id: id ?? crypto.randomUUID() }
      current.customers = id
        ? current.customers.map((entry) => entry.id === id ? customer : entry)
        : [customer, ...current.customers]
      event = { kind: 'customer', message: `${id ? 'Updated' : 'Added'} customer ${customer.name}.` }
      break
    }
    case 'saveProduct': {
      const { target, input } = command
      const existing = 'id' in target ? current.products.find(({ id }) => id === target.id) : undefined
      if ('id' in target && !existing) throw new Error('Product no longer exists.')
      const product = parseProduct({
        ...input, id: existing?.id ?? crypto.randomUUID(),
        stock: 'initialStock' in target ? target.initialStock : existing?.stock,
      }, 'product')
      if (current.products.some(({ id, sku }) => id !== product.id && sku === product.sku)) {
        throw new Error(`SKU ${product.sku} is already in use.`)
      }
      current.products = existing
        ? current.products.map((entry) => entry.id === product.id ? product : entry)
        : [product, ...current.products]
      if (!existing && product.stock) stockEvents.push(`Added ${product.stock} opening units of ${product.name} (${product.sku}).`)
      event = { kind: 'product', message: `${existing ? 'Updated' : 'Added'} product ${product.name}.` }
      break
    }
    case 'replenish': {
      const product = current.products.find(({ id }) => id === command.id)
      if (!product) throw new Error('Product no longer exists.')
      const quantity = integer(command.quantity, 1, maxStock, 'replenishment.quantity')
      const committed = current.orders.filter(({ status }) => status === 'Processing').flatMap(({ items }) => items)
        .reduce((total, item) => total + (item.productId === product.id ? item.quantity : 0), 0)
      if (product.stock + committed + quantity > maxStock) {
        throw new Error(`Available and processing stock cannot exceed ${maxStock.toLocaleString()} units combined.`)
      }
      product.stock += quantity
      event = { kind: 'stock', message: `Replenished ${quantity} units of ${product.name} (${product.sku}). ${product.stock} available.` }
      break
    }
    case 'createOrder': {
      let number = 1001
      for (const order of current.orders) {
        const existing = Number(order.id.replace(/^ORD-/, ''))
        if (Number.isSafeInteger(existing) && existing >= number) number = existing + 1
      }
      const id = `ORD-${number}`
      const items = command.input.items.map(({ productId, quantity }) => {
        const product = current.products.find((entry) => entry.id === productId)
        if (!product) throw new Error('Select a current catalog product for every line item.')
        return { productId, quantity, description: product.name, unitPriceCents: product.unitPriceCents }
      })
      current.orders.unshift({ ...command.input, items, id, status: 'Pending', createdAt: timestamp })
      event = { kind: 'order', message: `Created order ${id}.` }
      break
    }
    case 'updateStatus': {
      const order = current.orders.find(({ id }) => id === command.id)
      if (!order) throw new Error('Order no longer exists.')
      if (order.status === command.status) return current
      if (!nextStatuses(order.status).includes(command.status)) {
        throw new Error(`An order cannot move from ${order.status} to ${command.status}.`)
      }
      if (command.status === 'Processing' || (order.status === 'Processing' && command.status === 'Cancelled')) {
        const deduct = command.status === 'Processing'
        const quantities = new Map<string, number>()
        for (const { productId, quantity } of order.items) {
          if (productId !== undefined) quantities.set(productId, (quantities.get(productId) ?? 0) + quantity)
        }
        const changes = [...quantities].map(([id, quantity]) => {
          const product = current.products.find((entry) => entry.id === id)
          if (!product) throw new Error('An order product no longer exists.')
          if (deduct && product.stock < quantity) {
            throw new Error(`Insufficient stock for ${product.name} (${product.sku}): ${quantity} needed, ${product.stock} available.`)
          }
          return { product, quantity }
        })
        for (const { product, quantity } of changes) {
          product.stock += deduct ? -quantity : quantity
          stockEvents.push(`${deduct ? 'Committed' : 'Restored'} ${quantity} units of ${product.name} (${product.sku}) for ${order.id}. ${product.stock} available.`)
        }
      }
      order.status = command.status
      event = { kind: 'order', message: `Changed ${order.id} status to ${order.status.toLowerCase()}.` }
      break
    }
  }
  current.activity.unshift({ ...event, id: crypto.randomUUID(), timestamp })
  for (const message of stockEvents.reverse()) current.activity.unshift({ kind: 'stock', message, id: crypto.randomUUID(), timestamp })
  const verified = parseSnapshot(current)
  localStorage.setItem(storageKey, JSON.stringify(verified))
  return verified
}

export function createApiClient(request: (command: Command) => Promise<unknown>) {
  const send = async (command: Command) => parseSnapshot(await request(command))
  return {
    load: () => send({ type: 'load' }),
    saveCustomer: (input: CustomerInput, id?: string) => send({ type: 'saveCustomer', input, id }),
    createOrder: (input: CatalogOrderInput) => send({ type: 'createOrder', input }),
    addProduct: (input: ProductInput, initialStock: number) => send({ type: 'saveProduct', input, target: { initialStock } }),
    editProduct: (id: string, input: ProductInput) => send({ type: 'saveProduct', input, target: { id } }),
    replenish: (id: string, quantity: number) => send({ type: 'replenish', id, quantity }),
    updateStatus: (id: string, status: OrderStatus) => send({ type: 'updateStatus', id, status }),
  }
}

export const api = createApiClient(mockRequest)
