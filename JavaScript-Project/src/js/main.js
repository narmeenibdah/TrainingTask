import '../css/stockflow.css';
import { read } from './storage/store.js';
import { currentSession } from './core/auth.js';
import { homePage, pageRole } from './core/routes.js';
import { mountWorkspace, bindWorkspaceNavigation } from './components/shell.js';
import { empty, notify } from './components/ui.js';
import { renderBrand } from './components/brand.js';
import { bindTheme } from './components/theme.js';
import { renderAuth } from './pages/public.js';
import { renderShop } from './pages/shop.js';
import { renderInsights } from './pages/insights.js';
import { renderRecords } from './pages/records.js';
import { renderInventory } from './pages/inventory.js';
import { renderSales } from './pages/sales.js';
import { renderOrders } from './pages/orders.js';
import { renderTasks } from './pages/tasks.js';
import { renderCountries } from './pages/countries.js';
import { renderPractice } from './pages/practice.js';
import { renderProfile, renderSettings } from './pages/settings.js';

const app = document.querySelector('#app');
const page = document.body.dataset.page;
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload();
});
window.addEventListener('stockflow:recovery', () =>
  notify(
    'The saved data was unreadable. A recovery copy was kept before loading the demo.',
    true
  )
);
try {
  const session = currentSession();
  if (page === 'register') renderAuth(app, page, session);
  else if (!session) {
    const params = new URLSearchParams({ next: page });
    const id = new URLSearchParams(location.search).get('id');
    if (id) params.set('id', id);
    location.replace('./login.html?' + params);
  } else if (pageRole(page) !== session.role) {
    location.replace('./' + homePage(session.role) + '.html');
  } else if (session.role === 'customer') {
    renderShop(app, page, session.id);
  } else {
    const pageContent = app.querySelector('#page-content').content;
    const root = mountWorkspace(app, page, read().profile);
    // Page HTML supplies the layout. The renderer populates data and binds events.
    root.append(pageContent);
    const renderers = {
      dashboard: () => renderInsights(root, page),
      analytics: () => renderInsights(root, page),
      reports: () => renderInsights(root, page),
      products: () => renderRecords(root, page),
      categories: () => renderRecords(root, page),
      suppliers: () => renderRecords(root, page),
      customers: () => renderRecords(root, page),
      inventory: () => renderInventory(root),
      sales: () => renderSales(root),
      orders: () => renderOrders(root),
      invoices: () => renderOrders(root, true),
      tasks: () => renderTasks(root),
      countries: () => renderCountries(root),
      settings: () => renderSettings(root),
      profile: () => renderProfile(root),
      practice: () => renderPractice(root)
    };
    renderers[page]();
    bindWorkspaceNavigation(root);
  }
  renderBrand(app);
  bindTheme((theme) => {
    if (page === 'settings')
      document.querySelector('#settings [name=theme]').value = theme;
  });
} catch (error) {
  const content = app.querySelector('#content') ?? app;
  content.innerHTML = empty(
    'StockFlow could not start. Check whether browser storage is available, then reload.'
  );
  console.error(error);
}
