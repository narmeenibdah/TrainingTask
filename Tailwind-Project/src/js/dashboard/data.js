import { expandCatalog, specialists } from './catalog-data.js';

const storageKey = 'glowspace.demo.v1';

export const categories = {
  services: ['Facial treatments', 'Hair care', 'Nail care', 'Massage and spa', 'Makeup', 'Eyebrow and lash'],
  products: ['Skincare', 'Haircare', 'Makeup', 'Beauty accessories', 'Cleansers', 'Serums', 'Moisturizers', 'Sunscreen', 'Face masks', 'Hair care', 'Body care'],
};
export const memberships = ['New', 'Member', 'VIP'];
export const staff = specialists.map((person) => person.name);
export const appointmentStatuses = ['Confirmed', 'Pending', 'Completed', 'Rejected', 'Cancelled'];
export const orderStatuses = ['Pending', 'Processing', 'Completed', 'Cancelled'];
export const isActiveBooking = (record) => ['Confirmed', 'Pending'].includes(record.status);

export function bookingConflict({ date, time, duration, employee, customerId, id }) {
  const minutes = (value) => {
    const [hours, mins] = value.split(':').map(Number);
    return hours * 60 + mins;
  };
  const start = minutes(time);
  return state.appointments.some((item) => item.id !== id && item.date === date
    && (item.employee === employee || item.customerId === customerId)
    && !['Cancelled', 'Rejected'].includes(item.status)
    && minutes(item.time) < start + duration && start < minutes(item.time) + item.duration);
}

export function dateKey(value = new Date()) {
  return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, '0'), String(value.getDate()).padStart(2, '0')].join('-');
}

export function fromDate(key) {
  return new Date(key + 'T12:00:00');
}

export function shiftDate(key, days) {
  const value = fromDate(key);
  value.setDate(value.getDate() + days);
  return dateKey(value);
}

function seed() {
  const today = dateKey();
  const employees = staff.slice(0, 4);
  const customerNames = ['Sofia Monroe', 'Isabel Reed', 'Mila Hart', 'Ava Brooks', 'Noor Lane', 'Jade Silva', 'Lena Park', 'Ella James', 'Nora Vale', 'Camila Rose', 'Zoe Wells', 'Ada Blake', 'Ruby Hayes', 'Ivy Stone'];
  const customers = customerNames.map((name, index) => ({
    id: 'c' + (index + 1), name, email: 'client' + (index + 1) + '@example.com', phone: '202-555-' + (101 + index).toString().padStart(4, '0'),
    membership: memberships[index % memberships.length], joined: shiftDate(today, -4 - index * 5),
  }));
  const services = [
    ['Signature glow facial', 0, 60, 95], ['Hydration facial', 0, 45, 75], ['Gloss and blowout', 1, 50, 65],
    ['Silk repair treatment', 1, 45, 55], ['Gel manicure', 2, 45, 48], ['Restorative massage', 3, 60, 105],
    ['Soft glam makeup', 4, 55, 90], ['Brow sculpt and tint', 5, 30, 40], ['Lash lift', 5, 50, 72],
  ].map(([name, category, duration, price], i) => ({
    id: 's' + (i + 1), name, category: categories.services[category], duration, price, available: i !== 8,
  }));
  const products = [
    ['Dew Drop Serum', 0, 38, 24], ['Cloud Cream Moisturizer', 0, 34, 5],
    ['Botanical Cleansing Wash', 0, 28, 16], ['Daily Veil Face Cream', 0, 36, 12],
    ['Silk Rinse Shampoo', 1, 26, 19], ['Aloe Softening Conditioner', 1, 29, 4],
    ['Gloss Finish Hair Oil', 1, 32, 11], ['Velvet Rose Lipstick', 2, 23, 21],
    ['Soft Focus Eye Palette', 2, 42, 8], ['Studio Powder Brush', 3, 19, 30],
    ['Rose Quartz Facial Roller', 3, 25, 0], ['Sculpting Gua Sha', 3, 22, 13],
  ].map(([name, category, price, stock], i) => ({
    id: 'p' + (i + 1), name, category: categories.products[category], price, stock,
  }));
  const appointments = Array.from({ length: 67 }, (_, i) => {
    const customer = customers[i % customers.length];
    const service = services[i % (services.length - 1)];
    const offset = i < 5 ? 0 : i < 13 ? Math.ceil((i - 4) / 2) : -Math.ceil((i - 12) * 1.14);
    return {
      id: 'a' + (i + 1), customerId: customer.id, serviceId: service.id, customerName: customer.name,
      serviceName: service.name, price: service.price, duration: service.duration, date: shiftDate(today, offset),
      time: ['09:00', '10:30', '12:00', '13:30', '15:00'][i % 5], employee: employees[i % employees.length],
      status: offset < 0 ? (i % 10 === 0 ? 'Cancelled' : 'Completed') : (i % 4 === 0 ? 'Pending' : 'Confirmed'),
    };
  });
  const orders = Array.from({ length: 26 }, (_, i) => {
    const customer = customers[(i + 2) % customers.length];
    const product = products[i % products.length];
    const lines = [{ productId: product.id, name: product.name, category: product.category, price: product.price, quantity: 1 + i % 3 }];
    if (i % 4 === 0) {
      const extra = products[(i + 3) % products.length];
      lines.push({ productId: extra.id, name: extra.name, category: extra.category, price: extra.price, quantity: 1 });
    }
    const status = i > 4 && i % 6 !== 0 ? 'Completed' : orderStatuses[i % orderStatuses.length];
    return { id: 'o' + (1101 + i), customerId: customer.id, customerName: customer.name, date: shiftDate(today, -i * 2), status,
      payment: status === 'Cancelled' ? 'Unpaid' : i % 7 === 0 ? 'Unpaid' : 'Paid', lines };
  });
  return {
    customers, services, products, appointments, orders, carts: {}, activity: [
      { id: 'log1', text: 'A new appointment was added to the studio calendar.', date: new Date().toISOString() },
      { id: 'log2', text: 'Retail inventory was reviewed.', date: new Date().toISOString() },
    ],
  };
}

function read() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (stored && ['customers', 'services', 'products', 'appointments', 'orders', 'activity'].every((key) => Array.isArray(stored[key]))) return { carts: {}, business: undefined, catalogPhotoRevision: 0, ...stored };
  } catch {
    // The demo can still run for the current tab if storage is unavailable.
  }
  return null;
}

const savedState = read();
export const state = savedState ?? seed();

export function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function reset() {
  delete state.business;
  delete state.catalogRevision;
  delete state.catalogPhotoRevision;
  Object.assign(state, seed());
  expandCatalog(state);
  return save();
}

export function sync() {
  const saved = read();
  if (!saved) return false;
  expandCatalog(saved);
  Object.assign(state, saved);
  return true;
}

export function withSharedWrite(update) {
  const run = () => {
    sync();
    return update();
  };
  // Serialize writes between tabs where the browser supports Web Locks.
  return navigator.locks ? navigator.locks.request(storageKey, run) : Promise.resolve().then(run);
}

export function log(text) {
  state.activity.unshift({ id: crypto.randomUUID(), text, date: new Date().toISOString() });
  state.activity.splice(40);
  return save();
}

export const lookup = (collection, id) => state[collection].find((item) => item.id === id);
export const customerName = (item) => lookup('customers', item.customerId)?.name ?? item.customerName;
export const serviceName = (item) => lookup('services', item.serviceId)?.name ?? item.serviceName;
export const totalOrder = (order) => order.lines.reduce((sum, line) => sum + line.quantity * line.price, 0);

export function visitHistory(id) {
  return state.appointments.filter((item) => item.customerId === id && item.status === 'Completed')
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
}

const expanded = expandCatalog(state);
if (!savedState || expanded) save();

export function readTheme() {
  try {
    return localStorage.getItem('glowspace.theme') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme) {
  try {
    localStorage.setItem('glowspace.theme', theme);
    return true;
  } catch {
    return false;
  }
}
