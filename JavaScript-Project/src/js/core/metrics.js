import { dateInput, currency } from '../utils/format.js';
export const activeOrders = (orders) =>
  orders.filter((order) => order.status !== 'Cancelled');
export const orderCost = ({ lines }) =>
  lines.reduce((sum, line) => sum + line.cost * line.quantity, 0);
export function totals(orders) {
  return activeOrders(orders).reduce(
    (result, order) => {
      result.revenue = currency(result.revenue + order.total - order.tax);
      result.profit = currency(
        result.profit + order.total - order.tax - orderCost(order)
      );
      result.count++;
      return result;
    },
    { revenue: 0, profit: 0, count: 0 }
  );
}
export const inventoryValue = (products) =>
  currency(products.reduce((sum, p) => sum + p.cost * p.quantity, 0));
export function between(orders, from, to) {
  return orders.filter((order) => {
    const day = dateInput(new Date(order.createdAt));
    return (!from || day >= from) && (!to || day <= to);
  });
}
export function months(orders, from, to) {
  const end = to ? new Date(to + 'T12:00:00') : new Date();
  const start = from
    ? new Date(from + 'T12:00:00')
    : new Date(end.getFullYear(), end.getMonth() - 5, 1);
  const monthCount =
    (end.getFullYear() - start.getFullYear()) * 12 +
    end.getMonth() -
    start.getMonth() +
    1;
  return Array.from(
    { length: Math.max(0, Math.min(24, monthCount)) },
    (_, i) => {
      const month = new Date(
        end.getFullYear(),
        end.getMonth() - Math.min(24, monthCount) + 1 + i,
        1
      );
      const key = dateInput(month).slice(0, 7);
      const rows = orders.filter(
        (order) => dateInput(new Date(order.createdAt)).slice(0, 7) === key
      );
      return {
        label: month.toLocaleDateString('en-US', { month: 'short' }),
        key,
        ...totals(rows)
      };
    }
  );
}
export function bestSellers(orders) {
  const lines = new Map();
  activeOrders(orders).forEach((order) =>
    order.lines.forEach((line) => {
      const entry = lines.get(line.productId) ?? {
        name: line.name,
        quantity: 0,
        gross: 0
      };
      entry.quantity += line.quantity;
      entry.gross = currency(entry.gross + line.price * line.quantity);
      lines.set(line.productId, entry);
    })
  );
  return [...lines.values()].sort((a, b) => b.quantity - a.quantity);
}
