import logo from '../../assets/images/brand/glowspace.svg';
import { icon, escape } from '../dashboard/ui.js';

const links = [['index', 'Home'], ['services', 'Services'], ['booking', 'Book a visit'], ['shop', 'Shop']];
const accountLinks = [['appointments', 'My appointments'], ['orders', 'My orders'], ['profile', 'My profile']];

function navigation(items, page) {
  return items.map(([id, title]) => `<a href="./${id}.html"${page === id ? ' aria-current="page"' : ''}>${title}</a>`).join('');
}

export function mountPortal(page) {
  const brand = `<a class="portal-brand" href="./index.html"><img src="${logo}" alt="" width="36" height="36">GlowSpace</a>`;
  document.body.classList.add('portal');
  document.body.insertAdjacentHTML('afterbegin', `
    <a href="#portal-main" class="portal-skip">Skip to content</a>
    <header class="portal-header">
      <div class="portal-wrap portal-header-inner">
        ${brand}
        <nav class="portal-main-nav" aria-label="Customer navigation">${navigation(links, page)}</nav>
        <div class="portal-header-actions">
          <button type="button" class="portal-icon-button" data-portal-action="theme" aria-label="Switch to dark mode">${icon('moon', 'size-4')}</button>
          <a href="./cart.html" class="portal-bag" aria-label="Shopping bag" id="portal-bag-link">${icon('orders', 'size-4')}<span class="hidden sm:inline">Bag</span><span id="portal-bag-count">0</span></a>
          <details class="portal-account"><summary class="portal-icon-button" aria-label="Customer account">${icon('profile', 'size-4')}<span class="hidden lg:inline">Account</span></summary>
            <nav class="portal-account-menu" aria-label="Account navigation">${navigation(accountLinks, page)}<button type="button" data-portal-action="logout">Log out</button></nav>
          </details>
          <button type="button" class="portal-icon-button md:hidden" data-portal-action="menu" aria-controls="portal-drawer" aria-expanded="false" aria-label="Open navigation">${icon('menu', 'size-5')}</button>
        </div>
      </div>
    </header>
    <main id="portal-main" class="portal-wrap portal-main" tabindex="-1"></main>
    <footer class="portal-footer">
      <div class="portal-wrap flex flex-wrap items-start justify-between gap-4 py-6">
        <div>${brand}<p class="portal-muted mt-2 max-w-sm text-sm">Customer demo. Bookings and purchases stay in this browser. No payments are collected.</p></div>
        <nav aria-label="Footer navigation" class="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <a class="portal-text-link" href="./services.html">Services</a><a class="portal-text-link" href="./shop.html">Shop</a>
          <a class="portal-text-link" href="./appointments.html">My appointments</a><a class="portal-text-link" href="./orders.html">My orders</a>
          <a class="portal-text-link" href="../../index.html">Marketing website</a></nav>
      </div>
    </footer>
    <dialog id="portal-drawer" class="portal-drawer" aria-label="Customer navigation">
      <div class="flex items-center justify-between gap-3 p-4">${brand}<form method="dialog"><button class="portal-icon-button" aria-label="Close navigation" autofocus>${icon('close', 'size-5')}</button></form></div>
      <nav aria-label="Mobile customer navigation" class="portal-drawer-links">${navigation(links, page)}<a href="./cart.html">Shopping bag</a>${navigation(accountLinks, page)}<button type="button" data-portal-action="logout">Log out</button></nav>
    </dialog>
    <dialog id="portal-dialog" class="portal-dialog" aria-labelledby="portal-dialog-title"></dialog>
    <p id="portal-status" class="portal-status" role="status" aria-live="polite"></p>
  `);
}

export function heading(label, title, copy) {
  return `<header class="portal-heading"><p class="portal-kicker">${escape(label)}</p><h1>${escape(title)}</h1><p class="portal-muted">${escape(copy)}</p></header>`;
}

export function emptyState(title, description, label, href) {
  return `<section class="portal-empty"><h2>${escape(title)}</h2><p class="portal-muted">${escape(description)}</p>${label ? `<a class="portal-button" href="${href}">${escape(label)}</a>` : ''}</section>`;
}

export function statusPill(status) {
  const tone = ['Confirmed', 'Completed', 'In stock'].includes(status) ? 'success'
    : ['Cancelled', 'Rejected', 'Out of stock'].includes(status) ? 'danger' : 'notice';
  return `<span class="portal-pill ${tone}">${escape(status)}</span>`;
}

export function selectField(name, label, options, selected, attributes = '') {
  return `<label class="portal-field"><span>${escape(label)}</span><select name="${name}" ${attributes}>
    ${options.map(([value, text]) => `<option value="${escape(value)}"${value === selected ? ' selected' : ''}>${escape(text)}</option>`).join('')}
  </select></label>`;
}
