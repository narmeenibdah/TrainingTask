import { hydrateImages, productImage } from '../components/product-image.js';
import { button, empty, notify, onActions, option } from '../components/ui.js';
import { read } from '../storage/store.js';
import { escape as e, matches, money } from '../utils/format.js';
import { addToCart } from './shop-cart.js';

const productUrl = (id) => './shop-product.html?id=' + encodeURIComponent(id);
const availability = (product) =>
  product.quantity ? product.quantity + ' available' : 'Out of stock';

function bindAdd(root, accountId) {
  onActions(root, {
    add(id) {
      try {
        const name = addToCart(accountId, id);
        notify(name + ' added to your cart.');
      } catch (problem) {
        notify(problem.message, true);
      }
    }
  });
}

export function renderCatalog(root, accountId) {
  const form = root.querySelector('form');
  const target = root.querySelector('[data-catalog]');
  const clear = form.querySelector('[data-clear-filters]');
  const count = root.querySelector('[data-count]');
  const controls = [...form.querySelectorAll('[name]')];
  form.elements.category.insertAdjacentHTML(
    'beforeend',
    read()
      .categories.map((row) => option(row.id, row.name))
      .join('')
  );
  const url = new URL(location.href);
  for (const control of controls) {
    const saved = url.searchParams.get(control.name);
    if (saved !== null &&
        (!control.options || [...control.options].some((option) => option.value === saved))) {
      control.value = saved;
    }
  }

  function render() {
    const {
      query,
      category,
      availability: filter,
      sort
    } = Object.fromEntries(new FormData(form));
    for (const { name, value } of controls) {
      if (value) url.searchParams.set(name, value);
      else url.searchParams.delete(name);
    }
    if (url.href !== location.href) history.replaceState(history.state, '', url);
    clear.disabled = controls.every(({ value }) => !value);
    const products = read()
      .products.filter(
        (product) =>
          product.status === 'Active' &&
          (!category || product.categoryId === category) &&
          (!filter || product.quantity > 0) &&
          (matches(product.name, query) || matches(product.sku, query))
      )
      .sort((a, b) => {
        const byPrice = sort === 'price-asc' ? a.price - b.price
          : sort === 'price-desc' ? b.price - a.price : 0;
        return byPrice || a.name.localeCompare(b.name);
      });
    count.textContent = products.length === 1 ? '1 product' : products.length + ' products';
    target.innerHTML = products.length
      ? `<div class="shop-grid">${products
          .map(
            (product) => `
      <article class="shop-product">
        <a class="shop-product-photo" href="${productUrl(product.id)}" aria-label="View ${e(product.name)}">${productImage(product, true)}</a>
        <div class="shop-product-info">
          <p>${e(product.sku)}</p>
          <h2><a href="${productUrl(product.id)}">${e(product.name)}</a></h2>
          <div><strong>${money(product.price)}</strong><span>${availability(product)}</span></div>
          ${product.quantity ? button('Add to cart', 'add', product.id, 'small shop-add') : ''}
        </div>
      </article>
    `
          )
          .join('')}</div>`
      : empty('No products match these filters. Try another search or clear your filters.');
    hydrateImages(target);
  }
  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', render);
  form.addEventListener('reset', () => queueMicrotask(() => {
    render();
    form.elements.query.focus();
  }));
  bindAdd(root, accountId);
  render();
}

export function renderProduct(root, accountId) {
  const id = new URLSearchParams(location.search).get('id');
  const { products, categories } = read();
  const product = products.find(
    (row) => row.id === id && row.status === 'Active'
  );
  const target = root.querySelector('[data-product]');
  if (!product) {
    target.innerHTML =
      '<h1>Product unavailable</h1>' +
      empty('This product is no longer listed.');
    return;
  }
  const category = categories.find((row) => row.id === product.categoryId);
  target.innerHTML = `<div class="shop-detail">
    <div class="shop-product-photo">${productImage(product, true)}</div>
    <div>
      <p class="section-label">${e(category?.name ?? '')} · ${e(product.sku)}</p>
      <h1>${e(product.name)}</h1>
      <p>${e(product.description)}</p>
      <strong>${money(product.price)}</strong>
      <p>${availability(product)}</p>
      <div class="actions">
        ${product.quantity ? button('Add to cart', 'add', product.id, 'primary') : ''}
        <a class="button" href="./shop-cart.html">View cart</a>
      </div>
    </div>
  </div>`;
  hydrateImages(target);
  bindAdd(root, accountId);
}
