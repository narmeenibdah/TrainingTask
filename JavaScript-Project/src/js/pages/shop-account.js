import { receipt } from '../components/receipt.js';
import { badge, empty, notify } from '../components/ui.js';
import { customerAccount } from '../core/auth.js';
import { read, update } from '../storage/store.js';
import { byNewest, date, escape as e, money } from '../utils/format.js';

function ownOrders(accountId) {
  const data = read();
  if (!customerAccount(data, accountId)) return [];
  return data.orders.filter((order) => order.customerId === accountId);
}

export function renderOrderHistory(root, accountId) {
  const orders = ownOrders(accountId).sort(byNewest);
  root.querySelector('[data-orders]').innerHTML = orders.length
    ? orders
        .map(
          (order) => `
    <article class="shop-order-row">
      <div><h2>${e(order.number)}</h2><p>${date(order.createdAt)}</p></div>
      ${badge(order.status)}
      <strong>${money(order.total)}</strong>
      <a class="button small" href="./shop-order.html?id=${encodeURIComponent(order.id)}">Order and invoice</a>
    </article>
  `
        )
        .join('')
    : empty('You have no orders yet.') +
      '<a class="button" href="./shop.html">Browse products</a>';
}

export function renderCustomerOrder(root, accountId) {
  const id = new URLSearchParams(location.search).get('id');
  const order = ownOrders(accountId).find((row) => row.id === id);
  const target = root.querySelector('[data-order]');
  if (!order) {
    target.innerHTML =
      '<h1>Order unavailable</h1>' + empty('This order could not be found.');
    return;
  }
  target.innerHTML = `
    <header class="shop-heading">
      <h1>Order ${e(order.number)}</h1>
      <button class="button no-print" type="button" data-print>Print invoice</button>
    </header>
    <h2>Invoice INV-${e(order.number)}</h2>
    ${receipt(order)}
  `;
  target
    .querySelector('[data-print]')
    .addEventListener('click', () => window.print());
}

export function renderCustomerProfile(root, accountId) {
  const data = read();
  const account = customerAccount(data, accountId);
  const customer = data.customers.find((row) => row.id === accountId);
  const form = root.querySelector('form');
  form.elements.name.value = customer.name;
  form.elements.phone.value = customer.phone;
  form.elements.email.value = account.email;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const error = form.querySelector('.form-error');
    const submit = form.querySelector('[type=submit]');
    error.textContent = '';
    submit.disabled = true;
    try {
      const name = form.elements.name.value.trim();
      const phone = form.elements.phone.value.trim();
      if (!name || name.length > 80 || phone.length > 40) {
        throw new Error('Enter a valid full name and phone number.');
      }
      await update((state) => {
        if (!customerAccount(state, accountId))
          throw new Error('Sign in again to continue.');
        const record = state.customers.find((row) => row.id === accountId);
        Object.assign(record, { name, phone });
      });
      form.elements.name.value = name;
      form.elements.phone.value = phone;
      notify('Profile saved.');
    } catch (problem) {
      error.textContent = problem.message;
    } finally {
      submit.disabled = false;
    }
  });
}
