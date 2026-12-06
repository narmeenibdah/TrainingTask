import { money, orderSubtotal, orderTotal } from './domain.ts'
import type { Order } from './domain.ts'

export function OrderDetails({ order, customerName }: { order: Order; customerName: string | undefined }) {
  const subtotal = orderSubtotal(order.items)
  const total = orderTotal(order)
  return <>
    {order.items[0]?.productId === undefined && <p className="form-hint">Legacy order · no inventory tracking</p>}
    <dl className="order-summary">
      <dt>Customer</dt><dd>{customerName}</dd>
      <dt>Status</dt><dd><span className={`badge ${order.status.toLowerCase()}`}>{order.status}</span></dd>
    </dl>
    <div className="table-scroll" tabIndex={0} role="region" aria-label="Order line items">
      <table className="line-items">
        <caption>Line items</caption>
        <thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Unit price</th></tr></thead>
        <tbody>{order.items.map((item, index) => <tr key={index}>
          <td>{item.description}</td><td>{item.quantity}</td><td>{money(item.unitPriceCents)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <dl className="order-summary detail-totals">
      <dt>Subtotal</dt><dd>{money(subtotal)}</dd>
      <dt>Discount ({order.discountPercent}%)</dt><dd>{money(subtotal - total)}</dd>
      <dt>Total</dt><dd>{money(total)}</dd>
    </dl>
  </>
}
