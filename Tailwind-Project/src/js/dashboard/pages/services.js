import { state, categories } from '../data.js';
import { icon, escape, money, badge, select, search, empty } from '../ui.js';
import { all, sortName, matches, edit, remove, group, card } from '../collection-tools.js';
import { imageMarkup } from '../../media/catalog-images.js';

export const defaults = () => ({ search: '', category: '' });

export const controls = (options) => group(search('Search services', options.search) + select('category', 'Category', all('All categories', categories.services), options.category));

export function render(options) {
  const filtered = state.services.filter((item) => (!options.category || item.category === options.category) && matches(options.search, item.name, item.category)).sort(sortName);
  if (!filtered.length) return card(empty());
  return `<div class="dash-catalog">${filtered.map((item) => `<article class="dash-panel dash-service">
    <div class="relative">${imageMarkup(item, 'services', 'aspect-[2] w-full rounded-lg object-cover')}<span class="absolute top-2 right-2">${badge(item.available ? 'Available' : 'Unavailable')}</span></div>
    <p class="dash-kicker mt-5">${escape(item.category)}</p><h2 class="mt-1 text-xl font-semibold">${escape(item.name)}</h2>
    <p class="dash-muted mt-3 flex flex-wrap items-center gap-2 text-sm">${icon('clock', 'size-4')} ${item.duration} min <span class="ml-auto text-lg font-semibold text-dash-text">${money(item.price)}</span></p>
    <div class="mt-5 flex flex-wrap gap-2 border-t border-dash-line pt-4">${edit(item.id)}${remove(item.id)}</div>
  </article>`).join('')}</div>`;
}
