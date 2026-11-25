import { read, update } from '../storage/store.js';
import { uid } from '../utils/format.js';

const key = 'stockflow.session';
const adminEmail = 'demo@stockflow.example';
const adminPassword = 'Stockflow123!';

export const normalizeEmail = (email) => email.trim().toLowerCase();
export const customerCartKey = (id) => 'stockflow.customerCart.' + id;
export const customerAccount = (data, id) =>
  (data.accounts ?? []).find((account) => account.id === id);

export function currentSession() {
  const value = sessionStorage.getItem(key);
  // Older versions used "demo" for the signed-in administrator.
  if (value === 'demo' || value === 'admin') return { role: 'admin' };
  if (value?.startsWith('customer:')) {
    const id = value.slice('customer:'.length);
    if (customerAccount(read(), id)) return { role: 'customer', id };
    logout();
  }
  return null;
}

async function passwordDigest(password, salt) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: new TextEncoder().encode(salt),
      iterations: 210000
    },
    key,
    256
  );
  return Array.from(new Uint8Array(bits), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');
}

export async function registerCustomer({
  name,
  email,
  password,
  confirmation
}) {
  name = name.trim();
  email = normalizeEmail(email);
  if (!name || name.length > 80)
    throw new Error('Enter a full name up to 80 characters.');
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid email address.');
  }
  if (password.length < 8 || password.length > 128 || !password.trim()) {
    throw new Error('Choose a password between 8 and 128 characters.');
  }
  if (password !== confirmation) throw new Error('The passwords do not match.');

  const salt = uid();
  const digest = await passwordDigest(password, salt);
  const id = uid();
  await update((data) => {
    data.accounts ??= [];
    if (
      email === adminEmail ||
      data.accounts.some((account) => account.email === email) ||
      data.customers.some(
        (customer) => normalizeEmail(customer.email) === email
      )
    ) {
      throw new Error('That email is already in use.');
    }
    // A fresh customer record prevents a registration from claiming old orders.
    data.customers.push({ id, name, email, phone: '', company: '' });
    data.accounts.push({ id, email, salt, digest });
  });
  sessionStorage.setItem(key, 'customer:' + id);
}

export async function login(email, password) {
  email = normalizeEmail(email);
  if (email === adminEmail && password === adminPassword) {
    sessionStorage.setItem(key, 'admin');
    return { role: 'admin' };
  }
  const account = (read().accounts ?? []).find((item) => item.email === email);
  if (
    account &&
    (await passwordDigest(password, account.salt)) === account.digest &&
    customerAccount(read(), account.id)
  ) {
    sessionStorage.setItem(key, 'customer:' + account.id);
    return { role: 'customer', id: account.id };
  }
  throw new Error('The email or password is incorrect.');
}

export function logout() {
  const value = sessionStorage.getItem(key);
  if (value?.startsWith('customer:')) {
    sessionStorage.removeItem(customerCartKey(value.slice('customer:'.length)));
  }
  sessionStorage.removeItem(key);
  sessionStorage.removeItem('stockflow.cart');
}
