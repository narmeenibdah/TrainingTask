import { badge, button, empty, notify, onActions } from '../components/ui.js';
import { hydrateImages, productImage } from '../components/product-image.js';
import { customerAccount, customerCartKey } from '../core/auth.js';
import { priceCart, sell } from '../core/operations.js';
import { read, update } from '../storage/store.js';
import { escape as e, money, stock } from '../utils/format.js';

function readCart(accountId) {
  try {
    const lines = JSON.parse(
      sessionStorage.getItem(customerCartKey(accountId))
    );
    return Array.isArray(lines)
      ? lines.filter(
          (line) =>
            line &&
            typeof line.id === 'string' &&
            Number.isSafeInteger(line.quantity) &&
            line.quantity > 0
        )
      : [];
  } catch {
    return [];
  }
}

function saveCart(accountId, lines) {
  sessionStorage.setItem(customerCartKey(accountId), JSON.stringify(lines));
  updateCartCount(accountId);
}

export function updateCartCount(accountId) {
  const quantity = readCart(accountId).reduce(
    (sum, line) => sum + line.quantity,
    0
  );
  document.querySelector('[data-cart-count]').textContent =
    '(' + quantity + ')';
}

export function addToCart(accountId, id) {
  const product = read().products.find(
    (row) => row.id === id && row.status === 'Active'
  );
  const lines = readCart(accountId);
  const line = lines.find((row) => row.id === id);
  if (!product || (line?.quantity ?? 0) >= product.quantity) {
    throw new Error('There is no more stock available for this item.');
  }
  if (line) line.quantity += 1;
  else lines.push({ id, quantity: 1 });
  saveCart(accountId, lines);
  return product.name;
}

export function renderCart(root, accountId) {
  const submit = root.querySelector('[data-action=checkout]');
  const error = root.querySelector('[data-checkout-error]');
  const items = root.querySelector('[data-cart]');
  let checkingOut = false;

  function render() {
    const active = document.activeElement;
    const previousAction = items.contains(active) ? active.dataset.action : null;
    const previousId = previousAction ? active.dataset.id : null;
    const data = read();
    const lines = readCart(accountId).map((line) => ({
      ...line,
      product: data.products.find(
        (row) => row.id === line.id && row.status === 'Active'
      )
    }));
    const unavailable = lines.some(
      ({ product, quantity }) => !product || product.quantity < quantity
    );
    items.innerHTML = lines.length
      ? `<div class="shop-list">${lines
          .map(
            ({ id, product, quantity }) => `
      <article class="cart-item">
        ${product ? productImage(product) : '<span aria-hidden="true"></span>'}
        <div class="cart-item-info">
          <h2>${e(product?.name ?? 'Unavailable product')}</h2>
          <p>${product ? money(product.price) + ' each' : 'Remove this product to continue.'}</p>
          ${product ? badge(stock(product)) : ''}
          ${product && quantity > product.quantity ? `<p>Only ${product.quantity} available.</p>` : ''}
        </div>
        <div class="cart-quantity">
          ${button('−', 'decrease', id, 'small')}
          <span aria-label="Quantity">${quantity}</span>
          ${button('+', 'increase', id, 'small')}
        </div>
        <strong>${product ? money(product.price * quantity) : '—'}</strong>
        ${button('Remove', 'remove', id, 'small')}
      </article>
    `
          )
          .join('')}</div>`
      : empty('Your cart is empty.') +
        '<a class="button" href="./shop.html">Browse products</a>';
    hydrateImages(items);
    if (previousAction) {
      const controls = [...items.querySelectorAll('button')];
      const replacement = controls.find(
        (control) => control.dataset.action === previousAction && control.dataset.id === previousId
      );
      (replacement ?? controls[0] ?? items.querySelector('a'))?.focus({ preventScroll: true });
    }
    submit.disabled = checkingOut || unavailable || !lines.length;
    const totalsNode = root.querySelector('[data-totals]');
    totalsNode.textContent = '';
    if (unavailable)
      totalsNode.textContent = 'Adjust unavailable items to see your total.';
    else if (lines.length) {
      try {
        const totals = priceCart(
          lines.map(({ product, quantity }) => ({
            price: product.price,
            quantity
          })),
          0,
          data.preferences.taxRate
        );
        totalsNode.innerHTML = `<dl class="receipt-totals">
          <div><dt>Subtotal</dt><dd>${money(totals.subtotal)}</dd></div>
          <div><dt>Tax</dt><dd>${money(totals.tax)}</dd></div>
          <div><dt>Total</dt><dd>${money(totals.total)}</dd></div>
        </dl>`;
      } catch (problem) {
        submit.disabled = true;
        totalsNode.textContent = problem.message;
      }
    }
  }

  function reduceQuantity(id, remove) {
    const lines = readCart(accountId);
    const line = lines.find((row) => row.id === id);
    if (!line) return;
    line.quantity = remove ? 0 : line.quantity - 1;
    saveCart(
      accountId,
      lines.filter((row) => row.quantity > 0)
    );
    error.textContent = '';
    render();
  }

  onActions(root, {
    increase(id) {
      if (checkingOut) return;
      try {
        addToCart(accountId, id);
        error.textContent = '';
      } catch (problem) {
        notify(problem.message, true);
      }
      render();
    },
    decrease: (id) => {
      if (!checkingOut) reduceQuantity(id, false);
    },
    remove: (id) => {
      if (!checkingOut) reduceQuantity(id, true);
    },
    async checkout() {
      if (checkingOut || submit.disabled) return;
      checkingOut = true;
      submit.disabled = true;
      error.textContent = '';
      try {
        // The same locked write used by POS rechecks stock and commits all changes together.
        const order = await update((data) => {
          if (!customerAccount(data, accountId))
            throw new Error('Sign in again to continue.');
          return sell(data, readCart(accountId), accountId, 0);
        });
        saveCart(accountId, []);
        location.href = './shop-order.html?id=' + encodeURIComponent(order.id);
      } catch (problem) {
        error.textContent = problem.message;
        checkingOut = false;
        render();
      }
    }
  });
  render();
}
