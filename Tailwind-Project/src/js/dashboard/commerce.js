import { specialistsFor } from './catalog-data.js';
import { businessPreferences } from './business.js';
import { state, dateKey, fromDate, staff, lookup, bookingConflict, isActiveBooking, log, save, sync, orderStatuses } from './data.js';

const customerId = (account) => 'portal-' + account.id;
const validDate = (date) => /^\d{4}-\d{2}-\d{2}$/.test(date) && dateKey(fromDate(date)) === date;
export const isFutureBooking = (date, time) => new Date(date + 'T' + time).getTime() > Date.now();

function attachCustomer(account) {
  const id = customerId(account);
  const record = lookup('customers', id);
  const details = { name: account.name, email: account.email, phone: account.phone ?? '' };
  if (record) Object.assign(record, details);
  else state.customers.push({ id, ...details, joined: dateKey(), membership: 'New' });
  return id;
}

export function updateCustomerAccount(account) {
  if (!lookup('customers', customerId(account))) return true;
  attachCustomer(account);
  return save();
}

export function customerRecords(collection, account) {
  return state[collection].filter((record) => record.customerId === customerId(account));
}

export function availableSlots(account, service, employee, date) {
  if (!service?.available || !staff.includes(employee) || !specialistsFor(service).includes(employee) || !validDate(date) || date < dateKey()) return [];
  const slots = [];
  const { opens, closes } = businessPreferences(state);
  const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  for (let minute = minutes(opens); minute + service.duration <= minutes(closes); minute += 30) {
    const time = String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
    if (isFutureBooking(date, time) && !bookingConflict({ date, time, employee, duration: service.duration, customerId: customerId(account) })) slots.push(time);
  }
  return slots;
}

export function placeBooking(account, { serviceId, employee, date, time }) {
  const service = lookup('services', serviceId);
  if (!availableSlots(account, service, employee, date).includes(time)) return { error: 'That time is no longer available. Choose another time.' };
  const booking = {
    id: crypto.randomUUID(), customerId: attachCustomer(account), customerName: account.name,
    serviceId, serviceName: service.name, price: service.price, duration: service.duration,
    employee, date, time, status: 'Pending',
  };
  state.appointments.push(booking);
  if (log('Booking requested by ' + account.name + '.')) return { booking };
  sync();
  return { error: 'The booking could not be saved in this browser.' };
}

export function canCancelBooking(booking) {
  return isActiveBooking(booking) && isFutureBooking(booking.date, booking.time);
}

export function cancelCustomerBooking(account, id) {
  const booking = customerRecords('appointments', account).find((record) => record.id === id);
  if (!booking || !canCancelBooking(booking)) return { error: 'This appointment is no longer eligible for cancellation.' };
  booking.status = 'Cancelled';
  if (log('Booking cancelled by ' + account.name + '.')) return { message: 'Appointment cancelled.' };
  sync();
  return { error: 'The cancellation could not be saved.' };
}

export function cartContents(account) {
  return state.carts?.[customerId(account)] ?? {};
}

export function cartItems(account) {
  return Object.entries(cartContents(account)).map(([id, quantity]) => ({ id, quantity, product: lookup('products', id) }));
}

export function setCartQuantity(account, id, quantity) {
  const product = lookup('products', id);
  if (quantity !== 0 && (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > product.stock)) {
    return { error: 'Choose a quantity within the current available stock.' };
  }
  state.carts ??= {};
  const cart = { ...cartContents(account) };
  if (quantity === 0) delete cart[id];
  else cart[id] = quantity;
  state.carts[customerId(account)] = cart;
  if (save()) return { message: quantity === 0 ? 'Item removed.' : 'Bag updated.' };
  sync();
  return { error: 'The bag could not be saved.' };
}

export function createOrder(account, quote) {
  const items = cartItems(account);
  if (!items.length || items.some(({ quantity, product }) => !product || !Number.isInteger(quantity) || quantity < 1 || quantity > product.stock)) {
    return { error: 'One or more items are no longer available in that quantity. Review your bag before checkout.' };
  }
  if (items.length !== quote.length || items.some(({ id, quantity, product }) =>
    !quote.some((line) => line.id === id && line.quantity === quantity && line.price === product.price))) {
    return { error: 'Your bag or pricing changed. Review the updated total before checkout.' };
  }
  const lines = items.map(({ quantity, product }) => ({
    quantity, productId: product.id, name: product.name, category: product.category, price: product.price,
  }));
  let id;
  do { id = 'o' + crypto.randomUUID().slice(0, 8).toUpperCase(); } while (lookup('orders', id));
  const order = {
    id, customerId: attachCustomer(account), customerName: account.name, date: dateKey(),
    status: 'Pending', payment: 'Paid', demoCheckout: true, lines,
  };
  for (const { quantity, product } of items) product.stock -= quantity;
  state.orders.unshift(order);
  delete state.carts[customerId(account)];
  if (log('Demo order #' + id.slice(1) + ' placed by ' + account.name + '.')) return { order };
  sync();
  return { error: 'The order could not be saved. Try again.' };
}

export function changeOrderStatus(order, next) {
  if (!orderStatuses.includes(next) || next === order.status) return;
  if (order.demoCheckout && next === 'Cancelled') {
    for (const line of order.lines) {
      const product = lookup('products', line.productId);
      if (product) product.stock += line.quantity;
    }
  }
  if (order.demoCheckout && order.status === 'Cancelled') {
    if (order.lines.some((line) => (lookup('products', line.productId)?.stock ?? 0) < line.quantity)) {
      return { error: 'There is insufficient inventory to reopen this order.' };
    }
    for (const line of order.lines) lookup('products', line.productId).stock -= line.quantity;
  }
  order.status = next;
  const stored = log('Order #' + order.id.slice(1) + ' moved to ' + next.toLowerCase() + '.');
  if (!stored && order.demoCheckout) {
    sync();
    return { error: 'The order status could not be saved.' };
  }
  return { stored, message: 'Order status updated.' };
}
