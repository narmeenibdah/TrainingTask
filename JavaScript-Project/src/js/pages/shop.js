import layout from '../components/customer-shell.html?raw';
import { currentSession, logout } from '../core/auth.js';
import { renderCatalog, renderProduct } from './shop-catalog.js';
import { renderCart, updateCartCount } from './shop-cart.js';
import {
  renderCustomerOrder,
  renderCustomerProfile,
  renderOrderHistory
} from './shop-account.js';

const renderers = {
  shop: renderCatalog,
  'shop-product': renderProduct,
  'shop-cart': renderCart,
  'shop-orders': renderOrderHistory,
  'shop-order': renderCustomerOrder,
  'shop-profile': renderCustomerProfile
};

export function renderShop(app, page, accountId) {
  const content = app.querySelector('#page-content').content;
  app.innerHTML = layout;
  const root = app.querySelector('#content');
  root.append(content);
  const activePage =
    { 'shop-product': 'shop', 'shop-order': 'shop-orders' }[page] ?? page;
  app
    .querySelector('[data-shop-nav="' + activePage + '"]')
    .setAttribute('aria-current', 'page');
  app.querySelector('[data-sign-out]').addEventListener('click', () => {
    logout();
    location.replace('./login.html');
  });
  window.addEventListener('storage', (event) => {
    if (
      (!event.key || event.key === 'stockflow.records.v1') &&
      !currentSession()
    ) {
      location.replace('./login.html');
    }
  });
  updateCartCount(accountId);
  renderers[page](root, accountId);
}
