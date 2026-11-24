import { readSession } from './data.js';

export function requireRole(role, page) {
  const session = readSession();
  if (session?.access === role) return session;
  const prefix = role === 'customer' ? '../' : './';
  const target = session?.access === 'admin' ? '../overview.html'
    : session?.access === 'customer' ? './customer/index.html'
    : prefix + 'login.html?next=' + encodeURIComponent(page);
  location.replace(target);
  return null;
}

export function sessionDestination(session, requested) {
  const admin = ['overview', 'appointments', 'customers', 'services', 'products', 'orders', 'analytics', 'reports', 'settings', 'profile'];
  const customer = ['index', 'services', 'booking', 'shop', 'cart', 'appointments', 'orders', 'profile'];
  if (session.access === 'admin') return './' + (admin.includes(requested) ? requested : 'overview') + '.html';
  const page = requested?.startsWith('customer:') ? requested.slice(9) : '';
  return './customer/' + (customer.includes(page) ? page : 'index') + '.html';
}
