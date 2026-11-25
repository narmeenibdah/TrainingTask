import { escape as e } from '../utils/format.js';
const strokes = {
  dashboard:
    '<rect x="3" y="3" width="7" height="8" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="3" y="15" width="7" height="6" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10M7 5l9 4"/>',
  layers: '<path d="M3 8l9-5 9 5-9 5-9-5zm0 4 9 5 9-5M3 16l9 5 9-5"/>',
  truck:
    '<path d="M3 5h12v12H3zM15 9h4l3 4v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  users:
    '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 3c3 0 4 2 4 5"/>',
  cart: '<path d="M2 4h3l2 11h12l2-8H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
  document: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
  chart: '<path d="M3 3v18h18M7 16v-4m5 4V8m5 8V5"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  check:
    '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="m9 3-1 3-3 1-2 4 2 2v4l4 3 3-1 3 1 4-3v-4l2-2-2-4-3-1-1-3z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  moon: '<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  alert: '<path d="m12 3 10 17H2zM12 9v4m0 3v1"/>',
  dollar: '<path d="M12 2v20m5-15h-7a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6H7"/>',
  logout: '<path d="M11 4H5v16h6m4-13 5 5-5 5m-6-5h11"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  trend: '<path d="m3 17 6-6 4 4 7-8m-5 0h5v5"/>'
};
export const icon = (name, size = 19) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${strokes[name] || strokes.box}</svg>`;
export const button = (label, action, id = '', variant = '') =>
  `<button type="button" class="button ${variant}" data-action="${action}" data-id="${e(id)}">${label}</button>`;
export const badge = (value) =>
  `<span class="badge ${['Out of stock', 'Cancelled', 'High'].includes(value) ? 'bad' : ['Low stock', 'Processing', 'Medium'].includes(value) ? 'warn' : ['Archived', 'Low'].includes(value) ? 'neutral' : 'good'}">${e(value)}</span>`;
export const empty = (message = 'No matching records.') =>
  `<div class="empty">${icon('box', 28)}<p>${e(message)}</p></div>`;
export function table(headers, rows) {
  if (!rows.length) return empty();

  const columns = headers.map((label) => `<th scope="col">${e(label)}</th>`);
  const body = rows.map((row) => {
    const cells = row.map((cell) => `<td>${cell}</td>`);
    return `<tr>${cells.join('')}</tr>`;
  });

  return `<div class="table-scroll">
    <table>
      <thead>
        <tr>${columns.join('')}</tr>
      </thead>
      <tbody>${body.join('')}</tbody>
    </table>
  </div>`;
}
export const panel = (title, body, aside = '', subtitle = '') =>
  `<section class="panel"><header class="panel-head"><div><h2>${e(title)}</h2>${subtitle ? `<p>${e(subtitle)}</p>` : ''}</div>${aside}</header>${body}</section>`;
export const option = (value, label = value) =>
  `<option value="${e(value)}">${e(label)}</option>`;
export const select = (name, label, options) =>
  `<label>${e(label)}<select name="${name}">${options.join('')}</select></label>`;
export const field = (name, label, value = '', type = 'text', attrs = '') =>
  `<label>${e(label)}<input name="${name}" type="${type}" value="${e(value)}" ${attrs}></label>`;
export const actionGroup = (...items) =>
  `<div class="row-actions">${items.join('')}</div>`;

const dialog = () => document.querySelector('#dialog');
export function showDialog(title, body, submit, label = 'Save changes') {
  const node = dialog();
  const wasOpen = node.open;
  const footer = submit
    ? `<footer>
        <button type="button" class="button" data-close>Cancel</button>
        <button class="button primary" type="submit">${e(label)}</button>
      </footer>`
    : '';
  node.innerHTML = `<header>
      <h2 id="dialog-title">${e(title)}</h2>
      <button type="button" class="icon-button" data-close aria-label="Close">
        ${icon('close')}
      </button>
    </header>
    <form>
      <div class="dialog-body">
        ${body}
        <p class="form-error" role="alert"></p>
      </div>
      ${footer}
    </form>`;
  node
    .querySelectorAll('[data-close]')
    .forEach((btn) => btn.addEventListener('click', () => node.close()));
  if (submit)
    node.querySelector('form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const error = form.querySelector('.form-error');
      const submitButton = form.querySelector('[type=submit]');
      error.textContent = '';
      submitButton.disabled = true;
      try {
        const keepOpen = await submit(new FormData(form), form);
        if (keepOpen !== false) node.close();
      } catch (err) {
        error.textContent = err.message;
      } finally {
        submitButton.disabled = false;
      }
    });
  if (!wasOpen) node.showModal();
  return node;
}
export const confirm = (title, message, submit, label = 'Delete') =>
  showDialog(title, `<p>${e(message)}</p>`, submit, label);
export let noticeTimer;
export function notify(message, error = false) {
  const node = document.querySelector('#notice');
  node.textContent = message;
  node.className = error ? 'visible error' : 'visible';
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    node.className = '';
  }, 4500);
}
// A single listener handles action buttons, including rows rendered later.
export function onActions(root, handlers) {
  root.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (target && root.contains(target) && handlers[target.dataset.action])
      handlers[target.dataset.action](target.dataset.id, target);
  });
}
export function filterForm(root, render) {
  const form = root.querySelector('[data-filters]');
  form.addEventListener('submit', (event) => event.preventDefault());
  const apply = () => render(Object.fromEntries(new FormData(form)));
  form.addEventListener('input', apply);
  return apply;
}
export function pager(count, page, size) {
  const pages = Math.max(1, Math.ceil(count / size));
  return `<div class="pagination"><span>${count ? (page - 1) * size + 1 : 0}–${Math.min(page * size, count)} of ${count} records</span><div><button type="button" class="button small" data-action="page" data-id="${page - 1}" ${page <= 1 ? 'disabled' : ''}>Previous</button><span>Page ${page} of ${pages}</span><button type="button" class="button small" data-action="page" data-id="${page + 1}" ${page >= pages ? 'disabled' : ''}>Next</button></div></div>`;
}
