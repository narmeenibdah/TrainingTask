import { imageMarkup } from '../media/catalog-images.js';
import { categories, state } from '../dashboard/data.js';
import { cartContents, setCartQuantity } from '../dashboard/commerce.js';
import { escape, money, availability } from '../dashboard/ui.js';
import { emptyState, heading, selectField, statusPill } from './components.js';

const serviceCategories = {
  'Facial treatments': ['', 'Personalized skincare treatments for your skin goals.'],
  'Hair care': ['hair', 'Studio hair care for a polished finish.'],
  'Nail care': ['nails', 'Thoughtful nail care and a fresh finish.'],
  'Massage and spa': ['massage', 'A restorative treatment with time to unwind.'],
  'Makeup': ['makeup', 'Makeup tailored to your features and occasion.'],
  'Eyebrow and lash': ['brows', 'Defined brows and lashes, tailored to your look.'],
};

export function serviceCard(service) {
  const [, description] = serviceCategories[service.category] ?? serviceCategories['Facial treatments'];
  return `<article class="portal-card">
    ${imageMarkup(service, 'services', 'portal-card-image')}
    <div class="portal-card-body">
      <p class="portal-kicker">${escape(service.category)}</p>
      <h3>${escape(service.name)}</h3>
      <p class="portal-muted text-sm leading-relaxed">${escape(service.description || description)}</p>
      <div class="portal-card-meta"><span>${service.duration} min</span><strong>${money(service.price)}</strong></div>
      <a class="portal-button portal-outline mt-auto w-fit" href="./booking.html?service=${encodeURIComponent(service.id)}">Book now<span class="sr-only">: ${escape(service.name)}</span></a>
    </div>
  </article>`;
}

export function productPhoto(product, compact = false) {
  return imageMarkup(product, 'products', compact ? 'size-22 shrink-0 rounded-lg object-cover' : 'portal-card-image');
}

export function productCard(product, featured = false) {
  return `<article class="portal-card">
    <div class="relative">${productPhoto(product)}<div class="absolute top-3 right-3">${statusPill(availability(product.stock))}</div></div>
    <div class="portal-card-body">
      <p class="portal-kicker">${escape(product.category)}</p>
      <h3>${escape(product.name)}</h3>
      <p class="portal-muted text-sm leading-relaxed">${escape(product.description || 'A beauty essential from the GlowSpace studio collection.')}</p>
      ${featured ? '' : `<details class="catalog-details"><summary>Product details</summary><p class="portal-muted mt-1 text-sm">Collection: ${escape(product.category)} · ${product.stock} currently available.</p></details>`}
      <div class="portal-card-meta"><span>${product.stock} available</span><strong>${money(product.price)}</strong></div>
      ${featured ? '<a class="portal-button portal-outline mt-auto w-fit" href="./shop.html">Browse shop</a>'
        : `<button class="portal-button portal-outline mt-auto w-fit" type="button" data-portal-action="add" data-id="${escape(product.id)}"${product.stock ? '' : ' disabled'}>${product.stock ? 'Add to bag' : 'Out of stock'}<span class="sr-only">: ${escape(product.name)}</span></button>`}
    </div>
  </article>`;
}

function catalog(kind) {
  const isShop = kind === 'products';
  return {
    defaults: (query) => ({ search: '', category: categories[kind].includes(query.get('category')) ? query.get('category') : '', sort: 'name', stock: '' }),
    render({ options }) {
      const list = state[kind].filter((record) => (isShop || record.available) &&
        (!options.category || options.category === record.category) && (!options.stock || record.stock > 0) &&
        [record.name, record.category, record.description].join(' ').toLowerCase().includes(options.search.trim().toLowerCase()));
      const sorter = options.sort === 'price-up' ? (a, b) => a.price - b.price : options.sort === 'price-down'
        ? (a, b) => b.price - a.price : (a, b) => a.name.localeCompare(b.name);
      list.sort(sorter);
      const controls = `<div class="portal-filters">
        <label class="portal-field"><span>Search ${isShop ? 'products' : 'services'}</span><input type="search" name="search" value="${escape(options.search)}" placeholder="${isShop ? 'Serum, makeup…' : 'Facial, manicure…'}"></label>
        ${selectField('category', 'Category', [['', 'All categories'], ...categories[kind].map((value) => [value, value])], options.category)}
        ${isShop ? selectField('stock', 'Availability', [['', 'All stock'], ['available', 'In stock']], options.stock) + selectField('sort', 'Sort by', [['name', 'Name A–Z'], ['price-up', 'Lowest price'], ['price-down', 'Highest price']], options.sort) : ''}
      </div>`;
      return heading(isShop ? 'Studio shop' : 'The treatment menu', isShop ? 'Beauty essentials.' : 'Make time for care.',
        isShop ? 'Explore skincare, haircare, makeup, and tools for your routine.' : 'Find a treatment, choose your specialist, and request a visit.')
        + (isShop ? '<aside class="portal-promotion portal-promotion-compact"><p class="portal-kicker">The studio edit</p><h2>Essentials for your everyday ritual.</h2><p class="portal-muted text-sm">Discover new arrivals in skin, hair, and body care.</p></aside>' : '')
        + controls + (list.length ? `<section aria-labelledby="catalog-heading"><h2 class="sr-only" id="catalog-heading">${isShop ? 'Products' : 'Available treatments'}</h2><p class="portal-muted mb-3 text-sm" aria-live="polite">${list.length} ${isShop ? 'products' : 'services'}</p>
          <div class="portal-card-grid">${list.map((record) => isShop ? productCard(record) : serviceCard(record)).join('')}</div></section>`
          : emptyState('No matches', 'Try another search or choose a different category.'));
    },
    change(input, context) {
      if (!(input.name in context.options)) return;
      context.options[input.name] = input.value;
      context.refresh();
    },
    async click(trigger, context) {
      if (!isShop || trigger.dataset.portalAction !== 'add') return;
      const id = trigger.dataset.id;
      const result = await context.write((account) => setCartQuantity(account, id, (cartContents(account)[id] ?? 0) + 1));
      context.notice(result.error ?? 'Added to your bag.');
      const bag = document.querySelector('#portal-bag-count');
      if (!result.error) {
        const count = Object.values(cartContents(context.account)).reduce((total, quantity) => total + quantity, 0);
        bag.textContent = count;
        bag.parentElement.setAttribute('aria-label', 'Shopping bag, ' + count + (count === 1 ? ' item' : ' items'));
      }
    },
  };
}

export const services = catalog('services');
export const shop = catalog('products');
