import '../../style.css';
import '../../css/customer.css';
import { hydrateImages } from '../media/catalog-images.js';
import { requireRole } from '../account/access.js';
import { endSession, isAccountStorageEvent } from '../account/data.js';
import { readTheme, saveTheme, sync, withSharedWrite } from '../dashboard/data.js';
import { cartContents } from '../dashboard/commerce.js';
import { escape, icon } from '../dashboard/ui.js';
import { mountPortal } from './components.js';
import * as home from './home.js';
import { services, shop } from './catalog.js';
import * as booking from './booking.js';
import * as cart from './cart.js';
import { appointments, orders } from './history.js';
import * as profile from './profile.js';

const pages = { index: home, services, booking, shop, cart, appointments, orders, profile };
const page = document.body.dataset.customerPage;
const account = requireRole('customer', 'customer:' + page);
if (account) initialize(account);

function initialize(initialAccount) {
  const view = pages[page];
  const target = 'customer:' + page;
  mountPortal(page);
  const main = document.querySelector('#portal-main');
  const dialog = document.querySelector('#portal-dialog');
  const drawer = document.querySelector('#portal-drawer');
  const menuButton = document.querySelector('[data-portal-action="menu"]');
  const accountMenu = document.querySelector('.portal-account');
  const themeButton = document.querySelector('[data-portal-action="theme"]');
  const status = document.querySelector('#portal-status');
  let toastTimer;
  let confirmation;
  let busy = false;
  const context = { account: initialAccount, options: view.defaults?.(new URLSearchParams(location.search)) ?? {}, refresh, notice, confirm, write };

  function updateBag() {
    const count = Object.values(cartContents(context.account)).reduce((total, quantity) => total + quantity, 0);
    document.querySelector('#portal-bag-count').textContent = count;
    document.querySelector('#portal-bag-link').setAttribute('aria-label', `Shopping bag, ${count} ${count === 1 ? 'item' : 'items'}`);
  }

  function refresh(preserveFocus = true) {
    const active = document.activeElement;
    const input = preserveFocus && main.contains(active) && active.name ? active : null;
    const selection = input?.type === 'search' ? [input.selectionStart, input.selectionEnd] : null;
    main.innerHTML = view.render(context);
    hydrateImages(main);
    if (input) {
      const replacement = main.querySelector('[name="' + CSS.escape(input.name) + '"]');
      replacement?.focus({ preventScroll: true });
      if (selection && replacement?.type === 'search') replacement.setSelectionRange(...selection);
    }
    updateBag();
  }

  function applyTheme(theme) {
    document.documentElement.dataset.portalTheme = theme;
    themeButton.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon', 'size-4');
    themeButton.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }

  function notice(message) {
    clearTimeout(toastTimer);
    status.textContent = message;
    toastTimer = setTimeout(() => { status.textContent = ''; }, 4200);
  }

  function confirm(title, text, submit, label = 'Confirm') {
    confirmation = submit;
    dialog.innerHTML = `<form><h2 id="portal-dialog-title">${escape(title)}</h2><p class="portal-muted mt-2">${escape(text)}</p>
      <div class="mt-5 flex flex-wrap justify-end gap-2"><button class="portal-button portal-outline" type="button" data-portal-action="dismiss" autofocus>Keep browsing</button>
      <button class="portal-button" type="submit">${escape(label)}</button></div></form>`;
    dialog.showModal();
  }

  async function write(update) {
    if (busy) return { error: 'A change is already being saved.' };
    busy = true;
    try {
      return await withSharedWrite(() => {
        const account = requireRole('customer', target);
        if (!account || account.id !== context.account.id) return { error: 'The demo session changed. Try again.' };
        return update(account);
      });
    } catch {
      return { error: 'GlowSpace could not save this change. Try again.' };
    } finally {
      busy = false;
    }
  }

  drawer.addEventListener('close', () => {
    menuButton.setAttribute('aria-expanded', 'false');
    if (menuButton.getClientRects().length) menuButton.focus({ preventScroll: true });
  });
  matchMedia('(min-width: 48rem)').addEventListener('change', (event) => {
    if (event.matches && drawer.open) drawer.close();
  });
  dialog.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = event.submitter;
    submit.disabled = true;
    const action = confirmation;
    dialog.close();
    await action?.();
  });
  document.addEventListener('click', (event) => {
    if (!accountMenu.contains(event.target)) accountMenu.open = false;
    const trigger = event.target.closest('[data-portal-action]');
    if (!trigger) return;
    switch (trigger.dataset.portalAction) {
      case 'menu':
        drawer.showModal();
        menuButton.setAttribute('aria-expanded', 'true');
        break;
      case 'dismiss': dialog.close(); break;
      case 'theme': {
        const theme = document.documentElement.dataset.portalTheme === 'dark' ? 'light' : 'dark';
        applyTheme(theme);
        if (!saveTheme(theme)) notice('This browser could not save your theme.');
        break;
      }
      case 'logout':
        if (!endSession()) return notice('GlowSpace could not clear this session.');
        location.assign('../login.html');
        break;
      default: view.click?.(trigger, context);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && accountMenu.open && !dialog.open && !drawer.open) {
      accountMenu.open = false;
      accountMenu.querySelector('summary').focus();
    }
  });
  main.addEventListener('input', (event) => {
    if (event.target.type === 'search') view.change?.(event.target, context);
  });
  main.addEventListener('change', (event) => {
    if (event.target.type !== 'search') view.change?.(event.target, context);
  });
  main.addEventListener('submit', (event) => {
    event.preventDefault();
    view.submit?.(event.target, context);
  });

  function reloadSession() {
    const current = requireRole('customer', target);
    if (!current) return false;
    if (current.id !== context.account.id) {
      location.reload();
      return false;
    }
    context.account = current;
    return true;
  }

  window.addEventListener('storage', (event) => {
    if (isAccountStorageEvent(event.key) && reloadSession() && page !== 'profile') refresh();
    if (event.key?.startsWith('glowspace.demo.') && sync() && page !== 'profile') refresh();
    if (event.key === 'glowspace.theme') applyTheme(readTheme());
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && reloadSession()) {
      sync();
      applyTheme(readTheme());
      refresh();
    }
  });
  refresh();
  applyTheme(readTheme());
}
