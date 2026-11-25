import { loadCountries } from '../api/countries.js';
import { countrySamples } from '../data/country-samples.js';
import { escape as e, integer, matches } from '../utils/format.js';
import {
  button,
  filterForm,
  empty,
  pager,
  onActions,
  showDialog,
  icon
} from '../components/ui.js';

const emoji = (id) =>
  /^[A-Z]{2}$/.test(id)
    ? String.fromCodePoint(
        ...[...id].map((char) => 127397 + char.charCodeAt(0))
      )
    : '';
const flag = ({ flag, id }) =>
  flag
    ? `<img class="country-flag" src="${e(flag)}" alt="" loading="lazy">`
    : `<span class="country-emoji" aria-hidden="true">${emoji(id)}</span>`;
export function renderCountries(root) {
  const status = root.querySelector('[data-status]');
  const results = root.querySelector('[data-results]');
  let records = [],
    filters = {},
    page = 1;
  const size = 12;
  function render() {
    const rows = records.filter(
      (country) =>
        (!filters.region || country.region === filters.region) &&
        [country.name, country.capital].some((value) =>
          matches(value, filters.query ?? '')
        )
    );
    page = Math.min(page, Math.max(1, Math.ceil(rows.length / size)));
    results.innerHTML = rows.length
      ? `<div class="country-grid">${rows
          .slice((page - 1) * size, page * size)
          .map(
            (c) =>
              `<article>${flag(c)}<div><small>${e(c.region)}</small><h3>${e(c.name)}</h3><p>${e(c.capital)} · ${integer(c.population)} people</p>${button('View details', 'details', c.id, 'small')}</div></article>`
          )
          .join('')}</div>` + pager(rows.length, page, size)
      : empty('No countries match the current filters.');
  }
  async function fetchCountries() {
    status.innerHTML =
      '<p class="state-message"><span class="spinner"></span> Loading countries…</p>';
    root.querySelector('section').setAttribute('aria-busy', 'true');
    results.replaceChildren();
    try {
      records = await loadCountries();
      status.textContent = '';
      render();
    } catch (error) {
      records = [];
      status.innerHTML = `<div class="state-message error-state">${icon('alert')} <div><strong>Countries could not be loaded.</strong><p>${e(error.message)} Try again or use the offline sample.</p><div class="actions">${button('Retry', 'retry', '', 'primary')}${button('Use offline sample', 'sample')}</div></div></div>`;
    } finally {
      root.querySelector('section').removeAttribute('aria-busy');
    }
  }
  filterForm(root, (values) => {
    filters = values;
    page = 1;
    if (
      !root.querySelector('section').hasAttribute('aria-busy') &&
      (!status.querySelector('.error-state') || records.length)
    )
      render();
  })();
  onActions(root, {
    retry: fetchCountries,
    sample: () => {
      records = countrySamples;
      status.innerHTML =
        '<div class="state-message"><p>Showing eight offline sample records with illustrative population figures.</p>' +
        button('Retry', 'retry', '', 'small') +
        '</div>';
      render();
    },
    page: (id) => {
      page = Number(id);
      render();
      root.querySelector('[data-action=page]:not(:disabled)')?.focus();
    },
    details: (id) => {
      const c = records.find((item) => item.id === id);
      if (!c) return;
      showDialog(
        c.name,
        `${flag(c)}<dl class="details">${[
          ['Official name', c.official],
          ['Capital', c.capital],
          ['Region', c.region],
          ['Subregion', c.subregion],
          ['Population', integer(c.population)],
          ['Languages', c.languages],
          ['Currencies', c.currencies]
        ]
          .map(
            ([label, value]) =>
              `<div><dt>${label}</dt><dd>${e(value)}</dd></div>`
          )
          .join(
            ''
          )}</dl><a class="button primary" href="./suppliers.html?action=new&amp;country=${encodeURIComponent(c.name)}">Add supplier in ${e(c.name)}</a>`
      );
    }
  });
  fetchCountries();
}
