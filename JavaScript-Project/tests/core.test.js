import test from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../src/js/data/seed.js';
import { validate } from '../src/js/storage/store.js';
import {
  changeOrder,
  deleteRecord,
  movement,
  priceCart,
  saveRecord,
  sell
} from '../src/js/core/operations.js';
import {
  bestSellers,
  between,
  inventoryValue,
  months,
  totals
} from '../src/js/core/metrics.js';
import { csv, dateInput, escape, stock } from '../src/js/utils/format.js';
import { getJSON, practiceRequest } from '../src/js/api/http.js';
import { normalizeCountries } from '../src/js/api/countries.js';

test('seed has 30 valid products with distinct local photos and stock states', () => {
  const data = validate(seed());
  assert.equal(data.products.length, 30);
  assert.equal(new Set(data.products.map((p) => p.image)).size, 30);
  assert.deepEqual(
    new Set(data.products.map(stock)),
    new Set(['In stock', 'Low stock', 'Out of stock'])
  );
  for (const product of data.products) {
    assert.equal(
      data.movements
        .filter((row) => row.productId === product.id)
        .reduce((sum, row) => sum + row.delta, 0),
      product.quantity
    );
  }
});
test('prices a discounted cart with tax on the discounted subtotal', () => {
  assert.deepEqual(
    priceCart(
      [
        { price: 19.99, quantity: 2 },
        { price: 1.01, quantity: 3 }
      ],
      10,
      8
    ),
    { subtotal: 43.01, discount: 4.3, tax: 3.1, total: 41.81 }
  );
  assert.equal(priceCart([{ price: 10, quantity: 1 }], 100, 8).total, 0);
});
test('rejects empty, invalid, negative or excessive checkout values', () => {
  const line = { price: 6, quantity: 1 };
  for (const input of [
    [[], 0, 8],
    [[line], 101, 8],
    [[line], -1, 8],
    [[line], 0, NaN],
    [[{ ...line, quantity: -1 }], 0, 8],
    [[{ ...line, price: Infinity }], 0, 8],
    [[{ ...line, price: -1 }], 0, 8]
  ]) {
    assert.throws(() => priceCart(...input));
  }
});
test('records inventory movements, rejects negative balances and accepts zero adjustment', () => {
  const data = seed();
  const { id, quantity } = data.products[0];
  assert.equal(movement(data, id, 'Stock in', 3), quantity + 3);
  assert.equal(movement(data, id, 'Stock out', 1), quantity + 2);
  assert.throws(
    () => movement(data, id, 'Stock out', quantity + 3),
    /allowed range/
  );
  assert.throws(() => movement(data, id, 'Stock in', 0.5), /whole quantity/);
  assert.equal(movement(data, id, 'Adjustment', 0), 0);
  assert.equal(data.movements[0].balance, 0);
  assert.equal(stock(data.products[0]), 'Out of stock');
});
test('checkout validates all lines before mutation and cancellation restores stock once', () => {
  const data = seed();
  const [{ id, quantity, price }, other] = data.products;
  assert.throws(
    () =>
      sell(
        data,
        [
          { id, quantity: 1 },
          { id: other.id, quantity: other.quantity + 1 }
        ],
        '',
        0
      ),
    /Insufficient/
  );
  assert.equal(data.products[0].quantity, quantity);
  const order = sell(data, [{ id, quantity: 2 }], data.customers[0].id, 10);
  assert.equal(order.subtotal, price * 2);
  assert.equal(data.products[0].quantity, quantity - 2);
  assert.equal(data.movements[0].type, 'Sale');
  changeOrder(data, order.id, 'Cancelled');
  assert.equal(order.payment, 'Simulated refund');
  assert.equal(data.products[0].quantity, quantity);
  assert.throws(() => changeOrder(data, order.id, 'Cancelled'), /processing/);
  assert.equal(data.products[0].quantity, quantity);
  validate(data);
});
test('completed orders are final and keep customer history if the customer is deleted', () => {
  const data = seed();
  const customer = data.customers[0];
  const order = sell(
    data,
    [{ id: data.products[0].id, quantity: 1 }],
    customer.id,
    0
  );
  changeOrder(data, order.id, 'Completed');
  assert.throws(() => changeOrder(data, order.id, 'Cancelled'));
  deleteRecord(data, 'customers', customer.id);
  assert.equal(order.customerId, '');
  assert.equal(order.customer.name, customer.name);
  validate(data);
});
test('blocks duplicate SKUs and deletion of linked categories and suppliers', () => {
  const data = seed();
  const product = data.products[0];
  assert.throws(
    () =>
      saveRecord(data, 'products', {
        ...product,
        sku: product.sku.toLowerCase()
      }),
    /already in use/
  );
  assert.throws(
    () => deleteRecord(data, 'categories', product.categoryId),
    /linked products/
  );
  assert.throws(
    () => deleteRecord(data, 'suppliers', product.supplierId),
    /linked products/
  );
  assert.throws(
    () => deleteRecord(data, 'products', product.id),
    /processing orders/
  );
  const added = saveRecord(data, 'products', {
    ...product,
    sku: 'qa-new',
    quantity: 10,
    image: ''
  });
  saveRecord(data, 'products', { ...added, quantity: 8 }, added.id);
  assert.equal(data.products.find((p) => p.id === added.id).quantity, 8);
  deleteRecord(data, 'products', added.id);
  assert.equal(data.products.length, 30);
  validate(data);
});
test('rejects an invalid record or broken backup relationship', () => {
  for (const patch of [
    (p) => (p.quantity = -1),
    (p) => (p.categoryId = 'missing'),
    (p) => (p.sku = 'SF-1002'),
    (p) => (p.image = 'bad'),
    (p) => (p.createdAt = 'invalid')
  ]) {
    const data = seed();
    patch(data.products[0]);
    assert.throws(() => validate(data), /invalid records/);
  }
  assert.throws(() => validate({ version: 1 }), /damaged/);
});
test('date range, monthly totals, top sellers, and valuation use stored records', () => {
  const now = new Date(2026, 10, 24);
  const data = seed(now);
  const selected = between(data.orders, '2026-11-01', dateInput(now));
  assert.equal(selected.length, 12);
  const series = months(selected, '2026-10-01', '2026-11-24');
  assert.equal(series.length, 2);
  assert.equal(series[0].revenue, 0);
  assert.equal(series[1].revenue, totals(selected).revenue);
  assert.ok(bestSellers(selected)[0].quantity > 0);
  const value = inventoryValue(data.products);
  movement(data, data.products[0].id, 'Stock in', 2);
  assert.equal(
    inventoryValue(data.products),
    value + data.products[0].cost * 2
  );
});
test('escapes rendered text and prefixes formula-like spreadsheet cells', () => {
  assert.equal(escape('<img title="x">'), '&lt;img title=&quot;x&quot;&gt;');
  assert.equal(csv([['=1+1', 'a"b', -2]]), '"\'=1+1","a""b","-2"');
});
test('normalizes country records and distinguishes an empty array from an invalid response', () => {
  assert.deepEqual(normalizeCountries([]), []);
  assert.throws(() => normalizeCountries({ error: 'broken' }), /unexpected/);
  const [country] = normalizeCountries([
    {
      cca2: 'CA',
      name: { common: 'Canada' },
      capital: ['Ottawa'],
      region: 'Americas',
      languages: { eng: 'English' },
      currencies: { CAD: { name: 'Canadian dollar' } }
    }
  ]);
  assert.equal(country.capital, 'Ottawa');
  assert.equal(country.currencies, 'Canadian dollar (CAD)');
});
test('HTTP helper checks status, parses JSON and supplies the right mock verbs', async (context) => {
  const fetchMock = context.mock.method(
    globalThis,
    'fetch',
    async (url, options) => {
      if (url.endsWith('404')) return new Response('', { status: 404 });
      if (url.endsWith('offline')) throw new TypeError('Failed to fetch');
      return new Response(JSON.stringify({ method: options.method ?? 'GET' }), {
        status: options.method === 'POST' ? 201 : 200
      });
    }
  );
  await assert.rejects(getJSON('https://example.com/404'), /HTTP 404/);
  await assert.rejects(
    getJSON('https://example.com/offline'),
    /Failed to fetch/
  );
  for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']) {
    const response = await practiceRequest(method, 1, 'Sample');
    assert.equal(response.data.method, method);
    assert.equal(
      fetchMock.mock.calls
        .at(-1)
        .arguments[0].endsWith(method === 'POST' ? '/posts' : '/posts/1'),
      true
    );
  }
});
