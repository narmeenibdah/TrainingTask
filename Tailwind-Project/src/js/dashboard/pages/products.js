import { state, categories } from '../data.js';
import { icon, escape, money, button, badge, availability, select, search, chips, empty, table, productImage } from '../ui.js';
import { all, sortName, matches, edit, view, remove, group, card } from '../collection-tools.js';

const sortOptions = [['name', 'Name A–Z'], ['price-low', 'Lowest price'], ['price-high', 'Highest price']];

export const defaults = () => ({ search: '', category: '', sort: 'name', view: 'grid', stock: '' });

export const controls = (options) => group(search('Search products', options.search) + select('category', 'Category', all('All categories', categories.products), options.category)
    + select('stock', 'Availability', all('Any stock', ['In stock', 'Low stock', 'Out of stock', 'Needs restock']), options.stock)
    + select('sort', 'Sort by', sortOptions, options.sort) + chips(
      button('Grid', 'view-mode', { id: 'grid', glyph: 'grid', pressed: options.view === 'grid' }),
      button('Table', 'view-mode', { id: 'table', glyph: 'list', pressed: options.view === 'table' }),
    ));

export function render(options) {
  const sort = {
    name: sortName, 'price-low': (a, b) => a.price - b.price || sortName(a, b),
    'price-high': (a, b) => b.price - a.price || sortName(a, b),
  };
  const filtered = state.products.filter((item) => (!options.category || item.category === options.category)
    && (!options.stock || (options.stock === 'Needs restock' ? item.stock <= 5 : availability(item.stock) === options.stock))
    && matches(options.search, item.name, item.category)).sort(sort[options.sort] ?? sortName);
  const low = state.products.filter((item) => item.stock <= 5).length;
  const summary = `<p class="dash-inventory-summary">${icon('products', 'size-4')} ${filtered.length} of ${state.products.length} products <span class="ml-auto">${low} at or below 5 units</span></p>`;
  if (options.view === 'table') return summary + card(table(['Product', 'Category', 'Price', 'Stock', 'Availability', 'Actions'], filtered.map((item) => [
    '<span class="flex items-center gap-3">' + productImage(item, true) + escape(item.name) + '</span>',
    escape(item.category), money(item.price), item.stock, badge(availability(item.stock)), chips(view(item.id), edit(item.id), remove(item.id)),
  ]), 'Product inventory'));
  if (!filtered.length) return summary + card(empty());
  return summary + `<div class="dash-catalog">${filtered.map((item) => `<article class="dash-product">
    <div class="relative">${productImage(item)}<span class="absolute top-3 right-3">${badge(availability(item.stock))}</span></div>
    <div class="flex flex-1 flex-col p-4 sm:p-5">
      <p class="dash-kicker">${escape(item.category)}</p><h2 class="mt-1 text-lg font-semibold">${escape(item.name)}</h2>
      <p class="dash-muted mt-3 flex flex-wrap items-center justify-between gap-2 text-sm"><strong class="text-lg text-dash-text">${money(item.price)}</strong><span>${item.stock} in stock</span></p>
      <div class="mt-auto flex flex-wrap gap-2 pt-4">${view(item.id)}${edit(item.id)}${remove(item.id)}</div>
    </div>
  </article>`).join('')}</div>`;
}
