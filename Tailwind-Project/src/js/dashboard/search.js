import { state, customerName } from './data.js';
import { icon, escape, empty, dateLabel } from './ui.js';
import { sections } from './components.js';
import { recordLabel } from './records.js';

export function openDashboardSearch(modal, openDialog, trigger, storedSearch = '') {
  openDialog('Search dashboard', `<label class="dash-field"><span>Search pages or demo records</span><input id="global-search" type="search" maxlength="120" placeholder="Search appointments, customers, products…" value="${escape(storedSearch)}"></label><div id="global-results" class="dash-search-results mt-3" aria-live="polite"></div>`, { focus: trigger });
  const input = modal.querySelector('#global-search');
  input.focus();
  input.select();
  input.addEventListener('input', () => renderSearch(modal, input.value));
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    modal.close();
  });
  renderSearch(modal, input.value);
}

function renderSearch(modal, value) {
  const query = value.trim().toLocaleLowerCase();
  const links = Object.entries(sections).filter(([, item]) => item.name.toLowerCase().includes(query))
    .map(([key, item]) => [key, item.name, 'Page', '']);
  if (query) {
    const records = [
      ...state.customers.map((item) => ['customers', item.name, 'Customer', item.name]),
      ...state.products.map((item) => ['products', item.name, 'Product', item.name]),
      ...state.services.map((item) => ['services', item.name, 'Service', item.name]),
      ...state.orders.map((item) => ['orders', '#' + item.id.slice(1) + ' · ' + customerName(item), 'Order', item.id.slice(1)]),
      ...state.appointments.map((item) => ['appointments', recordLabel('appointments', item), 'Appointment · ' + dateLabel(item.date), customerName(item), item.date]),
    ];
    links.push(...records.filter(([, label]) => label.toLocaleLowerCase().includes(query)).slice(0, 12));
  }
  modal.querySelector('#global-results').innerHTML = links.length ? `<ul>${links.map(([key, title, type, search, date]) => `<li><a href="./${key}.html${search ? '?q=' + encodeURIComponent(search) : ''}${date ? '&date=' + encodeURIComponent(date) : ''}">
    <span>${escape(title)}</span><small class="dash-muted">${escape(type)}</small>${icon('chevron', 'size-4')}</a></li>`).join('')}</ul>` : empty('No matching pages or demo records.');
}
