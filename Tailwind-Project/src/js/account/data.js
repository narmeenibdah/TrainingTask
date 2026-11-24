import { administratorCredential, makeVerifier, matchesVerifier } from './credentials.js';

const accountKey = 'glowspace.account.v1';
const sessionKey = 'glowspace.session.v2';
const legacySessionKey = 'glowspace.session.v1';
const adminId = 'sample';
const isCustomerId = (id) => /^customer-[0-9a-f-]{36}$/.test(id ?? '');

export const sampleProfile = Object.freeze({
  id: adminId, name: 'Amara Ellis', studio: 'Studio Bloom', email: '', role: 'Studio owner', access: 'admin',
});
const defaultNotifications = Object.freeze({ appointments: true, inventory: true, orders: false });
const retiredAddresses = new Set(['admin@glowspace.example', 'amara@example.com', 'customer@glowspace.example']);

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

function write(key, value) {
  try {
    if (value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch { return false; }
}

function accounts() {
  const value = read(accountKey);
  return value && typeof value === 'object' ? value : {};
}

export function isDemoEmail(email) {
  return /^[^@\s]+@(?:example\.(?:com|org|net)|[a-z0-9.-]+\.(?:example|test|invalid))$/i.test(email);
}

function contactFields(profile) {
  const { name, email, phone, studio, favorite, reminders, notifications, image } = profile;
  return { name, email, phone, studio, favorite, reminders, notifications, image };
}

export function readSession() {
  const session = read(sessionKey);
  if (!session || typeof session.id !== 'string') return null;
  const stored = accounts();
  if (session.id === adminId) {
    return { ...sampleProfile, ...Object.fromEntries(Object.entries(contactFields(stored.sample ?? {})).filter(([, value]) => value !== undefined)) };
  }
  if (!isCustomerId(session.id)) return null;
  const customer = stored.customers?.[session.id];
  if (!customer?.verifier || !Object.hasOwn(stored.customers, session.id)) return null;
  return { ...contactFields(customer), id: session.id, role: 'Customer', access: 'customer' };
}

function createSession(id) {
  write(legacySessionKey, undefined);
  return write(sessionKey, { id });
}

export function endSession() {
  write(legacySessionKey, undefined);
  return write(sessionKey, undefined);
}

export function findDemoLogin(email) {
  const address = email.trim().toLowerCase();
  if (address === administratorCredential.email || retiredAddresses.has(address)) return adminId;
  const stored = accounts();
  if (stored.local?.email?.toLowerCase() === address) return 'local';
  if (stored['customer-demo']?.email?.toLowerCase() === address) return 'customer-demo';
  return Object.entries(stored.customers ?? {}).find(([, profile]) => profile.email?.toLowerCase() === address)?.[0] ?? null;
}

export async function authenticate(email, password) {
  const address = email.trim().toLowerCase();
  if (address === administratorCredential.email) {
    return await matchesVerifier(password, administratorCredential) && createSession(adminId);
  }

  const id = findDemoLogin(address);
  const record = isCustomerId(id) && accounts().customers?.[id];
  if (!record || !await matchesVerifier(password, record.verifier)) return false;
  // A profile could have been edited in another tab while the verifier was computed.
  const current = accounts().customers?.[id];
  return current?.email === record.email && current.verifier?.digest === record.verifier.digest && createSession(id);
}

export async function registerProfile({ name, email }, password) {
  if (!isDemoEmail(email) || password.length < 8 || findDemoLogin(email)) return false;
  const verifier = await makeVerifier(password);
  if (findDemoLogin(email)) return false;
  const stored = accounts();
  const id = 'customer-' + crypto.randomUUID();
  const next = { ...stored, customers: { ...stored.customers, [id]: { name, email, verifier } } };
  if (!write(accountKey, next)) return false;
  if (createSession(id)) return true;
  write(accountKey, stored);
  return false;
}

export function saveProfile(profile, changes) {
  const current = readSession();
  if (current?.id !== profile.id) return false;
  const allowed = current.access === 'admin' ? ['name', 'studio', 'email', 'notifications', 'image'] : ['name', 'email', 'phone', 'favorite', 'reminders'];
  const editable = Object.fromEntries(allowed.filter((key) => Object.hasOwn(changes, key)).map((key) => [key, changes[key]]));
  const stored = accounts();
  if (current.access === 'admin') {
    return write(accountKey, { ...stored, sample: { ...stored.sample, ...editable } });
  }
  return write(accountKey, { ...stored, customers: { ...stored.customers, [profile.id]: { ...stored.customers[profile.id], ...editable } } });
}

export function readNotifications() {
  return { ...defaultNotifications, ...readSession()?.notifications };
}

export function saveNotifications(notifications) {
  const profile = readSession();
  return profile?.access === 'admin' ? saveProfile(profile, { notifications }) : false;
}

export function isAccountStorageEvent(key) {
  return key === accountKey || key === sessionKey || key === null;
}
