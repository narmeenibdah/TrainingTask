import type { Customer, Order, Snapshot } from './domain.ts'

const customers: Customer[] = [
  { id: '1', name: 'Olivia Rhye', company: 'Layers', email: 'olivia@layers.example' },
  { id: '2', name: 'Phoenix Baker', company: 'Sisyphus', email: 'phoenix@sisyphus.example' },
  { id: '3', name: 'Lana Steiner', company: 'Catalog', email: 'lana@catalog.example' },
  { id: '4', name: 'Demi Wilkinson', company: 'Circooles', email: 'demi@circooles.example' },
  { id: '5', name: 'Candice Wu', company: 'Hourglass', email: 'candice@hourglass.example' },
  { id: '6', name: 'Natali Craig', company: 'Command+R', email: 'natali@command.example' },
  { id: '7', name: 'Drew Cano', company: 'Quotient', email: 'drew@quotient.example' },
]

const orders: Order[] = [
  { id: 'ORD-1003', customerId: '1', status: 'Processing', createdAt: '2026-12-04T09:12:00.000Z',
    items: [{ description: 'Desk organizer', quantity: 4, unitPriceCents: 2950 }], discountPercent: 0 },
  { id: 'ORD-1002', customerId: '2', status: 'Pending', createdAt: '2026-12-03T14:35:00.000Z',
    items: [{ description: 'Notebook set', quantity: 12, unitPriceCents: 1800 }], discountPercent: 10 },
  { id: 'ORD-1001', customerId: '3', status: 'Completed', createdAt: '2026-12-02T10:20:00.000Z',
    items: [{ description: 'Document tray', quantity: 5, unitPriceCents: 3250 }], discountPercent: 0 },
]

export const sampleProducts: Snapshot['products'] = [
  { id: 'desk-organizer', name: 'Desk organizer', sku: 'DESK-01', unitPriceCents: 2950, stock: 8 },
  { id: 'notebook-set', name: 'Notebook set', sku: 'NOTE-01', unitPriceCents: 1800, stock: 24 },
  { id: 'document-tray', name: 'Document tray', sku: 'TRAY-01', unitPriceCents: 3250, stock: 4 },
]

export const sample: Snapshot = {
  products: sampleProducts,
  customers,
  orders,
  activity: [
    { id: 'a3', kind: 'order', message: 'Changed ORD-1003 status to processing.', timestamp: '2026-12-04T10:05:00.000Z' },
    { id: 'a2', kind: 'order', message: 'Created order ORD-1003.', timestamp: orders[0].createdAt },
    { id: 'a1', kind: 'customer', message: 'Added customer Olivia Rhye.', timestamp: '2026-12-04T08:45:00.000Z' },
  ],
}
