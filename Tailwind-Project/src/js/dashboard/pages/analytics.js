import { appointmentStatuses, serviceName } from '../data.js';
import { money } from '../ui.js';
import { compareRange, bucketSize, dailyRevenue, histogram, rank, booked, retention } from '../analytics-tools.js';
import { metricCards, trendChart, donutChart, rankChart } from '../charts.js';
export { defaults, controls } from '../analytics-tools.js';

export function render(options) {
  const { current, previous } = compareRange(options.range);
  const interval = bucketSize(options.range);
  const bookings = booked(current);
  const returning = retention(current);
  const lines = current.paid.flatMap((order) => order.lines);
  const statuses = appointmentStatuses.map((status) => [status, current.appointments.filter((item) => item.status === status).length]);
  const services = rank(current.completed, serviceName).slice(0, 5);
  const products = rank(lines, (line) => line.name, (line) => line.quantity).slice(0, 5);
  const categories = rank(lines, (line) => line.category, (line) => line.quantity * line.price);
  const countLabel = (count) => count + (count === 1 ? ' booking' : ' bookings');
  const customerLabel = (count) => count + (count === 1 ? ' customer' : ' customers');

  return metricCards([
    { label: 'Revenue', value: money(current.revenue), glyph: 'money', note: 'Completed services and paid retail', change: { current: current.revenue, previous: previous.revenue } },
    { label: 'Booked appointments', value: bookings.length, glyph: 'appointments', note: 'Excludes cancelled appointments', change: { current: bookings.length, previous: booked(previous).length } },
    { label: 'New customers', value: current.customers.length, glyph: 'customers', note: 'Joined during this date range', change: { current: current.customers.length, previous: previous.customers.length } },
    { label: 'Repeat visit rate', value: Math.round(returning.rate) + '%', glyph: 'services', note: returning.repeat + ' clients completed multiple visits', change: { current: returning.rate, previous: retention(previous).rate, mode: 'points' } },
  ]) + `<div class="analytics-grid analytics-grid-primary">
    ${trendChart('Revenue trend', dailyRevenue(current, interval), { type: 'area', description: 'Service and retail revenue over time.', label: 'Revenue', currency: true, format: money })}
    ${donutChart('Appointment status', 'All appointments in the selected period.', statuses)}
  </div><div class="analytics-grid">
    ${trendChart('Appointment trends', histogram(bookings, current, (item) => item.date, interval), { type: 'bars', description: 'Bookings by appointment date.', label: 'Bookings', format: countLabel })}
    ${trendChart('Customer growth', histogram(current.customers, current, (item) => item.joined, interval), { description: 'New customers by join date.', label: 'New customers', format: customerLabel })}
    ${rankChart('Service performance', 'Top five services by completed visits.', services, (count) => count + (count === 1 ? ' visit' : ' visits'))}
    ${rankChart('Top-selling products', 'Top five products by units sold in paid orders.', products, (count) => count + (count === 1 ? ' unit' : ' units'))}
    ${rankChart('Customer retention', 'Clients grouped by completed visits.', [['One visit', returning.once], ['Multiple visits', returning.repeat]], customerLabel)}
    ${rankChart('Sales by category', 'Retail revenue from paid orders.', categories, money)}
  </div>`;
}
