import { cartItems, createOrder, customerRecords, setCartQuantity } from '../dashboard/commerce.js';
import { totalOrder } from '../dashboard/data.js';
import { escape, money, icon } from '../dashboard/ui.js';
import { productPhoto } from './catalog.js';
import { emptyState, heading } from './components.js';

export function defaults(query) {
  return { placed: query.get('placed') };
}

export function render({ account, options }) {
  const items = cartItems(account);
  const confirmation = customerRecords('orders', account).find((order) => order.id === options.placed);
  const intro = heading('Studio shop', 'Your shopping bag.', 'Review your products and place a simulated order.');
  if (!items.length) {
    if (!confirmation) return intro + emptyState('Your bag is empty', 'Explore the studio shop to find something for your routine.', 'Browse shop', './shop.html');
    return intro + `<section class="portal-empty" role="status"><span class="portal-feature-icon">${icon('orders')}</span><h2>Demo order placed</h2>
      <p class="portal-muted">Order #${escape(confirmation.id.slice(1))} · ${money(totalOrder(confirmation))}. No payment was taken.</p>
      <a class="portal-button" href="./orders.html">View my orders</a></section>`;
  }
  const subtotal = items.reduce((total, item) => total + (item.product?.price ?? 0) * item.quantity, 0);
  const blocked = items.some(({ product, quantity }) => !product || product.stock < quantity);
  return intro + `<div class="portal-two-column">
    <section class="portal-panel" aria-labelledby="bag-items"><h2 id="bag-items">Bag items</h2>
      <ul class="portal-record-list">${items.map(({ id, product, quantity }) => {
        const available = product?.stock ?? 0;
        return `<li class="portal-bag-item">${productPhoto(product, true)}
          <div class="min-w-0"><h3 class="wrap-anywhere">${escape(product?.name ?? 'Unavailable product')}</h3>
          <p class="portal-muted text-sm">${product ? money(product.price) + ' each · ' + available + ' available' : 'This product was removed from the shop.'}</p>
          ${available < quantity ? '<p class="portal-error">Reduce the quantity or remove this item.</p>' : ''}
          <div class="mt-2 flex flex-wrap items-end gap-2">
            ${available ? `<label class="portal-field"><span class="sr-only">Quantity for ${escape(product.name)}</span><input class="portal-quantity" type="number" name="qty-${escape(id)}" data-quantity-id="${escape(id)}" min="1" max="${available}" step="1" value="${quantity}" required></label>` : ''}
            <button class="portal-text-link" type="button" data-portal-action="remove" data-id="${escape(id)}">Remove<span class="sr-only"> ${escape(product?.name ?? 'unavailable product')}</span></button>
          </div></div>
          <strong class="portal-bag-price">${product ? money(product.price * quantity) : '—'}</strong>
        </li>`;
      }).join('')}</ul>
    </section>
    <section class="portal-panel portal-summary"><p class="portal-kicker">Demo checkout</p><h2>Order summary</h2>
      <dl class="portal-summary-list"><div><dt>Subtotal</dt><dd>${money(subtotal)}</dd></div><div><dt>Total</dt><dd>${money(subtotal)}</dd></div></dl>
      <p class="portal-muted mb-3 text-sm">No card, shipping address, or real payment is collected.</p>
      <button class="portal-button w-full" type="button" data-portal-action="checkout"${blocked ? ' disabled' : ''}>Place demo order</button>
    </section>
  </div>`;
}

async function editQuantity(context, id, quantity) {
  const result = await context.write((account) => setCartQuantity(account, id, quantity));
  context.notice(result.error ?? result.message);
  context.refresh();
}

export function change(input, context) {
  if (input.dataset.quantityId) editQuantity(context, input.dataset.quantityId, input.valueAsNumber);
}

export function click(trigger, context) {
  if (trigger.dataset.portalAction === 'remove') editQuantity(context, trigger.dataset.id, 0);
  if (trigger.dataset.portalAction === 'checkout') {
    const quote = cartItems(context.account).map(({ id, quantity, product }) => ({ id, quantity, price: product?.price }));
    context.confirm('Place this demo order?', 'This updates local inventory. No money will be charged.', async () => {
      const result = await context.write((account) => createOrder(account, quote));
      if (result.error) {
        context.notice(result.error);
        context.refresh();
        return;
      }
      location.assign('./cart.html?placed=' + encodeURIComponent(result.order.id));
    }, 'Place demo order');
  }
}
