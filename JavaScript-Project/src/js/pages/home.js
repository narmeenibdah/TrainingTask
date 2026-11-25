import { icon } from '../components/ui.js';
import { homePage } from '../core/routes.js';
import { seed } from '../data/seed.js';
import { integer, stock } from '../utils/format.js';

export function renderHomepage(root, session) {
  const destination = session
    ? './pages/' + homePage(session.role) + '.html'
    : './pages/login.html';
  for (const link of root.querySelectorAll(
    '[data-demo-link], [data-workspace-link], [data-footer-access]'
  )) {
    link.href = destination;
    if (session)
      link.textContent =
        session.role === 'admin' ? 'Open workspace' : 'Open shop';
  }
  if (session) {
    const customerLink = root.querySelector('[data-customer-link]');
    customerLink.href =
      session.role === 'admin'
        ? './pages/customers.html'
        : './pages/shop-orders.html';
    customerLink.textContent =
      session.role === 'admin' ? 'Manage customers' : 'View my orders';
  }

  for (const symbol of root.querySelectorAll('[data-home-icon]')) {
    symbol.innerHTML = icon(symbol.dataset.homeIcon, 18);
  }

  // The public snapshot uses the fictional sample catalog, even when signed in.
  const { products } = seed();
  root.querySelector('[data-sample-products]').textContent = integer(
    products.length
  );
  root.querySelector('[data-sample-units]').textContent = integer(
    products.reduce((sum, item) => sum + item.quantity, 0)
  );
  root.querySelector('[data-sample-low]').textContent = integer(
    products.filter((item) => stock(item) === 'Low stock').length
  );
  root.querySelector('[data-sample-out]').textContent = integer(
    products.filter((item) => stock(item) === 'Out of stock').length
  );

  const available = products.filter((item) => item.quantity > 0).length;
  root.querySelector('[data-sample-available]').textContent = integer(available);
  const meter = root.querySelector('[data-stock-meter]');
  meter.max = products.length;
  meter.value = available;
  const alerts = root.querySelector('[data-demo-alerts]');
  for (const product of products.filter((item) => stock(item) !== 'In stock')) {
    const row = document.createElement('li');
    const quantity = document.createElement('strong');
    quantity.textContent = product.quantity ? integer(product.quantity) + ' left' : 'Sold out';
    row.append(product.name, quantity);
    alerts.append(row);
  }

  if (session) root.querySelectorAll('[data-register-link]').forEach((link) => {
    link.hidden = true;
  });

  const header = root.querySelector('[data-public-header]');
  const updateOffset = () => {
    document.documentElement.style.setProperty(
      '--site-header-height',
      header.offsetHeight + 'px'
    );
  };
  updateOffset();
  new ResizeObserver(updateOffset).observe(header);
  bindPublicMenu(header);
  bindWorkflow(root.querySelector('[data-workflow]'));
  revealSections(root);
}

function bindWorkflow(workflow) {
  const tablist = workflow.querySelector('[role=tablist]');
  const tabs = [...tablist.querySelectorAll('[role=tab]')];
  const panels = [...workflow.querySelectorAll('[role=tabpanel]')];
  const desktop = matchMedia('(min-width: 48rem)');
  const setOrientation = () => {
    tablist.setAttribute(
      'aria-orientation',
      desktop.matches ? 'vertical' : 'horizontal'
    );
  };
  setOrientation();
  desktop.addEventListener('change', setOrientation);

  function select(index, moveFocus = false) {
    tabs.forEach((tab, position) => {
      const active = position === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[position].hidden = !active;
    });
    if (moveFocus) tabs[index].focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', (event) => {
      const previous = desktop.matches ? 'ArrowUp' : 'ArrowLeft';
      const next = desktop.matches ? 'ArrowDown' : 'ArrowRight';
      let target = index;
      if (event.key === previous)
        target = (index + tabs.length - 1) % tabs.length;
      else if (event.key === next) target = (index + 1) % tabs.length;
      else if (event.key === 'Home') target = 0;
      else if (event.key === 'End') target = tabs.length - 1;
      else return;
      event.preventDefault();
      select(target, true);
    });
  });
}

function revealSections(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('sf-reveal');
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.12 }
  );
  root
    .querySelectorAll('[data-reveal]')
    .forEach((section) => observer.observe(section));
}

function bindPublicMenu(header) {
  const toggle = header.querySelector('[data-menu]');
  const nav = header.querySelector('#public-nav');
  const desktop = matchMedia('(min-width: 52rem)');
  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.hidden = !open && !desktop.matches;
    toggle.firstElementChild.innerHTML = icon(open ? 'close' : 'menu', 18);
  };

  setOpen(false);
  desktop.addEventListener('change', () => setOpen(false));
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'false';
    setOpen(open);
    if (open) nav.querySelector('a').focus();
  });
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a') && !desktop.matches) {
      setOpen(false);
      toggle.focus({ preventScroll: true });
    }
  });
  header.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
}
