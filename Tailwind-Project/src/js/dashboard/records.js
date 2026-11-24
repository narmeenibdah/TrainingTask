import { state, lookup, log, categories, memberships, staff, appointmentStatuses, orderStatuses, dateKey, customerName, serviceName, visitHistory, totalOrder, bookingConflict, isActiveBooking } from './data.js';
import { escape, money, dateLabel, timeLabel, person, badge, availability, table, empty, productImage } from './ui.js';
import { isDemoEmail } from '../account/data.js';
import { specialistsFor } from './catalog-data.js';
import { businessPreferences } from './business.js';

const select = (name, label, choices, value, placeholder = '') => `<label class="dash-field"><span>${label}</span>
  <select name="${name}" required>${placeholder ? `<option value="">${placeholder}</option>` : ''}${choices.map((item) => {
    const [key, text] = Array.isArray(item) ? item : [item, item];
    return `<option value="${escape(key)}"${String(value) === String(key) ? ' selected' : ''}>${escape(text)}</option>`;
  }).join('')}</select></label>`;
const input = (name, label, value, attributes = 'required') => `<label class="dash-field"><span>${label}</span><input name="${name}" value="${escape(value)}" ${attributes}></label>`;
const pairs = (items) => '<dl class="dash-detail-list">' + items.map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${value}</dd></div>`).join('') + '</dl>';

const nameField = (record, label = 'Name') => input('name', label, record?.name, 'required maxlength="80"');
const priceField = (record) => input('price', 'Price (' + businessPreferences(state).currency + ')', record?.price, 'type="number" min="0" max="100000" step="0.01" required');

export const names = { appointments: 'appointment', customers: 'customer', services: 'service', products: 'product', orders: 'order' };

export function recordLabel(collection, record) {
  if (collection === 'appointments') return serviceName(record) + ' for ' + customerName(record);
  if (collection === 'orders') return 'Order #' + record.id.slice(1);
  return record.name;
}

export function fields(collection, record, date) {
  if (collection === 'customers') {
    return nameField(record, 'Demo customer name')
      + input('email', 'Demo email (optional)', record?.email, 'type="email" maxlength="120" placeholder="name@example.com"')
      + input('phone', 'Demo phone (optional)', record?.phone, 'type="tel" maxlength="25" placeholder="202-555-0100"')
      + select('membership', 'Membership', memberships, record?.membership ?? 'New')
      + '<p class="dash-muted text-sm sm:col-span-2">Use a fictional name, an example.com email address, and a reserved 555-01xx phone number. Records stay in your browser.</p>';
  }
  if (collection === 'services') {
    return nameField(record, 'Service name')
      + select('category', 'Category', categories.services, record?.category ?? categories.services[0])
      + input('duration', 'Duration (minutes)', record?.duration, 'type="number" min="5" max="480" step="1" required')
      + priceField(record)
      + select('available', 'Availability', [['true', 'Available'], ['false', 'Unavailable']], record?.available ?? true)
      + input('description', 'Customer description (optional)', record?.description, 'maxlength="200"')
      + `<fieldset class="flex flex-wrap gap-3 rounded-lg border border-dash-line p-2 sm:col-span-2"><legend class="text-sm font-medium">Available specialists</legend>
        ${staff.map((employee) => `<label class="flex items-center gap-1.5 text-sm"><input type="checkbox" class="accent-dash-accent" name="specialists" value="${escape(employee)}"${specialistsFor(record).includes(employee) ? ' checked' : ''}>${escape(employee)}</label>`).join('')}
      </fieldset>`;
  }
  if (collection === 'products') {
    return nameField(record, 'Product name')
      + select('category', 'Category', categories.products, record?.category ?? categories.products[0])
      + priceField(record)
      + input('stock', 'Stock quantity', record?.stock, 'type="number" min="0" max="100000" step="1" required')
      + input('description', 'Customer description (optional)', record?.description, 'maxlength="200"');
  }
  if (collection === 'appointments') {
    const customers = state.customers.map((item) => [item.id, item.name]);
    const services = state.services.filter((item) => item.available || item.id === record?.serviceId).map((item) => [item.id, item.name + (item.available ? '' : ' (unavailable)')]);
    if (record && !customers.some(([id]) => id === record.customerId)) customers.unshift([record.customerId, record.customerName + ' (archived)']);
    if (record && !services.some(([id]) => id === record.serviceId)) services.unshift([record.serviceId, record.serviceName + ' (archived)']);
    if (!customers.length || !services.length) return null;
    return select('customerId', 'Customer', customers, record?.customerId, 'Select a customer')
      + select('serviceId', 'Service', services, record?.serviceId, 'Select a service')
      + input('date', 'Date', record?.date ?? date ?? dateKey(), 'type="date" required')
      + input('time', 'Time', record?.time ?? '10:00', 'type="time" required')
      + select('employee', 'Assigned employee', staff, record?.employee ?? staff[0])
      + select('status', 'Status', appointmentStatuses, record?.status ?? 'Confirmed');
  }
  return '';
}

function minutes(value) {
  const [hours, mins] = value.split(':').map(Number);
  return hours * 60 + mins;
}

export function saveRecord(collection, record, form, image) {
  const submitted = new FormData(form);
  const input = Object.fromEntries(submitted);
  for (const key of Object.keys(input)) input[key] = input[key].trim();
  if ('name' in input && !/[\p{L}\p{N}]/u.test(input.name)) return { error: 'Enter a name that contains at least one letter or number.', field: 'name' };
  if (collection === 'customers' && input.email && !isDemoEmail(input.email)) {
    return { error: 'Use a fictional address such as client@example.com.', field: 'email' };
  }
  if (collection === 'customers' && input.phone && !/^(?:1)?\d{3}55501\d{2}$/.test(input.phone.replace(/[^\d]/g, ''))) {
    return { error: 'Use a reserved demo number such as 202-555-0100.', field: 'phone' };
  }
  if (collection === 'customers' && input.email && state.customers.some((item) => item.id !== record?.id && item.email.toLowerCase() === input.email.toLowerCase())) {
    return { error: 'A customer already uses this demo email address.', field: 'email' };
  }
  const update = { id: record?.id ?? crypto.randomUUID(), ...input };
  if (image !== undefined) update.image = image;
  if (collection === 'customers') update.joined = record?.joined ?? dateKey();
  if (collection === 'services') {
    const specialists = [...new Set(submitted.getAll('specialists'))].filter((name) => staff.includes(name));
    if (!specialists.length) return { error: 'Choose at least one available specialist.' };
    Object.assign(update, { available: input.available === 'true', price: Number(input.price), duration: Number(input.duration), specialists });
  }
  if (collection === 'products') Object.assign(update, { stock: Number(input.stock), price: Number(input.price) });
  if (collection === 'appointments') {
    const service = lookup('services', input.serviceId);
    const customer = lookup('customers', input.customerId);
    const historical = input.serviceId === record?.serviceId;
    Object.assign(update, {
      serviceName: service?.name ?? record?.serviceName, customerName: customer?.name ?? record?.customerName,
      price: historical ? record.price : service?.price, duration: historical ? record.duration : service?.duration,
    });
    if (!update.serviceName || !update.customerName) return { error: 'Choose an existing customer and service.' };
    if (isActiveBooking(update)) {
      const start = minutes(update.time);
      if (start + update.duration > 1440) return { error: 'This appointment must finish on the same date.', field: 'time' };
      if (bookingConflict(update)) return { error: 'The customer or employee already has an appointment at this time.', field: 'time' };
    }
  }
  if (record) {
    Object.assign(record, update);
    if (collection === 'customers') {
      for (const item of [...state.appointments, ...state.orders]) {
        if (item.customerId === record.id) item.customerName = record.name;
      }
    }
    if (collection === 'services') {
      for (const item of state.appointments) {
        if (item.serviceId === record.id) item.serviceName = record.name;
      }
    }
  }
  else state[collection].push(update);
  const action = record ? 'Updated ' : 'Added ';
  return { stored: log(action + recordLabel(collection, update) + '.'), message: action + names[collection] + '.', record: update };
}

export function recordDetails(collection, record) {
  if (collection === 'appointments') return pairs([
    ['Customer', escape(customerName(record))], ['Treatment', escape(serviceName(record))],
    ['Visit', dateLabel(record.date) + ' · ' + timeLabel(record.time)], ['Specialist', escape(record.employee)],
    ['Duration', record.duration + ' min'], ['Price', money(record.price)], ['Status', badge(record.status)],
  ]);
  if (collection === 'customers') {
    const visits = visitHistory(record.id);
    const orders = state.orders.filter((item) => item.customerId === record.id);
    return '<div class="mb-4">' + person(record.name, record.email) + '</div>' + pairs([
      ['Phone', escape(record.phone) || '—'], ['Membership', badge(record.membership)], ['Joined', escape(dateLabel(record.joined))], ['Completed visits', visits.length],
    ]) + '<h3 class="my-3 text-lg font-semibold">Visit history</h3>' + (visits.length
      ? table(['Date & time', 'Service', 'Employee'], visits.map((item) => [dateLabel(item.date) + ' · ' + timeLabel(item.time), escape(serviceName(item)), escape(item.employee)]), 'Completed visits')
      : empty('No completed visits yet.')) + '<h3 class="my-3 text-lg font-semibold">Order history</h3>'
      + (orders.length ? table(['Order', 'Date', 'Total', 'Status'], orders.map((item) => [
        escape('#' + item.id.slice(1)), dateLabel(item.date), money(totalOrder(item)), badge(item.status),
      ]), 'Customer orders') : empty('No orders yet.'));
  }
  if (collection === 'products') {
    return '<div class="mb-4 overflow-hidden rounded-xl">' + productImage(record) + '</div>' + pairs([
      ['Category', escape(record.category)], ['Description', escape(record.description) || '—'], ['Price', money(record.price)], ['Stock', record.stock], ['Availability', badge(availability(record.stock))],
    ]);
  }
  return pairs([
    ['Customer', escape(customerName(record))], ['Date', dateLabel(record.date)], ['Payment', badge(record.payment)], ['Total', money(totalOrder(record))],
  ]) + (record.demoCheckout ? '<p class="dash-muted mt-3 text-sm">Demo checkout. No payment was taken.</p>' : '') + '<h3 class="my-3 text-lg font-semibold">Order items</h3>'
    + table(['Product', 'Quantity', 'Price'], record.lines.map((line) => [escape(line.name), line.quantity, money(line.price)]), 'Order items')
    + '<div class="mt-4">' + select('status', 'Order status', orderStatuses, record.status) + '</div>';
}
