import { state, dateKey, shiftDate, customerName, serviceName, totalOrder } from '../data.js';
import { escape, money, dateLabel, panel, select, table, empty } from '../ui.js';
import { dataset, inOrder } from '../analytics-tools.js';

const reportTypes = ['Revenue', 'Appointments', 'Customers', 'Inventory', 'Sales'];

export function defaults() {
  const end = dateKey();
  return { type: 'Revenue', start: shiftDate(end, -29), end };
}

export function controls(options) {
  return `<form id="report-controls" class="dash-toolbar">
    ${select('type', 'Report type', reportTypes, options.type)}
    <label class="dash-field"><span>From</span><input type="date" name="start" data-filter="start" value="${escape(options.start)}" required></label>
    <label class="dash-field"><span>Through</span><input type="date" name="end" data-filter="end" min="${escape(options.start)}" value="${escape(options.end)}" required></label>
  </form>`;
}

export function reportData(options) {
  const { start, end, type } = options;
  if (!start || !end || start > end) return null;
  const data = dataset(start, end);
  if (type === 'Inventory') return {
    headers: ['Product', 'Category', 'Unit price', 'Units in stock', 'Availability'],
    rows: state.products.slice().sort((a, b) => a.name.localeCompare(b.name))
      .map((item) => [item.name, item.category, money(item.price), item.stock, item.stock === 0 ? 'Out of stock' : item.stock <= 5 ? 'Low stock' : 'In stock']),
    context: 'Current stock snapshot. Inventory history is unavailable in this demo.',
  };
  if (type === 'Customers') return {
    headers: ['Customer', 'Joined', 'Membership'],
    rows: data.customers.map((item) => [item.name, item.joined, item.membership]),
    context: 'New customers by join date.',
  };
  if (type === 'Appointments') return {
    headers: ['Date', 'Time', 'Customer', 'Service', 'Employee', 'Status'],
    rows: data.appointments.sort(inOrder).map((item) => [item.date, item.time, customerName(item), serviceName(item), item.employee, item.status]),
    context: 'All appointment statuses are included.',
  };
  if (type === 'Sales') return {
    headers: ['Order', 'Date', 'Customer', 'Products', 'Payment', 'Status', 'Total'],
    rows: data.orders.map((order) => ['#' + order.id.slice(1), order.date, customerName(order), order.lines.map((line) => line.quantity + ' × ' + line.name).join(', '), order.payment, order.status, money(totalOrder(order))]),
    context: 'All orders in the selected range, including unpaid and cancelled orders.',
  };
  const entries = [
    ...data.completed.map((item) => [item.date, 'Service', serviceName(item), item.price]),
    ...data.paid.map((item) => [item.date, 'Retail', '#' + item.id.slice(1), totalOrder(item)]),
  ].sort((a, b) => a[0].localeCompare(b[0]));
  return {
    headers: ['Date', 'Type', 'Description', 'Revenue'],
    rows: entries.map(([date, kind, description, amount]) => [date, kind, description, money(amount)]),
    context: 'Completed services and paid, non-cancelled orders. Total ' + money(data.revenue) + '.',
  };
}

export function render(options) {
  const report = reportData(options);
  if (!report) return panel('Report preview', empty('Enter a valid date range to preview a report.'));
  return `<article class="dash-panel dash-print-report">
    <div class="dash-panel-head flex-wrap"><h2>${escape(options.type)} report</h2><span class="dash-kicker">GlowSpace demo</span></div>
    <p class="dash-muted mb-4 text-sm">${options.type === 'Inventory' ? 'As of ' + dateLabel(dateKey()) : options.start + ' through ' + options.end}. ${escape(report.context)} ${report.rows.length} records.</p>
    ${table(report.headers, report.rows.map((row) => row.map((value) => escape(value))), options.type + ' report')}
  </article>`;
}

function csvCell(value) {
  const text = String(value);
  const safe = /^[\s]*[=+\-@]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function exportCsv(options) {
  const report = reportData(options);
  if (!report) return false;
  const lines = [report.headers, ...report.rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', lines], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'glowspace-' + options.type.toLowerCase() + '-' + dateKey() + '.csv';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
