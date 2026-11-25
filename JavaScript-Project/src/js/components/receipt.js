import { badge, table } from './ui.js';
import { escape as e, date, money } from '../utils/format.js';

export function receipt(order) {
  const { customer } = order;
  return `<article class="invoice-content"><div class="invoice-header"><div><strong>StockFlow</strong><p>${date(order.createdAt)}</p></div>${badge(order.status)}</div>
    <div class="bill-to"><h3>Customer</h3><p>${e(customer.name)}<br>${e(customer.email)}<br>${e(customer.phone)}</p><p>${e(order.payment)}</p></div>
    ${table(
      ['Product', 'SKU', 'Quantity', 'Unit price', 'Line total'],
      order.lines.map((line) => [
        e(line.name),
        e(line.sku),
        line.quantity,
        money(line.price),
        money(line.price * line.quantity)
      ])
    )}
    <dl class="receipt-totals">${[
      ['Subtotal', order.subtotal],
      ['Discount', order.discount],
      ['Tax', order.tax],
      ['Total', order.total]
    ]
      .map(
        ([label, value]) =>
          `<div><dt>${label}</dt><dd>${money(value)}</dd></div>`
      )
      .join('')}</dl></article>`;
}
