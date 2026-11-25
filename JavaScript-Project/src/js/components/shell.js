import layout from './workspace.html?raw';
import { icon } from './ui.js';

const groups = [
  [
    'INVENTORY & DIRECTORY',
    [
      ['dashboard', 'Overview', 'dashboard'],
      ['products', 'Products', 'box'],
      ['inventory', 'Inventory', 'layers'],
      ['categories', 'Categories', 'layers'],
      ['suppliers', 'Suppliers', 'truck'],
      ['customers', 'Customers', 'users']
    ]
  ],
  [
    'SALES & REPORTING',
    [
      ['sales', 'Sales & POS', 'cart'],
      ['orders', 'Orders', 'document'],
      ['invoices', 'Invoices', 'document'],
      ['analytics', 'Analytics', 'chart'],
      ['reports', 'Reports', 'chart']
    ]
  ],
  [
    'WORKSPACE TOOLS',
    [
      ['countries', 'Country Explorer', 'globe'],
      ['tasks', 'Task Manager', 'check'],
      ['practice', 'Practice Center', 'code'],
      ['settings', 'Settings', 'settings']
    ]
  ]
];

export function mountWorkspace(app, page, profile) {
  app.innerHTML = layout;
  app.querySelector('[data-workspace-icon]').innerHTML = icon('layers', 17);
  const nav = app.querySelector('nav');
  let current = 'User Profile';

  // Build the shared navigation and mark the active page for assistive technology.
  for (const [label, items] of groups) {
    const group = document.createElement('div');
    group.className = 'nav-group';
    const heading = document.createElement('p');
    heading.textContent = label;
    group.append(heading);

    for (const [id, title, symbol] of items) {
      const link = document.createElement('a');
      link.href = './' + id + '.html';
      link.innerHTML = icon(symbol, 17);
      link.append(title);
      if (id === page) {
        link.setAttribute('aria-current', 'page');
        current = title;
      }
      group.append(link);
    }

    nav.append(group);
  }

  const initials = profile.name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('');
  app.querySelector('.crumb strong').textContent = current;
  app.querySelector('.sidebar-profile strong').textContent = profile.name;
  app.querySelector('.sidebar-profile small').textContent = profile.role;
  for (const avatar of app.querySelectorAll('.avatar')) {
    avatar.textContent = initials;
  }

  return app.querySelector('#content');
}

// Keep keyboard focus with the open mobile menu and support the search shortcut.
export function bindWorkspaceNavigation(root) {
  const sidebar = document.querySelector('#sidebar');
  const toggle = document.querySelector('#menu-toggle');
  const toolbar = document.querySelector('.top-actions');
  const toggleMenu = (open) => {
    sidebar.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    root.inert = open;
    toolbar.inert = open;
    if (open)
      (
        sidebar.querySelector('[aria-current]') ?? sidebar.querySelector('a')
      )?.focus();
    else toggle.focus();
  };
  toggle.addEventListener('click', () =>
    toggleMenu(!sidebar.classList.contains('open'))
  );
  document.addEventListener('click', (event) => {
    if (
      sidebar.classList.contains('open') &&
      !sidebar.contains(event.target) &&
      !toggle.contains(event.target)
    )
      toggleMenu(false);
  });
  const desktop = matchMedia('(min-width: 931px)');
  desktop.addEventListener('change', (event) => {
    if (event.matches && sidebar.classList.contains('open')) {
      toggleMenu(false);
      (sidebar.querySelector('[aria-current]') ?? root).focus();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sidebar.classList.contains('open'))
      toggleMenu(false);
    if (
      event.key === '/' &&
      !event.target.closest('input,textarea,select,[contenteditable]') &&
      !document.querySelector('dialog').open
    ) {
      const input = document.querySelector('.global-search input');
      if (input?.offsetParent) {
        event.preventDefault();
        input.focus();
      }
    }
  });
}

