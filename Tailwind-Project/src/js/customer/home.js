import treatment from '../../assets/images/marketing/studio.jpg';
import { categoryNavigation, seasonalFeature, specialistSection, beautyNotes, arrivalsSection } from './editorial.js';
import { isActiveBooking, state } from '../dashboard/data.js';
import { customerRecords, isFutureBooking } from '../dashboard/commerce.js';
import { escape, dateLabel, timeLabel, icon } from '../dashboard/ui.js';
import { serviceCard, productCard } from './catalog.js';
import { statusPill } from './components.js';

export function render({ account }) {
  const available = state.services.filter((service) => service.available)
    .sort((a, b) => Number(b.category === account.favorite) - Number(a.category === account.favorite));
  const firstByCategory = available.filter((service, index) => available.findIndex((item) => item.category === service.category) === index);
  const featured = [...firstByCategory, ...available.filter((item) => !firstByCategory.includes(item))].slice(0, 3);
  const recommended = available.filter((service) => !featured.includes(service)).slice(0, 2);
  const newArrivals = state.products.filter((product) => product.newArrival && product.stock > 0).slice(-4);
  const sales = new Map();
  for (const order of state.orders.filter((item) => item.payment === 'Paid' && item.status !== 'Cancelled')) {
    for (const line of order.lines) sales.set(line.productId, (sales.get(line.productId) ?? 0) + line.quantity);
  }
  const popular = state.products.filter((product) => product.stock > 0).sort((a, b) => (sales.get(b.id) ?? 0) - (sales.get(a.id) ?? 0)).slice(0, 3);
  const upcoming = customerRecords('appointments', account)
    .filter((record) => isActiveBooking(record) && isFutureBooking(record.date, record.time))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];

  return `<section class="portal-hero" aria-labelledby="portal-hero-title">
    <div class="portal-hero-copy">
      <p class="portal-kicker">Welcome, ${escape(account.name.split(/\s+/)[0])}</p>
      <h1 id="portal-hero-title">A moment<br class="hidden sm:block"> for yourself.</h1>
      <p class="portal-muted max-w-md">Explore studio treatments, book time with a specialist, and find essentials for your beauty routine.</p>
      <div class="flex flex-wrap gap-2.5"><a href="./booking.html" class="portal-button">Book a visit</a><a href="./services.html" class="portal-button portal-outline">Explore treatments</a></div>
    </div>
    <img class="portal-hero-image" src="${treatment}" alt="An esthetician applying a facial treatment in a softly lit studio" fetchpriority="high">
  </section>
  <section class="portal-appointment-preview">
    <span class="portal-feature-icon">${icon('appointments')}</span>
    <div class="min-w-0"><p class="portal-kicker">Your next visit</p><h2>${upcoming ? escape(upcoming.serviceName) : 'No upcoming appointments'}</h2>
      <p class="portal-muted text-sm">${upcoming ? dateLabel(upcoming.date) + ' · ' + timeLabel(upcoming.time) + ' · ' + escape(upcoming.employee) : 'Choose a treatment and request a time that suits you.'}</p></div>
    <div class="flex flex-wrap items-center gap-2 sm:ml-auto">${upcoming ? statusPill(upcoming.status) : ''}<a class="portal-text-link" href="${upcoming ? './appointments.html' : './booking.html'}">${upcoming ? 'My appointments' : 'Find a time'}</a></div>
  </section>
  ${categoryNavigation()}
  <section class="portal-home-section">
    <div class="portal-section-head"><div><p class="portal-kicker">Treatments</p><h2>Find your next ritual.</h2></div><a class="portal-text-link" href="./services.html">All services</a></div>
    ${featured.length ? '<div class="portal-card-grid">' + featured.map(serviceCard).join('') + '</div>' : '<p class="portal-muted">No treatments are available at the moment.</p>'}
  </section>
  ${seasonalFeature()}
  ${recommended.length ? '<section class="portal-home-section"><div class="portal-section-head"><div><p class="portal-kicker">Selected for you</p><h2>Recommended treatments.</h2></div></div><div class="portal-recommendations">' + recommended.map(serviceCard).join('') + '</div></section>' : ''}
  ${arrivalsSection(newArrivals)}
  <section class="portal-home-section">
    <div class="portal-section-head"><div><p class="portal-kicker">Studio shop · Popular picks</p><h2>Best-selling beauty essentials.</h2></div><a class="portal-text-link" href="./shop.html">Visit shop</a></div>
    ${popular.length ? '<div class="portal-card-grid">' + popular.map((product) => productCard(product, true)).join('') + '</div>' : '<p class="portal-muted">No products are in stock at the moment.</p>'}
  </section>
  ${specialistSection()}
  ${beautyNotes()}`;
}
