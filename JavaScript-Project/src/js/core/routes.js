const adminPages = [
  'dashboard',
  'analytics',
  'reports',
  'products',
  'categories',
  'suppliers',
  'customers',
  'inventory',
  'sales',
  'orders',
  'invoices',
  'tasks',
  'countries',
  'settings',
  'profile',
  'practice'
];

const customerPages = [
  'shop',
  'shop-product',
  'shop-cart',
  'shop-orders',
  'shop-order',
  'shop-profile'
];

export function pageRole(page) {
  if (adminPages.includes(page)) return 'admin';
  if (customerPages.includes(page)) return 'customer';
  return null;
}

export function homePage(role) {
  return role === 'admin' ? 'dashboard' : 'shop';
}

export function loginDestination(role, params) {
  const next = params.get('next');
  const page = pageRole(next) === role ? next : homePage(role);
  const id = params.get('id');
  const query = page === next && id ? '?id=' + encodeURIComponent(id) : '';
  return './' + page + '.html' + query;
}
