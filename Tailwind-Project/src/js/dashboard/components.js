import logoUrl from '../../assets/images/brand/glowspace.svg';
import { icon, escape, button, initials, updateTableLayout } from './ui.js';
import { names } from './records.js';
import { dateKey, state, withSharedWrite } from './data.js';
import { readNotifications, readSession, sampleProfile } from '../account/data.js';
import { hydrateImages, imageMarkup } from '../media/catalog-images.js';

export const sections = {
  overview: { name: 'Overview', description: 'Track bookings, sales, and stock across your studio.' },
  appointments: { name: 'Appointments', description: 'Manage your schedule and keep every client visit on track.' },
  customers: { name: 'Customers', description: 'Manage client details, memberships, and visit history.' },
  services: { name: 'Services', description: 'Organize your treatment menu, pricing, and availability.' },
  products: { name: 'Products', description: 'Browse your retail catalog and monitor stock levels.' },
  orders: { name: 'Orders', description: 'Review retail purchases, payments, and fulfilment.' },
  analytics: { name: 'Analytics', description: 'Explore the trends behind your studio’s performance.' },
  reports: { name: 'Reports', description: 'Preview, export, and print reports for your business records.' },
  settings: { name: 'Settings', description: 'Manage how your workspace looks and which alerts you see.' },
  profile: { name: 'My Profile', description: 'Review and update your local demo account.' },
};

const brand = '<a class="dash-brand" href="./overview.html" aria-label="GlowSpace overview"><img class="size-9 shrink-0" src="' + logoUrl + '" alt=""><span>GlowSpace</span></a>';
function navigation(page) {
  const link = ([key, item]) => `<a href="./${key}.html" title="${item.name}"${page === key ? ' aria-current="page"' : ''}>${icon(key)}<span>${item.name}</span></a>`;
  const entries = Object.entries(sections);
  return `<nav class="dash-nav" aria-label="Dashboard navigation">
    <p class="dash-nav-label">Workspace</p>
    ${entries.filter(([key]) => key !== 'settings' && key !== 'profile').map(link).join('')}
    <p class="dash-nav-label mt-5">Account</p>
    ${entries.filter(([key]) => key === 'settings' || key === 'profile').map(link).join('')}
  </nav>`;
}
const website = '<a class="dash-return" href="../index.html">' + icon('out', 'size-4') + '<span>Return to website</span></a>';
const topButton = (id, label, glyph, action = id) => `<button type="button" id="${id}" class="dash-top-button" data-action="${action}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`;

export function mountDashboard(page) {
  const { name, description } = sections[page];
  function pageActions() {
    if (page === 'overview') {
      return '<div class="flex flex-wrap gap-2"><a class="dash-button dash-primary" href="./appointments.html?new=1">' + icon('plus', 'size-4') + ' New appointment</a><a class="dash-button" href="./customers.html?new=1">Add customer</a></div>';
    }
    if (page === 'reports') return '<div class="flex flex-wrap gap-2">' + button('Export CSV', 'export', { variant: 'dash-primary', glyph: 'download' }) + button('Print report', 'print') + '</div>';
    if (['appointments', 'customers', 'services', 'products'].includes(page)) return button('Add ' + names[page], 'add', { variant: 'dash-primary', glyph: 'plus' });
    return '';
  }

  document.body.classList.add('dashboard');
  document.body.insertAdjacentHTML('afterbegin', `
    <a class="dash-skip" href="#dashboard-main">Skip to dashboard content</a>
    <aside class="dash-sidebar" aria-label="Workspace sidebar">
      <div class="dash-side-brand">${brand}</div>
      <div class="dash-workspace"><span class="dash-workspace-mark" data-workspace-mark>S</span><span class="min-w-0"><strong class="truncate" data-studio-name>Studio Bloom</strong><small>Admin demo</small></span></div>
      ${navigation(page)}
      <div class="dash-side-bottom">${website}</div>
    </aside>
    <div class="dash-shell">
      <header class="dash-top">
        <div class="flex min-w-0 items-center gap-2 sm:gap-3">
          <button type="button" class="dash-top-button lg:hidden" id="drawer-toggle" data-action="drawer" aria-label="Open navigation" aria-controls="mobile-drawer" aria-expanded="false">${icon('menu')}</button>
          <button type="button" class="dash-top-button hidden lg:inline-flex" id="sidebar-toggle" data-action="sidebar" aria-label="Collapse sidebar" aria-expanded="true">${icon('panel')}</button>
          <button type="button" class="dash-search-button" data-action="search" aria-haspopup="dialog" aria-label="Search dashboard">${icon('search', 'size-4')}<span class="hidden sm:inline">Search dashboard</span><kbd class="hidden md:inline">/</kbd></button>
        </div>
        <div class="flex shrink-0 items-center gap-1 sm:gap-2">
          ${topButton('theme-toggle', 'Switch to dark mode', 'moon', 'theme')}
          <details class="dash-popover" id="notifications">
            <summary class="dash-top-button" aria-label="Notifications" title="Notifications">${icon('bell')}</summary>
            <div class="dash-popover-card" id="notification-content"></div>
          </details>
          <details class="dash-popover" id="profile-menu">
            <summary class="dash-top-button gap-2 !px-1.5" aria-label="Profile menu"><span class="dash-avatar" id="top-avatar"></span><span class="hidden min-w-0 lg:block"><strong class="max-w-30 truncate" id="top-name"></strong><small id="top-role"></small></span>${icon('down', 'size-4 hidden sm:block')}</summary>
            <div class="dash-popover-card" id="profile-menu-content"></div>
          </details>
        </div>
      </header>
      <main id="dashboard-main" class="dash-main" tabindex="-1">
        <nav class="dash-breadcrumb" aria-label="Breadcrumb"><a href="./overview.html">Workspace</a>${icon('chevron', 'size-3')}<span aria-current="page">${name}</span></nav>
        <section class="dash-page-heading${page === 'overview' ? ' dash-welcome' : ''}">
          <div class="min-w-0"><p class="dash-kicker">${page === 'overview' ? '<span data-studio-name>Studio Bloom</span>' : 'Studio workspace'} <span aria-hidden="true">·</span> Demo</p>
            <h1${page === 'overview' ? ' id="studio-welcome"' : ''}>${page === 'overview' ? 'Welcome to GlowSpace.' : name}</h1><p class="dash-muted">${description}</p></div>
          ${pageActions()}
        </section>
        <div id="dashboard-controls"></div>
        <div id="dashboard-results" class="dash-results"></div>
        <footer class="dash-footer">GlowSpace frontend demo. All records are fictional. Use sample data only.</footer>
      </main>
    </div>
    <dialog class="dash-drawer" id="mobile-drawer" aria-label="Dashboard navigation">
      <div class="flex items-center justify-between gap-3 p-4">${brand}<form method="dialog"><button class="dash-top-button" aria-label="Close navigation" autofocus>${icon('close')}</button></form></div>
      ${navigation(page)}<div class="dash-side-bottom">${website}</div>
    </dialog>
    <dialog class="dash-dialog" id="dashboard-dialog" aria-labelledby="dashboard-dialog-title"></dialog>
    <div class="dash-toast" id="dash-toast" role="status" aria-live="polite"></div>
  `);
}

export function renderAccount() {
  const account = readSession();
  const workspace = account ?? sampleProfile;
  const studio = state.business?.name || workspace.studio;
  for (const mark of document.querySelectorAll('[data-workspace-mark]')) mark.textContent = studio[0].toUpperCase();
  for (const label of document.querySelectorAll('[data-studio-name]')) label.textContent = studio;
  const avatar = document.querySelector('#top-avatar');
  avatar.innerHTML = account?.image ? imageMarkup(account, 'profile', 'size-9 rounded-full object-cover') : account ? initials(account.name) : icon('profile', 'size-4');
  hydrateImages(avatar);
  document.querySelector('#top-name').textContent = account?.name ?? 'Guest';
  document.querySelector('#top-role').textContent = account?.role ?? 'Demo access';
  const welcome = document.querySelector('#studio-welcome');
  if (welcome) welcome.textContent = account ? 'Welcome back, ' + account.name.split(/\s+/)[0] + '.' : 'Welcome to GlowSpace.';
  document.querySelector('#profile-menu-content').innerHTML = `<p class="font-semibold break-words">${escape(account?.name ?? 'Guest access')}</p>
    <p class="dash-muted mb-3 text-sm">${account ? 'Demo account' : 'Public demo workspace'}</p>
    <div class="flex flex-wrap gap-2">
      ${account ? '<a class="dash-button" href="./profile.html">My Profile</a>' + button('Log out', 'logout') : '<a class="dash-button" href="./login.html">Log in</a>'}
      ${button('Reset demo data', 'reset', { glyph: 'warning' })}
    </div>`;
}

export function renderNotifications({ products, appointments, orders }) {
  const preferences = readNotifications();
  const low = preferences.inventory ? products.filter((item) => item.stock <= 5).sort((a, b) => a.stock - b.stock) : [];
  const visits = preferences.appointments ? appointments.filter((item) => item.date === dateKey() && ['Confirmed', 'Pending'].includes(item.status)).length : 0;
  const waiting = preferences.orders ? orders.filter((item) => ['Pending', 'Processing'].includes(item.status)).length : 0;
  const entries = [
    ...(visits ? [`<li><a class="dash-text-link" href="./appointments.html">${visits} active bookings today</a></li>`] : []),
    ...(waiting ? [`<li><a class="dash-text-link" href="./orders.html">${waiting} orders awaiting fulfilment</a></li>`] : []),
    ...low.slice(0, 3).map((item) => `<li><a class="dash-text-link" href="./products.html?stock=low">${escape(item.name)}</a> <span class="dash-muted">· ${item.stock} left</span></li>`),
  ];
  document.querySelector('#notification-content').innerHTML = `<p class="font-semibold">Notifications</p>
    ${entries.length ? '<ul class="my-3 grid gap-2 text-sm">' + entries.join('') + '</ul>' : '<p class="dash-muted mt-2 text-sm">You’re all caught up.</p>'}
    <a class="dash-text-link" href="./settings.html">Notification settings</a>`;
}

export function createToast(toastElement) {
  let noticeTimeout;

  return function toast(message, stored = true) {
    clearTimeout(noticeTimeout);
    toastElement.textContent = message + (stored ? '' : ' Browser storage is unavailable. Changes will last for this tab.');
    toastElement.classList.add('is-visible');
    noticeTimeout = setTimeout(() => toastElement.classList.remove('is-visible'), 3800);
  };
}

// Share one native dialog across record forms, notices, and search.
export function createDialog(modal, drawer, { focusAction, onUpdate, toast }) {
  let submitModal;
  let restoreFocus;

  function openDialog(title, body, options = {}) {
    const { submit, setup, label = 'Save changes', variant = 'dash-primary', focus = document.activeElement, wide = false } = options;
    restoreFocus = focus;
    submitModal = submit;
    modal.classList.toggle('dash-dialog-wide', wide);
    modal.innerHTML = `<div class="dash-dialog-header"><h2 id="dashboard-dialog-title">${escape(title)}</h2>
      <button type="button" class="dash-top-button" data-action="close-modal" aria-label="Close dialog" autofocus>${icon('close')}</button></div>
      ${submit ? '<form id="dash-dialog-form">' : '<div>'}
        <div class="dash-dialog-body">${body}<p id="dialog-error" class="dash-error mt-3" role="alert"></p></div>
        <div class="dash-dialog-footer">${button(submit ? 'Cancel' : 'Close', 'close-modal')}
          ${submit ? `<button type="submit" class="dash-button ${variant}">${escape(label)}</button>` : ''}
        </div>
      ${submit ? '</form>' : '</div>'}`;
    modal.showModal();
    hydrateImages(modal);
    setup?.(modal.querySelector('form'));
    updateTableLayout(modal);
  }

  modal.addEventListener('close', () => {
    // A quick follow-up action can reopen the dialog before this event runs.
    if (modal.open) return;
    submitModal = null;
    const target = restoreFocus;
    restoreFocus = null;
    if (drawer.open) {
      if (target?.isConnected) target.focus({ preventScroll: true });
    } else if (target?.isConnected && target.getClientRects().length) {
      target.focus({ preventScroll: true });
    } else {
      focusAction(target);
      if (document.activeElement === document.body) document.querySelector('#dashboard-main').focus();
    }
  });

  modal.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!submitModal) return;
    const form = event.target;
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton.disabled) return;
    submitButton.disabled = true;
    let result;
    try {
      const submit = submitModal;
      result = await withSharedWrite(() => {
        if (modal.open && form.isConnected && readSession()?.access === 'admin') return submit(form);
        return { error: 'Your admin demo session has changed.' };
      });
    } catch {
      result = { error: 'The demo could not save this change. Try again.' };
    } finally {
      submitButton.disabled = false;
    }
    if (!modal.open || !form.isConnected) return;
    if (result?.error) {
      modal.querySelector('#dialog-error').textContent = result.error;
      if (result.field) event.target.elements.namedItem(result.field)?.focus();
      return;
    }
    modal.close();
    if (result?.message) {
      onUpdate();
      toast(result.message, result.stored);
    }
  });

  function confirmation(title, text, label, submit, focus) {
    openDialog(title, '<p>' + escape(text) + '</p>', { focus, label, variant: 'dash-danger', submit });
  }

  return { openDialog, confirmation };
}
