import { read } from '../storage/store.js';
import {
  activeOrders,
  bestSellers,
  between,
  inventoryValue,
  months,
  totals
} from '../core/metrics.js';
import {
  escape as e,
  money,
  integer,
  stock,
  date,
  dateInput,
  csv,
  download,
  byNewest
} from '../utils/format.js';
import {
  badge,
  icon,
  panel,
  table,
  onActions,
  filterForm,
  empty
} from '../components/ui.js';
import { categoryBreakdown, trendChart } from '../components/charts.js';

const metric = (label, value, symbol, color, note) =>
  `<article class="metric"><div><span class="metric-icon ${color}">${icon(symbol, 20)}</span><span>${e(label)}</span></div><strong>${e(value)}</strong><small>${note}</small></article>`;
export function renderInsights(root, mode) {
  const isHome = mode === 'dashboard';
  const report = mode === 'reports';
  const now = new Date();
  const defaultFrom = dateInput(
    new Date(now.getFullYear(), now.getMonth() - 5, 1)
  );
  root.querySelector('[name=from]').defaultValue = defaultFrom;
  root.querySelector('[name=to]').defaultValue = dateInput(now);
  let exportRows = [];
  const run = filterForm(root, ({ from, to }) => {
    const results = root.querySelector('[data-results]');
    if (from && to && from > to) {
      exportRows = [];
      results.innerHTML = empty(
        'The start date must come before the end date.'
      );
      return;
    }
    const data = read();
    const orders = between(data.orders, from, to);
    const paid = activeOrders(orders);
    const { revenue, profit, count } = totals(orders);
    const low = data.products.filter((p) => stock(p) === 'Low stock');
    const out = data.products.filter((p) => stock(p) === 'Out of stock');
    const series = months(paid, from, to);
    const prior = series.at(-2),
      current = series.at(-1);
    const comparison =
      prior?.revenue && current
        ? ((current.revenue - prior.revenue) / prior.revenue) * 100
        : null;
    exportRows = [
      ['Month', 'Orders', 'Revenue excluding tax', 'Gross profit'],
      ...series.map((row) => [row.key, row.count, row.revenue, row.profit]),
      [],
      ['Supplier', 'Products', 'Units', 'Stock value at cost'],
      ...data.suppliers.map((row) => {
        const products = data.products.filter((p) => p.supplierId === row.id);
        return [
          row.name,
          products.length,
          products.reduce((sum, p) => sum + p.quantity, 0),
          inventoryValue(products)
        ];
      })
    ];
    results.innerHTML = `<div class="metrics insight-metrics">
    ${metric('Total revenue', money(revenue), 'dollar', 'mint', 'Net sales before tax')}
    ${metric('Inventory value', money(inventoryValue(data.products)), 'layers', 'forest', 'Current stock at cost')}
    ${metric('Total orders', integer(count), 'cart', 'neutral', 'Excludes cancelled orders')}
    ${metric(isHome ? 'Total products' : 'Gross profit', isHome ? integer(data.products.length) : money(profit), isHome ? 'box' : 'trend', 'amber', isHome ? 'Across ' + data.categories.length + ' categories' : 'Net sales less cost of goods')}</div>
    <div class="insight-grid market-grid">
      ${panel('Revenue trend', trendChart(series), `<span class="chip">${comparison === null ? 'Monthly' : (comparison >= 0 ? '+' : '') + comparison.toFixed(1) + '% vs prior month'}</span>`, 'Net sales by month, excluding tax')}
      ${panel('Inventory distribution', categoryBreakdown(data), '', 'Current units by category')}
    </div>
    ${
      isHome
        ? `<div class="metrics secondary stock-metrics">
      ${metric('Total customers', integer(data.customers.length), 'users', 'neutral', 'Customer directory')}
      ${metric('Low stock', integer(low.length), 'alert', 'amber', '<a class="text-link" href="./inventory.html?stock=Low+stock">Review low stock</a>')}
      ${metric('Out of stock', integer(out.length), 'box', 'mint', '<a class="text-link" href="./inventory.html?stock=Out+of+stock">Review out-of-stock items</a>')}
    </div>`
        : `<div class="insight-grid equal">${panel('Monthly sales', trendChart(series, 'count', true), '', 'Orders per month')}
      ${panel(
        'Monthly comparisons',
        table(
          ['Month', 'Orders', 'Revenue', 'Profit'],
          series.map((r) => [
            e(r.key),
            r.count,
            money(r.revenue),
            money(r.profit)
          ])
        )
      )}</div>`
    }
    <div class="insight-grid ${isHome ? '' : 'equal'}">
      ${panel(
        isHome ? 'Recent transactions' : 'Supplier statistics',
        isHome
          ? table(
              ['Order', 'Customer', 'Date', 'Total', 'Status'],
              [...orders]
                .sort(byNewest)
                .slice(0, 5)
                .map((o) => [
                  e(o.number),
                  e(o.customer.name),
                  date(o.createdAt),
                  money(o.total),
                  badge(o.status)
                ])
            )
          : table(
              exportRows[series.length + 2],
              exportRows
                .slice(series.length + 3)
                .map(([name, count, units, value]) => [
                  e(name),
                  count,
                  integer(units),
                  money(value)
                ])
            ),
        isHome
          ? '<a class="text-link" href="./orders.html">View orders</a>'
          : ''
      )}
      ${panel(
        'Best-selling products',
        table(
          ['Product', 'Units', 'Gross sales'],
          bestSellers(orders)
            .slice(0, 5)
            .map((row) => [e(row.name), row.quantity, money(row.gross)])
        )
      )}
    </div>
     ${
       isHome
         ? '<div class="insight-grid equal">' +
           panel(
             'Monthly sales',
             trendChart(series, 'count', true),
             '',
             'Orders per month'
           ) +
           panel(
             'Recent activity',
             table(
               ['Activity', 'Date'],
               [
                 ...data.activity,
                 ...[...orders]
                   .sort(byNewest)
                   .slice(0, 5)
                   .map((order) => ({
                     message: 'Order ' + order.number + ' recorded',
                     createdAt: order.createdAt
                   }))
               ]
                 .sort(byNewest)
                 .slice(0, 5)
                 .map((row) => [e(row.message), date(row.createdAt)])
             )
           ) +
           '</div>'
         : ''
     }
    `;
  });
  onActions(root, {
    print: () => window.print(),
    export: () => {
      if (exportRows.length)
        download('stockflow-report.csv', csv(exportRows), 'text/csv');
    },
    month: () => {
      root.querySelector('[name=from]').value = dateInput(
        new Date(now.getFullYear(), now.getMonth(), 1)
      );
      root.querySelector('[name=to]').value = dateInput(now);
      run();
    },
    six: () => {
      root.querySelector('[name=from]').value = defaultFrom;
      root.querySelector('[name=to]').value = dateInput(now);
      run();
    }
  });
  run();
}
