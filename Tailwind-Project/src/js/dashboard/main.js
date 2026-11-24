import '../../style.css';
import '../../css/dashboard.css';
import '../../css/dashboard-views.css';
import '../../css/analytics.css';
import '../../css/admin-media.css';
import { hydrateImages } from '../media/catalog-images.js';
import { deleteImage } from '../media/image-store.js';
import { bindChartInteraction } from './chart-interaction.js';
import { state, dateKey, lookup, log, reset, sync, readTheme, saveTheme } from './data.js';
import { icon, updateTableLayout } from './ui.js';
import { createDialog, createToast, mountDashboard, renderAccount, renderNotifications } from './components.js';
import { endSession, isAccountStorageEvent } from '../account/data.js';
import { requireRole } from '../account/access.js';
import { pages } from './pages/index.js';
import { moveCalendar } from './pages/appointments.js';
import { exportCsv, reportData } from './pages/reports.js';
import { names, recordLabel } from './records.js';
import { editRecord, viewRecord } from './record-dialogs.js';
import { openDashboardSearch } from './search.js';

const page = document.body.dataset.page;
if (requireRole('admin', page)) initialize(page);

function initialize(page) {
  const currentPage = pages[page];
  const today = dateKey();
  const options = currentPage.defaults();
  const query = new URLSearchParams(location.search);
  if (page === 'products' && query.get('stock') === 'low') options.stock = 'Needs restock';
  if (query.has('q') && 'search' in options) options.search = query.get('q').slice(0, 120);

  mountDashboard(page);
  renderAccount();
  const controlsRoot = document.querySelector('#dashboard-controls');
  const resultsRoot = document.querySelector('#dashboard-results');
  bindChartInteraction(resultsRoot);
  const modal = document.querySelector('#dashboard-dialog');
  const drawer = document.querySelector('#mobile-drawer');
  const drawerToggle = document.querySelector('#drawer-toggle');
  const toast = createToast(document.querySelector('#dash-toast'));
  const { openDialog, confirmation } = createDialog(modal, drawer, { focusAction, onUpdate: renderResults, toast });

  function editor(record, date, trigger) {
    editRecord(page, openDialog, record, date, trigger, (saved) => {
      if (page === 'appointments') {
        options.date = saved.date;
        options.selected = saved.date;
      }
    });
  }

  function searchModal(trigger) {
    openDashboardSearch(modal, openDialog, trigger, options.search);
  }

  function renderControls() {
    controlsRoot.innerHTML = currentPage.controls(options);
  }

  function focusAction(node) {
    if (!node || node.isConnected) return;
    const { action, id = '' } = node.dataset;
    const match = [...document.querySelectorAll('[data-action]')].find((candidate) => candidate.dataset.action === action && (candidate.dataset.id ?? '') === id);
    (match ?? resultsRoot.querySelector('[data-action]') ?? document.querySelector('#dashboard-main')).focus({ preventScroll: true });
  }

  function renderResults() {
    const active = document.activeElement;
    resultsRoot.innerHTML = currentPage.render(options);
    currentPage.bind?.(resultsRoot);
    hydrateImages(resultsRoot);
    updateTableLayout(resultsRoot);
    if (page === 'reports') {
      const valid = Boolean(reportData(options));
      for (const action of ['export', 'print']) document.querySelector('[data-action="' + action + '"]').disabled = !valid;
    }
    focusAction(active);
    renderNotifications(state);
  }

  renderControls();
  renderResults();
  window.addEventListener('resize', () => {
    updateTableLayout(resultsRoot);
    if (modal.open) updateTableLayout(modal);
  });

  function applyTheme(theme) {
    document.documentElement.dataset.dashboardTheme = theme;
    const toggle = document.querySelector('#theme-toggle');
    const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    toggle.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
    for (const choice of document.querySelectorAll('[data-action="set-theme"]')) {
      choice.setAttribute('aria-pressed', String(choice.dataset.id === theme));
    }
  }
  applyTheme(readTheme());

  function changeFilter(input) {
    const key = input.dataset.filter;
    options[key] = input.value;
    if ('page' in options) options.page = 1;
    if (key === 'period') options.selected = '';
    if (key === 'start') controlsRoot.querySelector('[name="end"]').min = input.value;
    renderResults();
  }

  document.addEventListener('input', (event) => {
    const input = event.target;
    if (input.dataset.filter === 'search') changeFilter(input);
  });
  controlsRoot.addEventListener('change', (event) => {
    if (event.target.dataset.filter && event.target.dataset.filter !== 'search') changeFilter(event.target);
  });
  controlsRoot.addEventListener('submit', (event) => event.preventDefault());
  resultsRoot.addEventListener('submit', async (event) => {
    if (!currentPage.submit) return;
    event.preventDefault();
    const form = event.target;
    const button = event.submitter;
    if (button?.disabled) return;
    if (button) button.disabled = true;
    let message;
    try { message = await currentPage.submit(form); }
    catch { toast('The change could not be saved. Try again.'); }
    finally { if (button) button.disabled = false; }
    if (!message) return;
    renderAccount();
    renderResults();
    if (form.id) resultsRoot.querySelector('#' + CSS.escape(form.id) + ' button[type="submit"]')?.focus({ preventScroll: true });
    toast(message);
  });

  drawer.addEventListener('close', () => {
    drawerToggle.setAttribute('aria-expanded', 'false');
    if (drawerToggle.getClientRects().length) drawerToggle.focus({ preventScroll: true });
  });
  matchMedia('(min-width: 64rem)').addEventListener('change', (event) => {
    if (event.matches && drawer.open) drawer.close();
  });

  const popovers = [...document.querySelectorAll('.dash-popover')];
  for (const popover of popovers) {
    popover.addEventListener('toggle', () => {
      if (popover.open) for (const other of popovers) if (other !== popover) other.open = false;
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === '/' && !modal.open && !drawer.open && !event.target.closest('input, select, textarea, [contenteditable]')) {
      event.preventDefault();
      searchModal(document.querySelector('.dash-search-button'));
    }
    if (event.key === 'Escape' && !modal.open && !drawer.open) {
      for (const popover of popovers) if (popover.open) {
        popover.open = false;
        popover.querySelector('summary').focus();
      }
    }
  });

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-action]');
    const popoverTrigger = trigger?.closest('.dash-popover');
    for (const popover of popovers) {
      if (!popover.contains(event.target) || popover === popoverTrigger) popover.open = false;
    }
    if (!trigger) return;
    const { action, id } = trigger.dataset;
    const record = names[page] && id ? lookup(page, id) : null;
    switch (action) {
      case 'drawer':
        drawer.showModal();
        drawerToggle.setAttribute('aria-expanded', 'true');
        break;
      case 'sidebar': {
        const expanded = document.body.classList.toggle('dash-collapsed') === false;
        trigger.setAttribute('aria-expanded', String(expanded));
        const label = expanded ? 'Collapse sidebar' : 'Expand sidebar';
        trigger.setAttribute('aria-label', label);
        trigger.title = label;
        break;
      }
      case 'theme':
      case 'set-theme': {
        const theme = id ?? (document.documentElement.dataset.dashboardTheme === 'dark' ? 'light' : 'dark');
        applyTheme(theme);
        if (!saveTheme(theme)) toast('Theme changed.', false);
        break;
      }
      case 'search': searchModal(trigger); break;
      case 'close-modal': modal.close(); break;
      case 'logout':
        confirmation('Log out of the demo?', 'Your local profile and studio records will remain available in this browser.', 'Log out', () => {
          if (!endSession()) return { error: 'The session could not be cleared from browser storage.' };
          location.assign('./login.html');
        }, popoverTrigger?.querySelector('summary') ?? trigger);
        break;
      case 'add':
      case 'add-on-date': editor(null, id || options.selected || options.date, trigger); break;
      case 'edit': if (record) editor(record, undefined, trigger); break;
      case 'view': viewRecord(page, openDialog, record, trigger); break;
      case 'delete': if (record) {
        confirmation('Delete ' + names[page] + '?', 'Remove ' + recordLabel(page, record) + ' from this demo? Existing appointment and order history will be retained.', 'Delete', async () => {
          const current = lookup(page, id);
          if (!current) return { error: 'This record was already removed.' };
          state[page] = state[page].filter((item) => item.id !== id);
          const stored = log('Removed ' + recordLabel(page, current) + '.');
          if (stored) await deleteImage(current.image).catch(() => {});
          return { stored, message: 'Record deleted.' };
        }, trigger);
        break;
      } break;
      case 'confirm-appointment':
      case 'reject-appointment':
      case 'complete-appointment':
      case 'cancel-appointment': {
        if (!record) break;
        const [verb, status, allowed] = {
          'confirm-appointment': ['Approve', 'Confirmed', ['Pending']],
          'reject-appointment': ['Reject', 'Rejected', ['Pending']],
          'complete-appointment': ['Complete', 'Completed', ['Confirmed']],
          'cancel-appointment': ['Cancel', 'Cancelled', ['Pending', 'Confirmed']],
        }[action];
        confirmation(verb + ' appointment?', recordLabel(page, record) + ' will be marked ' + status.toLowerCase() + '.', verb + ' appointment', () => {
          const current = lookup(page, id);
          if (!current || !allowed.includes(current.status)) return { error: 'This appointment status has changed. Refresh and try again.' };
          current.status = status;
          return { stored: log('Appointment marked ' + status.toLowerCase() + ' for ' + recordLabel(page, current) + '.'), message: 'Appointment ' + status.toLowerCase() + '.' };
        }, trigger);
        break;
      }
      case 'reset':
        confirmation('Reset demo data?', 'This restores the sample records and removes your local changes to the demo.', 'Reset data', async () => {
          const images = [...state.products, ...state.services].map((item) => item.image);
          options.page = 1;
          const stored = reset();
          if (stored) await Promise.allSettled(images.map(deleteImage));
          return { stored, message: 'Demo data restored.' };
        }, popoverTrigger?.querySelector('summary') ?? trigger);
        break;
      case 'view-mode':
        options.view = id;
        renderControls();
        renderResults();
        focusAction(trigger);
        break;
      case 'page': options.page = Number(id); renderResults(); break;
      case 'calendar-prev': moveCalendar(options, -1); renderResults(); break;
      case 'calendar-next': moveCalendar(options, 1); renderResults(); break;
      case 'calendar-today': options.date = dateKey(); options.selected = ''; renderResults(); break;
      case 'calendar-day': options.selected = id; renderResults(); break;
      case 'export': if (exportCsv(options)) toast('CSV report downloaded.'); break;
      case 'print': if (reportData(options)) window.print(); break;
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key?.startsWith('glowspace.demo.') && sync()) {
      if (currentPage.submit) renderNotifications(state);
      else renderResults();
    }
    if (event.key === 'glowspace.theme') applyTheme(readTheme());
    if (isAccountStorageEvent(event.key) && requireRole('admin', page)) {
      renderAccount();
      renderResults();
    }
  });
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted || !requireRole('admin', page)) return;
    sync();
    renderAccount();
    renderResults();
    applyTheme(readTheme());
  });

  if (page === 'appointments' && /^\d{4}-\d{2}-\d{2}$/.test(query.get('date') ?? '') && Number.isFinite(Date.parse(query.get('date')))) {
    options.date = query.get('date');
    options.selected = options.date;
    renderResults();
  }
  if (query.get('new') === '1' && ['appointments', 'customers', 'services', 'products'].includes(page)) {
    editor(null, today, document.querySelector('[data-action="add"]'));
    query.delete('new');
    history.replaceState(null, '', location.pathname + (query.size ? '?' + query : ''));
  }
}
