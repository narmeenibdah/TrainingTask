import { seed } from '../data/seed.js';
const key = 'stockflow.records.v1';
const groups = [
  'products',
  'categories',
  'suppliers',
  'customers',
  'orders',
  'movements',
  'tasks',
  'activity'
];
const string = (value) => typeof value === 'string';
const number = (value) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;
const whole = (value) => Number.isSafeInteger(value) && value >= 0;
const timestamp = (value) =>
  string(value) && Number.isFinite(Date.parse(value));
const fields = (record, names) => names.every((name) => string(record[name]));
const validImage = (value) =>
  string(value) &&
  (!value ||
    /^demo:prd(?:[0-9]|[12][0-9])$/.test(value) ||
    /^img:[\w-]+$/.test(value));

// Verify both the saved record shapes and the links between records.
export function validate(data) {
  if (
    !data ||
    data.version !== 1 ||
    !groups.every(
      (group) =>
        Array.isArray(data[group]) &&
        data[group].every(
          (record) => record && string(record.id) && record.id
        ) &&
        new Set(data[group].map((record) => record.id)).size ===
          data[group].length
    )
  )
    throw new Error('Unrecognized or damaged StockFlow backup.');
  const has = (group, id) => data[group].some((item) => item.id === id);
  // Older backups omit accounts. Registered accounts must reference their customer.
  const accounts = data.accounts === undefined ? [] : data.accounts;
  const validAccounts =
    Array.isArray(accounts) &&
    accounts.every(
      (account) =>
        account &&
        has('customers', account.id) &&
        typeof account.email === 'string' &&
        account.email &&
        account.email === account.email.trim().toLowerCase() &&
        /^[\da-f-]{36}$/.test(account.salt) &&
        /^[\da-f]{64}$/.test(account.digest)
    ) &&
    new Set(accounts.map((account) => account.id)).size === accounts.length &&
    new Set(accounts.map((account) => account.email)).size === accounts.length;
  const valid =
    validAccounts &&
    data.products.every(
      (p) =>
        fields(p, ['name', 'sku', 'description', 'status']) &&
        p.name.trim() &&
        p.sku.trim() &&
        ['Active', 'Archived'].includes(p.status) &&
        validImage(p.image) &&
        has('categories', p.categoryId) &&
        has('suppliers', p.supplierId) &&
        number(p.price) &&
        number(p.cost) &&
        whole(p.quantity) &&
        whole(p.reorder) &&
        timestamp(p.createdAt)
    ) &&
    new Set(data.products.map((p) => p.sku.trim().toUpperCase())).size ===
      data.products.length &&
    data.categories.every((row) => fields(row, ['name', 'description'])) &&
    data.suppliers.every((row) =>
      fields(row, ['name', 'email', 'phone', 'country'])
    ) &&
    data.customers.every((row) =>
      fields(row, ['name', 'email', 'phone', 'company'])
    ) &&
    new Set(data.orders.map((o) => o.number)).size === data.orders.length &&
    data.orders.every(
      (o) =>
        /^SF-\d{4,12}$/.test(o.number) &&
        fields(o, ['number', 'payment']) &&
        ['Processing', 'Completed', 'Cancelled'].includes(o.status) &&
        timestamp(o.createdAt) &&
        number(o.total) &&
        number(o.subtotal) &&
        number(o.tax) &&
        number(o.discount) &&
        (o.customerId === '' || has('customers', o.customerId)) &&
        o.customer &&
        fields(o.customer, ['name', 'email', 'phone']) &&
        Array.isArray(o.lines) &&
        o.lines.length &&
        o.lines.every(
          (line) =>
            line &&
            fields(line, ['name', 'sku', 'productId']) &&
            number(line.price) &&
            number(line.cost) &&
            whole(line.quantity) &&
            line.quantity > 0 &&
            (o.status !== 'Processing' || has('products', line.productId))
        )
    ) &&
    data.movements.every(
      (row) =>
        fields(row, ['productId', 'productName', 'note', 'type']) &&
        Number.isSafeInteger(row.delta) &&
        whole(row.balance) &&
        timestamp(row.createdAt)
    ) &&
    data.activity.every(
      (row) => fields(row, ['message']) && timestamp(row.createdAt)
    ) &&
    data.tasks.every(
      (row) =>
        string(row.name) &&
        ['Low', 'Medium', 'High'].includes(row.priority) &&
        typeof row.completed === 'boolean'
    ) &&
    data.preferences &&
    ['light', 'dark'].includes(data.preferences.theme) &&
    number(data.preferences.taxRate) &&
    data.preferences.taxRate <= 100 &&
    data.profile &&
    fields(data.profile, ['name', 'email', 'role']);
  if (!valid)
    throw new Error(
      'The backup contains invalid records or broken relationships.'
    );
  return data;
}

function load() {
  const raw = localStorage.getItem(key);
  if (!raw) return seed();
  try {
    return validate(JSON.parse(raw));
  } catch {
    localStorage.setItem(key + '.recovery', raw);
    localStorage.removeItem(key);
    window.dispatchEvent(new Event('stockflow:recovery'));
    return seed();
  }
}
export function read() {
  const data = load();
  if (localStorage.getItem(key) === null)
    localStorage.setItem(key, JSON.stringify(data));
  return data;
}
const commit = (data) =>
  localStorage.setItem(key, JSON.stringify(validate(data)));
const exclusive = (task) =>
  navigator.locks
    ? navigator.locks.request(key, task)
    : Promise.resolve().then(task);
export const replace = (data) => exclusive(() => commit(data));
export const reset = () => replace(seed());
// Keep the read, change, and save together under the same browser lock.
export function update(change) {
  return exclusive(() => {
    const data = read();
    const result = change(data);
    commit(data);
    return result;
  });
}
