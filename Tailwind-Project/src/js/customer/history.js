import { customerRecords, canCancelBooking, cancelCustomerBooking, isFutureBooking } from '../dashboard/commerce.js';
import { isActiveBooking, totalOrder } from '../dashboard/data.js';
import { dateLabel, escape, icon, money, timeLabel } from '../dashboard/ui.js';
import { emptyState, heading, statusPill } from './components.js';

function appointmentCard(item) {
  return `<li class="portal-panel portal-history-card">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div><p class="portal-kicker">${dateLabel(item.date)} · ${timeLabel(item.time)}</p><h3>${escape(item.serviceName)}</h3></div>
      ${statusPill(item.status)}
    </div>
    <dl class="portal-summary-list">
      <div><dt>Specialist</dt><dd>${escape(item.employee)}</dd></div><div><dt>Duration</dt><dd>${item.duration} min</dd></div><div><dt>Price</dt><dd>${money(item.price)}</dd></div>
    </dl>
    ${canCancelBooking(item) ? `<button class="portal-button portal-outline" type="button" data-portal-action="cancel" data-id="${escape(item.id)}">Cancel appointment</button>` : ''}
  </li>`;
}

export const appointments = {
  defaults: (query) => ({ requested: query.get('requested') }),
  render({ account, options }) {
    const records = customerRecords('appointments', account);
    const key = (item) => item.date + item.time;
    const upcoming = records.filter((item) => isActiveBooking(item) && isFutureBooking(item.date, item.time)).sort((a, b) => key(a).localeCompare(key(b)));
    const previous = records.filter((item) => !upcoming.includes(item)).sort((a, b) => key(b).localeCompare(key(a)));
    const received = records.some((item) => item.id === options.requested && item.status === 'Pending');
    const list = (title, items, hint) => `<section class="portal-home-section"><div class="portal-section-head"><h2>${title}</h2></div>
      ${items.length ? '<ul class="portal-card-grid">' + items.map(appointmentCard).join('') + '</ul>' : emptyState('No appointments', hint)}</section>`;
    return heading('Your visits', 'My appointments.', 'See upcoming visits and the status of your requests.')
      + (received ? '<p class="portal-inline-notice" role="status">Your booking request was received. The studio will review it.</p>' : '')
      + list('Upcoming', upcoming, 'Book a treatment to see your next visit here.')
      + list('Visit history', previous, 'Completed, rejected, and cancelled appointments appear here.')
      + '<a class="portal-button mt-5" href="./booking.html">Book another visit</a>';
  },
  click(trigger, context) {
    if (trigger.dataset.portalAction !== 'cancel') return;
    context.confirm('Cancel this appointment?', 'This releases the time slot and updates the studio schedule.', async () => {
      const result = await context.write((account) => cancelCustomerBooking(account, trigger.dataset.id));
      context.notice(result.error ?? result.message);
      context.refresh();
      document.querySelector('#portal-main h1').setAttribute('tabindex', '-1');
      document.querySelector('#portal-main h1').focus({ preventScroll: true });
    }, 'Cancel appointment');
  },
};

export const orders = {
  render({ account }) {
    const records = customerRecords('orders', account).sort((a, b) => b.date.localeCompare(a.date));
    return heading('Studio shop', 'My orders.', 'Track the status and details of your demo purchases.')
      + (records.length ? `<ul class="portal-history">${records.map((item) => `<li class="portal-panel">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="flex items-center gap-3"><span class="portal-feature-icon">${icon('orders')}</span><div><p class="portal-kicker">${dateLabel(item.date)}</p><h2>Order #${escape(item.id.slice(1))}</h2></div></div>
          ${statusPill(item.status)}
        </div>
        <details class="portal-order-detail"><summary>Order details <strong>${money(totalOrder(item))}</strong></summary>
          <ul class="portal-record-list">${item.lines.map((line) => `<li class="flex flex-wrap justify-between gap-2 py-2"><span>${line.quantity} × ${escape(line.name)}</span><strong>${money(line.price * line.quantity)}</strong></li>`).join('')}</ul>
          <p class="portal-muted mt-2 text-sm">Demo checkout. No payment was taken.</p>
        </details></li>`).join('')}</ul>`
        : emptyState('No orders yet', 'Your demo orders will appear here after checkout.', 'Browse shop', './shop.html'));
  },
};
