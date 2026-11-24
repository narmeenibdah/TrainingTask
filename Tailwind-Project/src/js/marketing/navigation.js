const header = document.querySelector('#site-header');
const menu = document.querySelector('#site-menu');
const menuToggle = document.querySelector('#menu-toggle');
const navLinks = [...menu.querySelectorAll('nav a[href^="#"]')];

function syncHeaderOffset() {
  document.documentElement.style.setProperty('--site-header-height', header.offsetHeight + 'px');
}

syncHeaderOffset();
if ('ResizeObserver' in window) new ResizeObserver(syncHeaderOffset).observe(header);
else window.addEventListener('resize', syncHeaderOffset);

function setMenu(open) {
  menu.dataset.open = String(open);
  menuToggle.setAttribute('aria-expanded', String(open));
}

menuToggle.addEventListener('click', () => setMenu(menu.dataset.open !== 'true'));
header.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.dataset.open === 'true') {
    setMenu(false);
    menuToggle.focus();
  }
});
document.addEventListener('click', (event) => {
  if (!header.contains(event.target)) setMenu(false);
});
matchMedia('(min-width: 64rem)').addEventListener('change', () => setMenu(false));

for (const link of menu.querySelectorAll('a')) {
  link.addEventListener('click', () => {
    if (menu.dataset.open !== 'true') return;
    setMenu(false);
    if (!link.hash) return;
    const target = document.querySelector(link.hash);
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });
}

const sections = navLinks.map((link) => document.querySelector(link.hash));

function updateCurrentSection() {
  const readingLine = Math.max(100, window.innerHeight * 0.35);
  const current = sections.findLast((section) => section.getBoundingClientRect().top <= readingLine);
  for (const link of navLinks) {
    if (link.hash === `#${(current ?? sections[0]).id}`) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

let navigationFrame;
function scheduleNavigationUpdate() {
  if (navigationFrame) return;
  navigationFrame = requestAnimationFrame(() => {
    navigationFrame = undefined;
    updateCurrentSection();
  });
}
window.addEventListener('scroll', scheduleNavigationUpdate, { passive: true });
window.addEventListener('resize', scheduleNavigationUpdate);
window.addEventListener('load', updateCurrentSection);
updateCurrentSection();
