import { state, dateKey, appointmentStatuses, shiftDate } from '../data.js';
import { icon, escape, money, dateLabel, panel, appointmentTable, empty } from '../ui.js';
import { compareRange, bucketSize, inOrder, dailyRevenue, histogram, booked as periodBookings } from '../analytics-tools.js';
import { metricCards, trendChart, donutChart } from '../charts.js';
export { defaults, controls } from '../analytics-tools.js';

export function render(options) {
  const { current: data, previous } = compareRange(options.range);
  const today = dateKey();
  const booked = state.appointments.filter((item) => !['Cancelled', 'Rejected'].includes(item.status));
  const todayAppointments = booked.filter((item) => item.date === today);
  const monthBookings = booked.filter((item) => item.date.startsWith(today.slice(0, 7)));
  const upcoming = state.appointments.filter((item) => item.date >= today && ['Pending', 'Confirmed'].includes(item.status)).sort(inOrder).slice(0, 5);
  const low = state.products.filter((item) => item.stock <= 5).sort((a, b) => a.stock - b.stock).slice(0, 5);
  const yesterday = shiftDate(today, -1);
  const yesterdayCount = booked.filter((item) => item.date === yesterday).length;
  const statuses = appointmentStatuses.map((status) => [status, data.appointments.filter((item) => item.status === status).length]);
  return metricCards([
    { label: "Today's appointments", value: todayAppointments.length, glyph: 'appointments', note: 'Active appointments today', change: { current: todayAppointments.length, previous: yesterdayCount, period: 'yesterday' } },
    { label: 'Total revenue', value: money(data.revenue), glyph: 'money', note: 'In the selected period', change: { current: data.revenue, previous: previous.revenue } },
    { label: 'Total customers', value: state.customers.length, glyph: 'customers', note: data.customers.length + ' joined in the selected period' },
    { label: 'Monthly bookings', value: monthBookings.length, glyph: 'clock', note: 'Current calendar month' },
    { label: 'Total appointments', value: booked.length, glyph: 'appointments', note: 'Across the stored schedule' },
    { label: 'Product sales', value: money(data.sales), glyph: 'orders', note: 'Paid retail sales in the selected period', change: { current: data.sales, previous: previous.sales } },
  ]) + `<div class="analytics-grid analytics-grid-primary">
    ${trendChart('Revenue trend', dailyRevenue(data, bucketSize(options.range)), { type: 'area', description: 'Completed services and paid retail sales.', label: 'Revenue', currency: true, format: money })}
    ${donutChart('Appointment distribution', 'All appointments in the selected period.', statuses)}
  </div>` + trendChart('Appointment volume', histogram(periodBookings(data), data, (item) => item.date, bucketSize(options.range)), { type: 'bars', description: 'Bookings by appointment date.', label: 'Bookings' })
    + panel('Upcoming appointments', upcoming.length ? appointmentTable(upcoming, false) : empty('There are no upcoming appointments.'), '<a class="dash-text-link" href="./appointments.html">View calendar</a>')
    + `<div class="dash-overview-grid">
      ${panel('Recent activity', `<ul class="dash-activity">${state.activity.slice(0, 5).map((entry) => `<li><span class="dash-icon-tile">${icon('clock', 'size-4')}</span><div>${escape(entry.text)}<small class="block dash-muted">${dateLabel(dateKey(new Date(entry.date)))}</small></div></li>`).join('')}</ul>`)}
      ${panel('Low-stock alerts', low.length ? `<ul class="dash-activity">${low.map((item) => `<li><span class="dash-icon-tile">${icon('warning', 'size-4')}</span><div>${escape(item.name)}<small class="block dash-muted">${item.stock} remaining</small></div></li>`).join('')}</ul>` : empty('No products are low in stock.'), '<a class="dash-text-link" href="./products.html?stock=low">View inventory</a>')}
    </div>`;
}
