import { read, update } from '../storage/store.js';
import { activity, movement } from '../core/operations.js';
import { inventoryValue } from '../core/metrics.js';
import {
  escape as e,
  money,
  date,
  stock,
  matches,
  byNewest
} from '../utils/format.js';
import {
  button,
  select,
  option,
  field,
  table,
  badge,
  actionGroup,
  showDialog,
  filterForm,
  onActions,
  notify,
  panel,
  pager
} from '../components/ui.js';

export function renderInventory(root) {
  let filters = {},
    historyPage = 1;
  function render() {
    const data = read();
    const low = data.products.filter((p) => stock(p) === 'Low stock').length;
    const out = data.products.filter((p) => stock(p) === 'Out of stock').length;
    root.querySelector('[data-summary]').innerHTML =
      `<div class="metrics secondary">
      ${panel('Stock value', '<strong class="summary-value">' + money(inventoryValue(data.products)) + '</strong>')}
      ${panel('Low stock', '<strong class="summary-value">' + low + '</strong>')}
      ${panel('Out of stock', '<strong class="summary-value">' + out + '</strong>')}</div>`;
    const products = data.products.filter(
      (p) =>
        [p.name, p.sku].some((value) => matches(value, filters.query ?? '')) &&
        (!filters.stock || stock(p) === filters.stock)
    );
    root.querySelector('[data-stock]').innerHTML = table(
      [
        'Product',
        'SKU',
        'On hand',
        'Reorder at',
        'Value at cost',
        'Availability',
        'Actions'
      ],
      products.map((p) => [
        e(p.name),
        e(p.sku),
        p.quantity,
        p.reorder,
        money(p.quantity * p.cost),
        badge(stock(p)),
        actionGroup(button('Adjust', 'move', p.id, 'small'))
      ])
    );
    const type = root.querySelector('[name=history]').value;
    const movements = data.movements
      .filter(
        (row) =>
          (!type || row.type === type) &&
          matches(row.productName, filters.query ?? '')
      )
      .sort(byNewest);
    historyPage = Math.min(
      historyPage,
      Math.max(1, Math.ceil(movements.length / 10))
    );
    root.querySelector('[data-history]').innerHTML =
      table(
        ['Timestamp', 'Product', 'Type', 'Change', 'Balance', 'Note'],
        movements.slice((historyPage - 1) * 10, historyPage * 10).map((m) => [
          date(m.createdAt) +
            ' · ' +
            new Date(m.createdAt).toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit'
            }),
          e(m.productName),
          e(m.type),
          (m.delta > 0 ? '+' : '') + m.delta,
          m.balance,
          e(m.note)
        ])
      ) + pager(movements.length, historyPage, 10);
  }
  onActions(root, {
    move: (id) => {
      const data = read();
      if (!data.products.length) {
        notify('Create a product before recording a movement.', true);
        return;
      }
      const modal = showDialog(
        'Record stock movement',
        select(
          'product',
          'Product',
          data.products.map((p) =>
            option(p.id, p.name + ' · ' + p.quantity + ' on hand')
          )
        ) +
          select(
            'type',
            'Movement type',
            ['Stock in', 'Stock out', 'Adjustment'].map((x) => option(x))
          ) +
          field(
            'quantity',
            'Quantity',
            '',
            'number',
            'required min="0" step="1"'
          ) +
          field('note', 'Note', '', 'text', 'maxlength="240"') +
          '<p class="muted">For adjustments, enter the new quantity on hand.</p>',
        async (values) => {
          await update((state) => {
            const id = values.get('product'),
              type = values.get('type');
            movement(
              state,
              id,
              type,
              Number(values.get('quantity')),
              values.get('note').trim()
            );
            activity(
              state,
              type +
                ' recorded for ' +
                state.products.find((p) => p.id === id).name
            );
          });
          historyPage = 1;
          render();
          notify('Inventory updated.');
        },
        'Record movement'
      );
      if (id) modal.querySelector('[name=product]').value = id;
    },
    page: (id) => {
      historyPage = Number(id);
      render();
      root.querySelector('[data-action=page]:not(:disabled)')?.focus();
    }
  });
  root.querySelector('[name=history]').addEventListener('change', () => {
    historyPage = 1;
    render();
  });
  const stockFilter = root.querySelector('[name=stock]');
  const requestedStock = new URLSearchParams(location.search).get('stock');
  if ([...stockFilter.options].some((option) => option.value === requestedStock)) {
    stockFilter.value = requestedStock;
  }
  filterForm(root, (values) => {
    filters = values;
    historyPage = 1;
    render();
  })();
}
