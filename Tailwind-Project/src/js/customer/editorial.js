import ritual from '../../assets/images/services/ritual.jpg';
import { specialists } from '../dashboard/catalog-data.js';
import { categories } from '../dashboard/data.js';
import { imageMarkup } from '../media/catalog-images.js';
import { escape, money } from '../dashboard/ui.js';

export function categoryNavigation() {
  return `<section class="portal-home-section">
    <div class="portal-section-head"><div><p class="portal-kicker">Explore by treatment</p><h2>Find what feels right.</h2></div><a class="portal-text-link" href="./services.html">Full treatment menu</a></div>
    <div class="portal-category-grid">${categories.services.map((category) => `<a class="portal-category" href="./services.html?category=${encodeURIComponent(category)}">
      ${imageMarkup({ category }, 'services', 'aspect-square size-full object-cover')}<span>${escape(category)}</span></a>`).join('')}</div>
  </section>`;
}

export function seasonalFeature() {
  return `<section class="portal-promotion portal-seasonal">
    <img src="${ritual}" alt="A relaxing facial massage" loading="lazy">
    <div class="portal-promotion-copy"><p class="portal-kicker">Seasonal edit · Fictional offer</p><h2>The glow reset.</h2>
      <p class="portal-muted">Pair a restorative facial with time to unwind. Explore the facial menu for current demo prices.</p>
      <a class="portal-button w-fit" href="./services.html?category=Facial%20treatments">Explore facial treatments</a></div>
  </section>`;
}

export function specialistSection() {
  return `<section class="portal-home-section"><div class="portal-section-head"><div><p class="portal-kicker">The people behind the treatments</p><h2>Meet your specialists.</h2></div></div>
    <ul class="portal-specialists">${specialists.map((person) => `<li>
      ${imageMarkup({ category: person.category }, 'services', 'object-cover')}
      <div><h3>${escape(person.name)}</h3><p class="portal-muted text-sm">${escape(person.specialty)}</p></div></li>`).join('')}</ul>
  </section>`;
}

export function beautyNotes() {
  return `<section class="portal-home-section portal-notes"><div><p class="portal-kicker">Studio notes</p><h2>Small rituals for every day.</h2></div>
    <div class="grid gap-3 md:grid-cols-3">
      <article><h3>Keep the routine simple</h3><p class="portal-muted">Start with the products you already enjoy. Introduce new products one at a time.</p></article>
      <article><h3>Before your visit</h3><p class="portal-muted">Bring a list of products you use and let your specialist know about any sensitivities.</p></article>
      <article><h3>Care for your tools</h3><p class="portal-muted">Give brushes and reusable accessories time to dry completely after washing.</p></article>
    </div>
  </section>`;
}

export function arrivalsSection(products) {
  return products.length ? `<section class="portal-home-section"><div class="portal-section-head"><div><p class="portal-kicker">Just in</p><h2>New arrivals.</h2></div><a class="portal-text-link" href="./shop.html">Browse all products</a></div>
    <ul class="portal-arrivals">${products.map((item) => `<li>${imageMarkup(item, 'products', 'aspect-square size-20 shrink-0 rounded-xl object-cover')}<div><h3>${escape(item.name)}</h3><p class="portal-muted text-sm">${money(item.price)}</p></div></li>`).join('')}</ul></section>` : '';
}
