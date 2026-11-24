import { businessPreferences } from './business.js';
import { imageMarkup } from '../media/catalog-images.js';
import { customerName, serviceName, fromDate, state } from './data.js';

const paths = {
  overview: '<rect x="3" y="3" width="7" height="8" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="3" y="15" width="7" height="6" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/>',
  appointments: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h3m3 0h2"/>',
  customers: '<circle cx="9" cy="8" r="3"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m1-16a3 3 0 1 1 0 6m2 4a4 4 0 0 1 3 4v2"/>',
  services: '<path d="M12 3 9.5 9.5 3 12l6.5 2.5L12 21l2.5-6.5L21 12l-6.5-2.5L12 3Zm6 1v4m-2-2h4"/>',
  products: '<path d="m3 7 9-4 9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4m-9 4v10M7 5l9 4"/>',
  orders: '<path d="M5 8h14l2 13H3L5 8Zm4 2V6a3 3 0 1 1 6 0v4"/>',
  analytics: '<path d="M4 4v16h16M8 16l4-5 3 2 5-6m-4 0h4v4"/>',
  reports: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10zm0 0v7h7M8 14h8m-8 3h5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m10 3-.6 2.2-2 .9-2-.7-2 3.5L5 10.5v3l-1.6 1.6 2 3.5 2-.7 2 .9L10 21h4l.6-2.2 2-.9 2 .7 2-3.5-1.6-1.6v-3l1.6-1.6-2-3.5-2 .7-2-.9L14 3z"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/>',
  bell: '<path d="M5 17h14l-2-4V9a5 5 0 1 0-10 0v4l-2 4Zm5 3a2 2 0 0 0 4 0"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
  moon: '<path d="M20 15.2A8 8 0 0 1 8.8 4 8 8 0 1 0 20 15.2Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="m15 6-6 6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
  warning: '<path d="M10.3 4.9 3.4 17a2 2 0 0 0 1.7 3h13.8a2 2 0 0 0 1.7-3L13.7 4.9a2 2 0 0 0-3.4 0ZM12 9v4m0 3h.01"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  list: '<path d="M8 6h12M8 12h12m-12 6h12M4 6h.01M4 12h.01M4 18h.01"/>',
  out: '<path d="M13 5h6v6m0-6-9 9m0-8H5v13h13v-5"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
};
export const icon = (name, size = 'size-5') => '<svg class="dash-icon ' + size + '" viewBox="0 0 24 24" aria-hidden="true">' + (paths[name] ?? '') + '</svg>';
export const escape = (value = '') => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const currencies = new Map();
function formatter() {
  const { currency } = businessPreferences(state);
  if (!currencies.has(currency)) currencies.set(currency, new Intl.NumberFormat('en-US', { style: 'currency', currency, trailingZeroDisplay: 'stripIfInteger' }));
  return currencies.get(currency);
}
export const money = (value) => formatter().format(value);
export const currencySymbol = () => formatter().formatToParts(0).find((part) => part.type === 'currency').value;
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
export const dateLabel = (value) => shortDate.format(fromDate(value));
export const timeLabel = (value) => {
  const [hour, minute] = value.split(':').map(Number);
  return (hour % 12 || 12) + ':' + String(minute).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM');
};
export const initials = (name) => escape(name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase());
export const avatar = (name) => '<span class="dash-avatar" aria-hidden="true">' + initials(name) + '</span>';
export const person = (name, detail = '') => '<span class="flex items-center gap-3">' + avatar(name) + '<span><strong class="block font-semibold">' + escape(name) + '</strong>' + (detail ? '<small class="dash-muted">' + escape(detail) + '</small>' : '') + '</span></span>';
export const button = (label, action, options = {}) => {
  const { id = '', variant = '', glyph = '', pressed, title = '' } = options;
  return `<button type="button" class="dash-button ${variant}" data-action="${action}"${id ? ` data-id="${escape(id)}"` : ''}${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}${title ? ` aria-label="${escape(title)}" title="${escape(title)}"` : ''}>${glyph ? icon(glyph, 'size-4') : ''}${escape(label)}</button>`;
};
export const badge = (label) => {
  const good = ['Confirmed', 'Completed', 'Available', 'In stock', 'Paid'];
  const warning = ['Pending', 'Processing', 'Low stock', 'Unpaid'];
  const danger = ['Cancelled', 'Rejected', 'Out of stock', 'Unavailable'];
  const tone = good.includes(label) ? 'good' : warning.includes(label) ? 'warn' : danger.includes(label) ? 'danger' : 'neutral';
  return `<span class="dash-badge ${tone}">${escape(label)}</span>`;
};
export const availability = (quantity) => quantity === 0 ? 'Out of stock' : quantity <= 5 ? 'Low stock' : 'In stock';

export function select(name, label, options, value) {
  const optionHtml = options.map((option) => {
    const [key, text] = Array.isArray(option) ? option : [option, option];
    return `<option value="${escape(key)}"${String(value) === String(key) ? ' selected' : ''}>${escape(text)}</option>`;
  }).join('');
  return `<label class="dash-field"><span>${escape(label)}</span><select name="${escape(name)}" data-filter="${escape(name)}">${optionHtml}</select></label>`;
}

export function search(label, value) {
  return `<label class="dash-field dash-filter-search"><span>${escape(label)}</span><span class="relative block">${icon('search', 'size-4 absolute top-3 left-3 dash-muted')}<input type="search" name="search" data-filter="search" value="${escape(value)}" class="!pl-9" placeholder="Search…"></span></label>`;
}

export const chips = (...items) => '<div class="flex flex-wrap items-center gap-2">' + items.join('') + '</div>';
export const empty = (message = 'No records match your filters.') => '<p class="dash-empty">' + escape(message) + '</p>';
export const panel = (heading, content, extra = '') => `<section class="dash-panel min-w-0"><div class="dash-panel-head"><h2>${escape(heading)}</h2>${extra}</div>${content}</section>`;

export function table(headers, rows, label) {
  if (!rows.length) return empty();
  return `<p class="dash-table-hint" aria-hidden="true" hidden>${icon('chevron', 'size-3')} Scroll sideways to see all columns</p>
    <div class="dash-table-scroll" role="region" aria-label="${escape(label)}"><table class="dash-table"><caption class="sr-only">${escape(label)}</caption><thead><tr>${headers.map((heading) => `<th scope="col">${escape(heading)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => '<tr>' + row.map((cell) => '<td>' + cell + '</td>').join('') + '</tr>').join('')}</tbody></table></div>`;
}

export function updateTableLayout(root) {
  for (const scroller of root.querySelectorAll('.dash-table-scroll')) {
    const scrollable = scroller.clientWidth > 0 && scroller.scrollWidth > scroller.clientWidth + 1;
    const hint = scroller.previousElementSibling;
    hint.hidden = !scrollable;
    if (scrollable) {
      scroller.tabIndex = 0;
      scroller.setAttribute('aria-description', 'Scroll sideways to see all columns.');
    } else {
      scroller.removeAttribute('tabindex');
      scroller.removeAttribute('aria-description');
    }
  }
}

export function pagination(items, current, pageSize = 8) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(current, pageCount);
  const start = (page - 1) * pageSize;
  return {
    records: items.slice(start, start + pageSize),
    controls: items.length > pageSize ? `<nav class="dash-pagination" aria-label="Pagination"><span>${start + 1}–${Math.min(start + pageSize, items.length)} of ${items.length}</span>
      <div class="flex gap-2">${page > 1 ? button('Previous', 'page', { id: page - 1 }) : ''}${page < pageCount ? button('Next', 'page', { id: page + 1 }) : ''}</div></nav>` : '',
  };
}

export function stats(items) {
  return `<dl class="dash-stats">${items.map(([label, value, glyph, detail = '']) => `<div class="dash-stat">
    <dt><span class="dash-icon-tile">${icon(glyph)}</span><span>${escape(label)}</span></dt>
    <dd>${escape(value)}${detail ? `<small class="dash-muted mt-0.5 block text-xs leading-relaxed font-normal tracking-normal">${escape(detail)}</small>` : ''}</dd>
  </div>`).join('')}</dl>`;
}

export function appointmentTable(items, actions = true) {
  return table(['Customer', 'Service', 'Date & time', 'Employee', 'Status', ...(actions ? ['Actions'] : [])], items.map((item) => [
    person(customerName(item)), escape(serviceName(item)), dateLabel(item.date) + ' · ' + timeLabel(item.time),
    escape(item.employee), badge(item.status), ...(actions ? [chips(
      button('Edit', 'edit', { id: item.id }),
      button('View', 'view', { id: item.id }),
      ...(item.status === 'Pending' ? [button('Approve', 'confirm-appointment', { id: item.id }), button('Reject', 'reject-appointment', { id: item.id })] : []),
      ...(item.status === 'Confirmed' ? [button('Complete', 'complete-appointment', { id: item.id })] : []),
      ...(['Confirmed', 'Pending'].includes(item.status) ? [button('Cancel', 'cancel-appointment', { id: item.id })] : []),
    )] : []),
  ]), 'Appointments');
}

export function productImage(product, compact = false) {
  return imageMarkup(product, 'products', compact ? 'size-11 shrink-0 rounded-lg object-cover' : 'aspect-[1.6] w-full object-cover');
}
