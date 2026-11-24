import { state, dateKey, shiftDate, totalOrder } from './data.js';
import { dateLabel, select } from './ui.js';

const rollingRanges = [[7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days']];

export const fallsWithin = (value, start, end) => value >= start && value <= end;
export const sum = (items, value) => items.reduce((total, item) => total + value(item), 0);
export const inOrder = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);

export function dataset(start, end) {
  const appointments = state.appointments.filter((item) => fallsWithin(item.date, start, end));
  const customers = state.customers.filter((item) => fallsWithin(item.joined, start, end));
  const orders = state.orders.filter((item) => fallsWithin(item.date, start, end));
  const completed = appointments.filter((item) => item.status === 'Completed');
  const paid = orders.filter((item) => item.payment === 'Paid' && item.status !== 'Cancelled');
  const sales = sum(paid, totalOrder);
  return { start, end, appointments, customers, orders, completed, paid, sales, revenue: sales + sum(completed, (item) => item.price) };
}

export function rolling(days) {
  const end = dateKey();
  return dataset(shiftDate(end, 1 - Number(days)), end);
}

function periods(start, end, chunkSize) {
  const groups = [];
  for (let date = start; date <= end; date = shiftDate(date, chunkSize)) {
    const last = shiftDate(date, chunkSize - 1);
    const through = last > end ? end : last;
    groups.push([date, through, date === through ? dateLabel(date) : dateLabel(date) + ' – ' + dateLabel(through)]);
  }
  return groups;
}

export function dailyRevenue(data, chunkSize = 1) {
  return periods(data.start, data.end, chunkSize).map(([start, end, label]) => [
    label,
    sum(data.completed.filter((item) => fallsWithin(item.date, start, end)), (item) => item.price)
      + sum(data.paid.filter((item) => fallsWithin(item.date, start, end)), totalOrder),
  ]);
}

export function histogram(items, data, date, chunkSize) {
  return periods(data.start, data.end, chunkSize)
    .map(([start, end, label]) => [label, items.filter((item) => fallsWithin(date(item), start, end)).length]);
}

export function rank(items, label, value = () => 1) {
  const totals = new Map();
  for (const item of items) {
    const name = label(item);
    totals.set(name, (totals.get(name) ?? 0) + value(item));
  }
  return [...totals.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export const defaults = () => ({ range: 30 });

export function controls(options) {
  return `<div class="dash-toolbar analytics-toolbar">${select('range', 'Date range', rollingRanges, options.range)}<p class="dash-muted pb-2 text-sm">Through ${dateLabel(dateKey())}</p></div>`;
}

export function compareRange(days) {
  const current = rolling(days);
  const previousEnd = shiftDate(current.start, -1);
  return { current, previous: dataset(shiftDate(previousEnd, 1 - Number(days)), previousEnd) };
}

export function bucketSize(days) {
  return days <= 7 ? 1 : days <= 30 ? 5 : 10;
}

export function booked(data) {
  return data.appointments.filter((item) => !['Cancelled', 'Rejected'].includes(item.status));
}

export function retention(data) {
  const counts = rank(data.completed, (item) => item.customerId);
  const repeat = counts.filter(([, count]) => count > 1).length;
  return {
    repeat,
    once: counts.length - repeat,
    rate: counts.length ? repeat / counts.length * 100 : 0,
  };
}
