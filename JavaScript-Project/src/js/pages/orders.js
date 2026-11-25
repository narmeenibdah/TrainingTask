import { receipt } from '../components/receipt.js';
import { read, update } from '../storage/store.js';
import { changeOrder } from '../core/operations.js';
import {
  escape as e,
  money,
  date,
  matches,
  byNewest,
  csv,
  download
} from '../utils/format.js';
import {
  button,
  table,
  select,
  option,
  badge,
  pager,
  actionGroup,
  showDialog,
  notify,
  onActions,
  filterForm
} from '../components/ui.js';

export function renderOrders(root, invoices = false) {
  let filtered = [],
    filters = {},
    page = 1;
  const size = 10;
  function render() {
    filtered = read().orders.filter(
      (order) =>
        (!filters.status || order.status === filters.status) &&
        [
          order.number,
          order.customer.name,
          ...order.lines.map((line) => line.name)
        ].some((value) => matches(value, filters.query ?? ''))
    );
    const sorts = {
      new: byNewest,
      old: (a, b) => byNewest(b, a),
      total: (a, b) => b.total - a.total
    };
    filtered.sort(sorts[filters.sort] ?? byNewest);
    page = Math.min(page, Math.max(1, Math.ceil(filtered.length / size)));
    root.querySelector('[data-results]').innerHTML =
      table(
        [
          invoices ? 'Invoice' : 'Order',
          'Customer',
          'Date',
          'Total',
          'Payment',
          'Status',
          'Actions'
        ],
        filtered
          .slice((page - 1) * size, page * size)
          .map((order) => [
            `<strong>${invoices ? 'INV-' : ''}${e(order.number)}</strong>`,
            e(order.customer.name),
            date(order.createdAt),
            money(order.total),
            e(order.payment),
            badge(order.status),
            actionGroup(
              button(
                invoices ? 'View invoice' : 'View order',
                'details',
                order.id,
                'small'
              ),
              invoices
                ? ''
                : `<a class="button small" href="./invoices.html?id=${encodeURIComponent(order.id)}">Invoice</a>`
            )
          ])
      ) + pager(filtered.length, page, size);
  }
  function detail(id) {
    const order = read().orders.find((row) => row.id === id);
    if (!order) {
      notify('Order could not be found.', true);
      return;
    }
    const content = receipt(order);
    const canChange = !invoices && order.status === 'Processing';
    const controls = invoices
      ? '<button class="button primary no-print" type="button" data-print-invoice>Print invoice</button>'
      : canChange
        ? select('status', 'Update status', [
            option('', 'Choose a status'),
            option('Completed'),
            option('Cancelled')
          ]) +
          '<label class="check-label"><input name="confirm" type="checkbox"> Confirm cancellation and restore stock</label>'
        : '';
    const modal = showDialog(
      (invoices ? 'Invoice INV-' : 'Order ') + order.number,
      content + controls,
      canChange
        ? async (values) => {
            const status = values.get('status');
            if (status === 'Cancelled' && !values.has('confirm'))
              throw new Error(
                'Confirm the cancellation to restore the stock and record a simulated refund.'
              );
            await update((state) => changeOrder(state, id, status));
            render();
            notify('Order updated.');
          }
        : null
    );
    if (invoices) {
      modal.classList.add('print-invoice');
      modal.addEventListener(
        'close',
        () => modal.classList.remove('print-invoice'),
        { once: true }
      );
      modal
        .querySelector('[data-print-invoice]')
        .addEventListener('click', () => window.print());
    }
  }
  onActions(root, {
    page: (id) => {
      page = Number(id);
      render();
      root.querySelector('[data-action=page]:not(:disabled)')?.focus();
    },
    details: detail,
    export: () =>
      download(
        invoices ? 'stockflow-invoices.csv' : 'stockflow-orders.csv',
        csv([
          [
            'Order',
            'Customer',
            'Created',
            'Status',
            'Payment',
            'Subtotal',
            'Discount',
            'Tax',
            'Total'
          ],
          ...filtered.map((o) => [
            o.number,
            o.customer.name,
            o.createdAt,
            o.status,
            o.payment,
            o.subtotal,
            o.discount,
            o.tax,
            o.total
          ])
        ]),
        'text/csv'
      )
  });
  filterForm(root, (values) => {
    filters = values;
    page = 1;
    render();
  })();
  const selected = new URLSearchParams(location.search).get('id');
  if (selected) detail(selected);
}
