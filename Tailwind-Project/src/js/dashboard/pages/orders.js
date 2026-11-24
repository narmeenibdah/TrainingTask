import { state, orderStatuses, customerName, totalOrder } from '../data.js';
import { escape, money, dateLabel, person, badge, select, search, table, pagination, stats } from '../ui.js';
import { all, matches, view, group, card } from '../collection-tools.js';

export const defaults = () => ({ search: '', status: '', payment: '', page: 1 });

export const controls = (options) => group(search('Search orders', options.search)
  + select('status', 'Order status', all('All statuses', orderStatuses), options.status)
  + select('payment', 'Payment', all('Any payment', ['Paid', 'Unpaid']), options.payment));

export function render(options) {
  const filtered = state.orders.filter((item) => (!options.status || item.status === options.status) && (!options.payment || item.payment === options.payment)
    && matches(options.search, '#' + item.id.slice(1), customerName(item), ...item.lines.map((line) => line.name))).sort((a, b) => b.date.localeCompare(a.date));
  const { records, controls } = pagination(filtered, options.page);
  return stats([
    ['Total orders', state.orders.length, 'orders'],
    ['Awaiting fulfilment', state.orders.filter((item) => ['Pending', 'Processing'].includes(item.status)).length, 'clock'],
    ['Paid sales', money(state.orders.filter((item) => item.payment === 'Paid' && item.status !== 'Cancelled').reduce((total, item) => total + totalOrder(item), 0)), 'money'],
  ]) + card(table(['Order', 'Customer', 'Products', 'Date', 'Total', 'Payment', 'Status', 'Actions'], records.map((item) => [
    '#' + escape(item.id.slice(1)), person(customerName(item)), escape(item.lines.map((line) => line.quantity + ' × ' + line.name).join(', ')),
    dateLabel(item.date), money(totalOrder(item)), badge(item.payment), badge(item.status), view(item.id),
  ]), 'Orders') + controls);
}
