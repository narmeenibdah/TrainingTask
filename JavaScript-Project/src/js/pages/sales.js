import { read, update } from '../storage/store.js';
import { priceCart, sell } from '../core/operations.js';
import { escape as e, money, matches } from '../utils/format.js';
import {
  button,
  option,
  empty,
  notify,
  onActions,
  showDialog
} from '../components/ui.js';
import { productImage, hydrateImages } from '../components/product-image.js';

const cartKey = 'stockflow.cart';
// The in-progress cart belongs to this tab and survives a reload.
function restoreCart() {
  try {
    const rows = JSON.parse(sessionStorage.getItem(cartKey) ?? '[]');
    return Array.isArray(rows)
      ? rows.filter(
          (row) =>
            row &&
            typeof row.id === 'string' &&
            Number.isSafeInteger(row.quantity) &&
            row.quantity > 0
        )
      : [];
  } catch {
    return [];
  }
}
export function renderSales(root) {
  let cart = restoreCart();
  const data = read();
  root
    .querySelector('[name=customer]')
    .insertAdjacentHTML(
      'beforeend',
      data.customers.map((c) => option(c.id, c.name)).join('')
    );
  const query = root.querySelector('[name=query]');
  const discount = root.querySelector('[name=discount]');
  const form = root.querySelector('.checkout form');
  function catalog() {
    const target = root.querySelector('[data-catalog]');
    const rows = read().products.filter(
      (p) =>
        p.status === 'Active' &&
        [p.name, p.sku].some((value) => matches(value, query.value))
    );
    target.innerHTML = rows.length
      ? `<div class="pos-products">${rows.map((p) => `<article>${productImage(p)}<div><strong>${e(p.name)}</strong><small>${e(p.sku)} · ${p.quantity} available</small></div><strong>${money(p.price)}</strong><button class="button small" type="button" data-action="add" data-id="${e(p.id)}" aria-label="Add ${e(p.name)}" ${p.quantity ? '' : 'disabled'}>Add</button></article>`).join('')}</div>`
      : empty('No products match your search.');
    hydrateImages(target);
  }
  function renderCart() {
    const state = read();
    const target = root.querySelector('[data-cart]');
    const lines = cart.map((line) => ({
      ...line,
      product: state.products.find((p) => p.id === line.id)
    }));
    target.innerHTML = lines.length
      ? `<div class="cart-lines">${lines
          .map(
            ({
              id,
              product,
              quantity
            }) => `<article><div><strong>${e(product?.name ?? 'Unavailable product')}</strong><small>${product ? money(product.price * quantity) : 'Remove to continue'}</small></div>
      <div class="quantity">${button('−', 'minus', id, 'small')}<span>${quantity}</span>${button('+', 'add', id, 'small')}</div>${button('Remove', 'remove', id, 'small danger')}</article>`
          )
          .join('')}</div>`
      : empty('Add a product to start the sale.');
    sessionStorage.setItem(cartKey, JSON.stringify(cart));
    const summary = root.querySelector('[data-totals]');
    let totals = { subtotal: 0, discount: 0, tax: 0, total: 0 },
      message = '';
    try {
      if (lines.length)
        totals = priceCart(
          lines.map(({ product, quantity }) => ({
            price: product?.price,
            quantity
          })),
          discount.valueAsNumber,
          state.preferences.taxRate
        );
    } catch (error) {
      message = error.message;
    }
    summary.innerHTML = `<dl class="receipt-totals">${[
      ['Subtotal', totals.subtotal],
      ['Discount', totals.discount],
      ['Tax (' + state.preferences.taxRate + '%)', totals.tax],
      ['Total', totals.total]
    ]
      .map(
        ([label, value]) =>
          `<div><dt>${label}</dt><dd>${money(value)}</dd></div>`
      )
      .join('')}</dl>`;
    form.querySelector('.form-error').textContent = message;
    form.querySelector('[type=submit]').disabled = !lines.length || !!message;
  }
  const change = (id, amount) => {
    const product = read().products.find((p) => p.id === id);
    const line = cart.find((item) => item.id === id);
    const quantity = (line?.quantity ?? 0) + amount;
    if (
      amount > 0 &&
      (!product || product.status !== 'Active' || quantity > product.quantity)
    ) {
      notify('Insufficient stock.', true);
      return;
    }
    if (quantity <= 0) cart = cart.filter((item) => item.id !== id);
    else if (line) line.quantity = quantity;
    else cart.push({ id, quantity });
    renderCart();
  };
  onActions(root, {
    add: (id) => change(id, 1),
    minus: (id) => change(id, -1),
    remove: (id) => {
      cart = cart.filter((row) => row.id !== id);
      renderCart();
    }
  });
  query.addEventListener('input', catalog);
  discount.addEventListener('input', renderCart);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    try {
      const order = await update((state) =>
        sell(state, cart, form.elements.customer.value, discount.valueAsNumber)
      );
      cart = [];
      form.reset();
      catalog();
      renderCart();
      showDialog(
        'Sale completed',
        `<p>Order <strong>${e(order.number)}</strong> was recorded for ${money(order.total)}.</p><div class="actions"><a class="button primary" href="./invoices.html?id=${encodeURIComponent(order.id)}">Open invoice</a><a class="button" href="./orders.html?id=${encodeURIComponent(order.id)}">View order</a></div>`
      );
    } catch (error) {
      form.querySelector('.form-error').textContent = error.message;
      submit.disabled = false;
    }
  });
  catalog();
  renderCart();
}
