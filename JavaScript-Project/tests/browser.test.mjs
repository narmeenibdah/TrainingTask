import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

let browser, server, base;
const executablePath =
  process.env.STOCKFLOW_BROWSER ||
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const records = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('stockflow.records.v1')));
const button = (page, name) => page.getByRole('button', { name, exact: true });
const dialog = (page) => page.getByRole('dialog');
const input = (page, name) => page.locator('[name="' + name + '"]');
const visible = (locator) => locator.waitFor({ state: 'visible' });
const text = (page, copy) =>
  visible(page.getByText(copy, { exact: false }).first());
const heading = (page, name) =>
  visible(page.getByRole('heading', { name, exact: true, level: 1 }));
const goto = (page, id) => page.goto(base + '/pages/' + id + '.html');
async function fillAdminCredentials(page) {
  await input(page, 'email').fill('demo@stockflow.example');
  await input(page, 'password').fill('Stockflow123!');
}
async function login(page) {
  await goto(page, 'login');
  await fillAdminCredentials(page);
  await button(page, 'Sign in').click();
  await heading(page, 'Overview');
}
async function open(context, width = 1440, height = 1000) {
  const page = await context.newPage();
  await page.setViewportSize({ width, height });
  page.setDefaultTimeout(6500);
  await page.route('https://restcountries.conventus.de/**', (route) =>
    route.fulfill({ json: [] })
  );
  return page;
}
async function scenario(run) {
  const context = await browser.newContext({ acceptDownloads: true, locale: 'en-US' });
  const errors = [];
  context.on('page', (page) => {
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (
        message.type() === 'error' &&
        !message.text().includes('Failed to load resource')
      )
        errors.push(message.text());
    });
  });
  try {
    await run(context);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}
before(async () => {
  server = await preview({
    configLoader: 'native',
    preview: { host: '127.0.0.1', port: 4177, strictPort: true }
  });
  base = 'http://127.0.0.1:4177';
  browser = await chromium.launch({
    headless: true,
    executablePath: existsSync(executablePath) ? executablePath : undefined
  });
});
after(async () => {
  await browser?.close();
  await server?.close();
});

test('production navigation, auth, keyboard, three viewport sizes and both themes', () =>
  scenario(async (context) => {
    const page = await open(context);
    await page.goto(base);
    await heading(page, 'Every item, accounted for.');
    const preview = page.locator('.demo-alerts');
    await preview.locator('summary').focus();
    await page.keyboard.press('Enter');
    assert.equal(await preview.locator('li').count(), 6);
    assert.ok(await preview.getByText('Sold out').first().isVisible());
    await page.keyboard.press('Enter');
    await preview.locator('summary').blur();
    await mkdir('screenshots', { recursive: true });
    await page.screenshot({ path: 'screenshots/landing-desktop.png', fullPage: true });
    await goto(page, 'dashboard');
    await heading(page, 'Sign in to StockFlow');
    await page.screenshot({ path: 'screenshots/login-desktop.png', fullPage: true });
    await input(page, 'email').fill('wrong@example.com');
    await input(page, 'password').fill('wrong-password');
    await button(page, 'Show').click();
    assert.equal(await input(page, 'password').getAttribute('type'), 'text');
    await button(page, 'Sign in').click();
    await text(page, 'The email or password is incorrect.');
    await fillAdminCredentials(page);
    await page.keyboard.press('Enter');
    await heading(page, 'Overview');
    assert.equal(await button(page, 'Toggle navigation').isVisible(), false);
    await page.getByRole('link', { name: 'Review low stock' }).click();
    await heading(page, 'Inventory');
    assert.equal(await input(page, 'stock').inputValue(), 'Low stock');
    await goto(page, 'dashboard');
    await heading(page, 'Overview');
    await page.screenshot({ path: 'screenshots/overview-desktop.png', fullPage: true });
    const nav = await page
      .getByRole('navigation', { name: 'Workspace' })
      .getByRole('link')
      .evaluateAll((links) =>
        links.map((a) => [a.getAttribute('href'), a.textContent.trim()])
      );
    assert.equal(nav.length, 15);
    for (const [href, label] of nav) {
      await page
        .getByRole('navigation', { name: 'Workspace' })
        .getByRole('link', { name: label, exact: true })
        .click();
      assert.ok(page.url().endsWith('/pages/' + href.slice(2)));
      await heading(
        page,
        label === 'Practice Center' ? 'JavaScript Practice Center' : label
      );
    }
    await goto(page, 'dashboard');
    await button(page, 'Switch to dark mode').click();
    await page.waitForSelector('html[data-theme=dark]', { state: 'attached' });
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    await page.setViewportSize({ width: 820, height: 1050 });
    assert.ok(await button(page, 'Toggle navigation').isVisible());
    await page.screenshot({
      path: 'screenshots/overview-tablet-dark.png',
      fullPage: true
    });
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390
    );
    await button(page, 'Toggle navigation').focus();
    await page.keyboard.press('Enter');
    assert.equal(
      await button(page, 'Toggle navigation').getAttribute('aria-expanded'),
      'true'
    );
    await page.keyboard.press('Escape');
    assert.equal(
      await button(page, 'Toggle navigation').getAttribute('aria-expanded'),
      'false'
    );
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      'menu-toggle'
    );
    await button(page, 'Switch to light mode').click();
    await page.waitForSelector('html[data-theme=light]', { state: 'attached' });
    await page.screenshot({
      path: 'screenshots/overview-mobile.png',
      fullPage: true,
      animations: 'disabled'
    });
    await page.getByRole('link', { name: 'Profile', exact: true }).click();
    await input(page, 'name').fill('Demo Tester');
    await button(page, 'Save profile').click();
    await text(page, 'Profile saved.');
    await page.reload();
    assert.equal(await input(page, 'name').inputValue(), 'Demo Tester');
    await button(page, 'Sign out').click();
    await heading(page, 'Sign in to StockFlow');
    await goto(page, 'products');
    await heading(page, 'Sign in to StockFlow');
  }));

test('product CRUD, search, filter, sorting, pagination and IndexedDB image lifecycle', () =>
  scenario(async (context) => {
    const page = await open(context);
    await login(page);
    await goto(page, 'products');
    await text(page, '1–8 of 30 records');
    await button(page, 'Next').click();
    await text(page, '9–16 of 30 records');
    await input(page, 'query').fill('SF-1001');
    await text(page, 'Studio Wireless Headphones');
    await button(page, 'Grid view').click();
    assert.equal(await page.locator('.product-grid article').count(), 1);
    await page.waitForFunction(
      () => document.querySelector('.product-grid img')?.naturalWidth > 0
    );
    await input(page, 'query').fill('');
    await page.screenshot({
      path: 'screenshots/products-desktop.png',
      animations: 'disabled'
    });
    await input(page, 'query').fill('SF-1001');
    await button(page, 'View').click();
    await visible(
      dialog(page).getByRole('heading', { name: 'Studio Wireless Headphones' })
    );
    await button(page, 'Close').click();
    await input(page, 'query').fill('');
    await input(page, 'stock').selectOption('Out of stock');
    await text(page, '1–2 of 2 records');
    await input(page, 'stock').selectOption('');
    await input(page, 'category').selectOption('cat0');
    await input(page, 'min').fill('50');
    await input(page, 'max').fill('130');
    await input(page, 'sort').selectOption('priceDown');
    assert.match(
      await page.locator('.product-grid article').first().innerText(),
      /Studio Wireless/
    );
    await button(page, 'Add product').click();
    const popup = dialog(page);
    await input(popup, 'name').fill('QA Product');
    await input(popup, 'sku').fill('sf-1001');
    await input(popup, 'categoryId').selectOption('cat0');
    await input(popup, 'supplierId').selectOption('sup0');
    await input(popup, 'cost').fill('10');
    await input(popup, 'price').fill('22');
    await input(popup, 'quantity').fill('2');
    await button(page, 'Create product').click();
    await text(page, 'That SKU is already in use');
    await input(popup, 'sku').fill('qa-001');
    await input(popup, 'file').setInputFiles('src/assets/images/prd0.jpg');
    await visible(popup.getByAltText('Selected image preview'));
    await button(page, 'Create product').click();
    await popup.waitFor({ state: 'hidden' });
    await page.reload();
    await input(page, 'query').fill('qa-001');
    await text(page, 'QA Product');
    await page.waitForFunction(
      () => document.querySelector('td img')?.naturalWidth > 0
    );
    await button(page, 'Edit').click();
    await input(popup, 'name').fill('QA Revised');
    await input(popup, 'file').setInputFiles('src/assets/images/prd1.jpg');
    await button(page, 'Save changes').click();
    await popup.waitFor({ state: 'hidden' });
    await text(page, 'QA Revised');
    await button(page, 'Edit').click();
    await button(page, 'Remove image').click();
    await button(page, 'Save changes').click();
    await popup.waitFor({ state: 'hidden' });
    assert.equal(
      (await records(page)).products.find((p) => p.sku === 'QA-001').image,
      ''
    );
    await button(page, 'Delete').click();
    await popup.getByRole('button', { name: 'Delete', exact: true }).click();
    await text(page, 'No matching records');
  }));

test('category, supplier and customer CRUD, filters and customer purchase snapshots', () =>
  scenario(async (context) => {
    const page = await open(context);
    await login(page);
    for (const [group, singular] of [
      ['categories', 'category'],
      ['suppliers', 'supplier'],
      ['customers', 'customer']
    ]) {
      await goto(page, group);
      await button(page, 'Add ' + singular).click();
      const popup = dialog(page);
      await input(popup, 'name').fill('QA ' + singular);
      if (singular === 'category')
        await popup.getByLabel('Description').fill('Temporary category');
      else {
        await input(popup, 'email').fill('qa@example.com');
        await input(popup, 'phone').fill('555-0100');
        if (singular === 'supplier')
          await input(popup, 'country').fill('Japan');
        else await input(popup, 'company').fill('QA Company');
      }
      await button(page, 'Create ' + singular).click();
      await popup.waitFor({ state: 'hidden' });
      await input(page, 'query').fill('QA ' + singular);
      await button(page, 'View').click();
      await visible(popup.getByRole('heading', { name: 'QA ' + singular }));
      await button(page, 'Close').click();
      await button(page, 'Edit').click();
      await input(popup, 'name').fill('QA ' + singular + ' revised');
      await button(page, 'Save changes').click();
      await popup.waitFor({ state: 'hidden' });
      await text(page, 'QA ' + singular + ' revised');
      await button(page, 'Delete').click();
      await popup.getByRole('button', { name: 'Delete', exact: true }).click();
      await text(page, 'No matching records');
    }
    await goto(page, 'categories');
    await input(page, 'query').fill('Electronics');
    await input(page, 'linked').selectOption('linked');
    await button(page, 'Delete').click();
    await dialog(page)
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await text(page, 'Reassign the linked products');
    await button(page, 'Close').click();
    await goto(page, 'suppliers');
    await input(page, 'country').selectOption('Canada');
    await text(page, 'Northline Distribution');
    await goto(page, 'customers');
    await input(page, 'purchases').selectOption('yes');
    await input(page, 'sort').selectOption('spend');
    await input(page, 'query').fill('Avery Morgan');
    await button(page, 'View').click();
    await text(page, 'Purchase history');
    await text(page, 'Total spending');
  }));

test('stock movements, discounts, checkout, invoice printing, exports and cancellation', () =>
  scenario(async (context) => {
    const page = await open(context);
    await login(page);
    await goto(page, 'inventory');
    const initial = (await records(page)).products[0].quantity;
    const popup = dialog(page);
    for (const [kind, amount, balance] of [
      ['Stock in', 2, initial + 2],
      ['Stock out', 1, initial + 1],
      ['Adjustment', 2, 2]
    ]) {
      await button(page, 'Record movement').click();
      await input(popup, 'product').selectOption('prd0');
      await input(popup, 'type').selectOption(kind);
      await input(popup, 'quantity').fill(String(amount));
      await popup
        .getByRole('button', { name: 'Record movement', exact: true })
        .click();
      await popup.waitFor({ state: 'hidden' });
      assert.equal((await records(page)).products[0].quantity, balance);
    }
    await button(page, 'Record movement').click();
    await input(popup, 'product').selectOption('prd0');
    await input(popup, 'type').selectOption('Stock out');
    await input(popup, 'quantity').fill('3');
    await popup
      .getByRole('button', { name: 'Record movement', exact: true })
      .click();
    await text(page, 'would put stock outside');
    await button(page, 'Close').click();
    await input(page, 'history').selectOption('Adjustment');
    await visible(
      page.getByRole('cell', { name: 'Adjustment', exact: true }).first()
    );
    await goto(page, 'sales');
    await input(page, 'query').fill('SF-1001');
    await button(page, 'Add Studio Wireless Headphones').click();
    await button(page, '+').click();
    await button(page, '+').click();
    await text(page, 'Insufficient stock.');
    await button(page, '−').click();
    await input(page, 'discount').fill('200');
    await text(page, 'Discount and tax must be between');
    await input(page, 'discount').fill('10');
    await input(page, 'customer').selectOption('cus0');
    await button(page, 'Complete simulated sale').click();
    await text(page, 'Sale completed');
    const data = await records(page);
    const order = data.orders[0];
    assert.equal(order.total, 125.39);
    assert.equal(data.products[0].quantity, 1);
    await page.getByRole('link', { name: 'Open invoice' }).click();
    await visible(dialog(page));
    await text(page, 'Avery Morgan');
    await page.evaluate(() => {
      window.print = () => {
        window.didPrint = true;
      };
    });
    await button(page, 'Print invoice').click();
    assert.equal(await page.evaluate(() => window.didPrint), true);
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('#app').isVisible(), false);
    assert.ok(await dialog(page).isVisible());
    await page.emulateMedia({ media: 'screen' });
    await button(page, 'Close').click();
    const [invoice] = await Promise.all([
      page.waitForEvent('download'),
      button(page, 'Export CSV').click()
    ]);
    assert.equal(invoice.suggestedFilename(), 'stockflow-invoices.csv');
    await page.goto(base + '/pages/orders.html?id=' + order.id);
    await input(dialog(page), 'status').selectOption('Cancelled');
    await button(page, 'Save changes').click();
    await text(page, 'Confirm the cancellation');
    await input(dialog(page), 'confirm').check();
    await button(page, 'Save changes').click();
    await dialog(page).waitFor({ state: 'hidden' });
    const cancelled = await records(page);
    assert.equal(cancelled.products[0].quantity, 2);
    assert.equal(cancelled.orders[0].status, 'Cancelled');
    assert.equal(cancelled.movements[0].type, 'Order cancellation');
    await input(page.locator('[data-filters]'), 'status').selectOption(
      'Cancelled'
    );
    await input(page, 'query').fill(order.number);
    await text(page, 'Simulated refund');
    const [ordersCsv] = await Promise.all([
      page.waitForEvent('download'),
      button(page, 'Export CSV').click()
    ]);
    assert.match(
      await readFile(await ordersCsv.path(), 'utf8'),
      /Simulated refund/
    );
    await goto(page, 'reports');
    await input(page, 'from').fill('2027-01-01');
    await text(page, 'start date must come');
    await button(page, 'This month').click();
    await text(page, 'Monthly comparisons');
    const [report] = await Promise.all([
      page.waitForEvent('download'),
      button(page, 'Export CSV').click()
    ]);
    assert.match(
      await readFile(await report.path(), 'utf8'),
      /Stock value at cost/
    );
  }));

test('task CRUD persists, uses filters and updates without a reload', () =>
  scenario(async (context) => {
    const page = await open(context);
    await login(page);
    await goto(page, 'tasks');
    await page.evaluate(() => {
      window.marker = 'same document';
    });
    await input(page, 'name').fill('Inspect warehouse');
    await input(page, 'priority').selectOption('High');
    await button(page, 'Add task').click();
    await text(page, 'Inspect warehouse');
    await input(page, 'query').fill('warehouse');
    await button(page, 'Edit').click();
    await input(dialog(page), 'name').fill('Inspect warehouse bins');
    await input(dialog(page), 'priority').selectOption('Low');
    await button(page, 'Save changes').click();
    await text(page, 'Inspect warehouse bins');
    await page
      .getByRole('checkbox', { name: 'Inspect warehouse bins' })
      .check();
    await input(page, 'status').selectOption('done');
    assert.equal(await page.evaluate(() => window.marker), 'same document');
    await page.reload();
    assert.equal(await input(page, 'status').inputValue(), 'done');
    await input(page, 'query').fill('warehouse');
    assert.equal(
      await page
        .getByRole('checkbox', { name: 'Inspect warehouse bins' })
        .isChecked(),
      true
    );
    await button(page, 'Delete').click();
    await dialog(page)
      .getByRole('button', { name: 'Delete', exact: true })
      .click();
    await text(page, 'No tasks match');
  }));

test('country loading, network failure, offline sample, retry, empty and supplier handoff', () =>
  scenario(async (context) => {
    const page = await open(context);
    let requestCount = 0;
    await page.route('https://restcountries.conventus.de/**', async (route) => {
      requestCount++;
      await new Promise((resolve) => setTimeout(resolve, 300));
      if (requestCount === 1) await route.abort('failed');
      else
        await route.fulfill({
          json: [
            {
              cca2: 'DE',
              name: { common: 'Germany' },
              capital: ['Berlin'],
              region: 'Europe',
              population: 84000000,
              languages: { deu: 'German' },
              currencies: { EUR: { name: 'Euro' } }
            },
            {
              cca2: 'JP',
              name: { common: 'Japan' },
              capital: ['Tokyo'],
              region: 'Asia',
              population: 124000000,
              languages: { jpn: 'Japanese' },
              currencies: { JPY: { name: 'Japanese yen' } }
            }
          ]
        });
    });
    await login(page);
    await goto(page, 'countries');
    await text(page, 'Loading countries');
    await text(page, 'Countries could not be loaded');
    await button(page, 'Use offline sample').click();
    await text(page, 'Showing eight offline sample records');
    await button(page, 'Retry').click();
    await text(page, 'Germany');
    await input(page, 'region').selectOption('Asia');
    await text(page, 'Japan');
    await input(page, 'query').fill('missing country');
    await text(page, 'No countries match');
    await input(page, 'query').fill('Tokyo');
    await button(page, 'View details').click();
    await text(page, 'Japanese yen (JPY)');
    await page.getByRole('link', { name: 'Add supplier in Japan' }).click();
    assert.equal(await input(dialog(page), 'country').inputValue(), 'Japan');
  }));

test('backup export/import with image, reset confirmation and corrupted data recovery', () =>
  scenario(async (context) => {
    const page = await open(context);
    await login(page);
    await goto(page, 'products');
    await input(page, 'query').fill('SF-1001');
    await button(page, 'Edit').click();
    await input(dialog(page), 'file').setInputFiles(
      'src/assets/images/prd2.jpg'
    );
    await button(page, 'Save changes').click();
    await dialog(page).waitFor({ state: 'hidden' });
    await goto(page, 'settings');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      button(page, 'Export JSON').click()
    ]);
    const backup = await readFile(await download.path());
    assert.match(backup.toString(), /data:image\/jpeg;base64/);
    await button(page, 'Reset demo data').click();
    await dialog(page)
      .getByRole('button', { name: 'Reset demo data', exact: true })
      .click();
    await heading(page, 'Settings');
    await page.waitForFunction(
      () =>
        document.querySelector('dialog') &&
        !document.querySelector('dialog').open
    );
    assert.equal((await records(page)).products[0].image, 'demo:prd0');
    await button(page, 'Import JSON').click();
    await input(dialog(page), 'backup').setInputFiles({
      name: 'stockflow-backup.json',
      mimeType: 'application/json',
      buffer: backup
    });
    await button(page, 'Replace with backup').click();
    await page.waitForFunction(() =>
      JSON.parse(
        localStorage.getItem('stockflow.records.v1')
      ).products[0].image.startsWith('img:')
    );
    await goto(page, 'products');
    await input(page, 'query').fill('SF-1001');
    await page.waitForFunction(
      () => document.querySelector('td img')?.naturalWidth > 0
    );
    await page.evaluate(() =>
      localStorage.setItem('stockflow.records.v1', '{broken')
    );
    await page.reload();
    await text(page, 'A recovery copy was kept');
    assert.equal(
      await page.evaluate(() =>
        localStorage.getItem('stockflow.records.v1.recovery')
      ),
      '{broken'
    );
    assert.equal((await records(page)).products.length, 30);
  }));

test('practice references download and mock HTTP methods render successes and failures', () =>
  scenario(async (context) => {
    const page = await open(context);
    await login(page);
    await goto(page, 'practice');
    await page.getByText('J-B02 · Grade Calculator').click();
    const [reference] = await Promise.all([
      page.waitForEvent('download'),
      button(page, 'Download reference').click()
    ]);
    const exercise = new URL('../exercises/day-12/J-B02.js', import.meta.url);
    assert.equal(
      await readFile(await reference.path(), 'utf8'),
      await readFile(exercise, 'utf8')
    );
    const requests = [];
    await page.route('https://jsonplaceholder.typicode.com/**', (route) => {
      const method = route.request().method();
      requests.push(method);
      if (method === 'DELETE')
        return route.fulfill({ status: 503, json: { error: 'Offline' } });
      return route.fulfill({
        status: method === 'POST' ? 201 : 200,
        json: { method }
      });
    });
    for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']) {
      await input(page, 'method').selectOption(method);
      await button(page, 'Send request').click();
      await text(
        page,
        method === 'DELETE' ? 'HTTP 503' : '"method": "' + method + '"'
      );
    }
    assert.deepEqual(requests, ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
  }));

test('sticky homepage links leave all target headings visible at desktop and mobile widths', () =>
  scenario(async (context) => {
    const page = await open(context);
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(base);
      const nav = page.getByRole('navigation', { name: 'Public', exact: true });
      for (const [name, section] of [
        ['Platform', 'platform'],
        ['How it works', 'workflow'],
        ['Workspace', 'workspace']
      ]) {
        if (width < 832) {
          await button(page, 'Toggle public navigation').click();
          assert.equal(await page.locator(':focus').textContent(), 'How it works');
        }
        await nav.getByRole('link', { name, exact: true }).click();
        await page.waitForFunction((id) => {
          const header = document
            .querySelector('.site-header')
            .getBoundingClientRect();
          const heading = document
            .querySelector('#' + id + ' h2')
            .getBoundingClientRect();
          return (
            location.hash === '#' + id &&
            Math.abs(header.top) < 1 &&
            heading.top >= header.bottom &&
            heading.bottom <= innerHeight
          );
        }, section);
      }
    }
  }));

async function register(page, name, email, confirmation = 'SampleShop123!') {
  await goto(page, 'register');
  await input(page, 'name').fill(name);
  await input(page, 'email').fill(email);
  await input(page, 'password').fill('SampleShop123!');
  await input(page, 'confirmation').fill(confirmation);
  await button(page, 'Create account').click();
}

test('customer accounts use separate routes, validated registration, private orders and shared stock', () =>
  scenario(async (context) => {
    const first = await open(context, 390, 844);
    await goto(first, 'shop-cart');
    await heading(first, 'Sign in to StockFlow');
    assert.match(first.url(), /next=shop-cart/);
    await first.getByRole('link', { name: 'Create a customer account' }).click();
    await heading(first, 'Create a customer account');
    assert.match(first.url(), /next=shop-cart/);
    await first.getByRole('link', { name: 'Sign in', exact: true }).click();
    await heading(first, 'Sign in to StockFlow');
    assert.match(first.url(), /next=shop-cart/);
    assert.equal(await first.getByText('demo@stockflow.example').count(), 0);
    assert.equal(await button(first, 'Fill demo credentials').count(), 0);

    await first.setViewportSize({ width: 1440, height: 1000 });
    await goto(first, 'register');
    await heading(first, 'Create a customer account');
    await first.screenshot({ path: 'screenshots/register-desktop.png', fullPage: true });

    await register(
      first,
      'First Shopper',
      'first@example.test',
      'Different123!'
    );
    await text(first, 'The passwords do not match.');
    await register(first, 'Fake Admin', 'DEMO@STOCKFLOW.EXAMPLE');
    await text(first, 'That email is already in use.');
    await register(first, 'First Shopper', 'First@Example.Test');
    await heading(first, 'Shop products');
    await first.locator('.shop-product-photo img').evaluateAll(async (images) => {
      for (const image of images) image.loading = 'eager';
      await Promise.all(images.map((image) => image.decode()));
    });
    await first.screenshot({ path: 'screenshots/storefront-desktop.png', fullPage: true });
    await first.setViewportSize({ width: 390, height: 844 });
    await goto(first, 'dashboard');
    await heading(first, 'Shop products');
    assert.match(first.url(), /shop\.html$/);
    await input(first, 'sort').selectOption('price-desc');
    await first.reload();
    assert.equal(await input(first, 'sort').inputValue(), 'price-desc');
    const prices = await first.locator('.shop-product-info strong').allTextContents();
    const amounts = prices.map((price) => Number(price.replace(/[^\d.]/g, '')));
    assert.ok(amounts.length > 1 && amounts.every((value, index) => !index || amounts[index - 1] >= value));
    await button(first, 'Clear filters').click();
    assert.equal(await input(first, 'sort').inputValue(), '');
    await input(first, 'category').selectOption('cat0');
    await input(first, 'availability').selectOption('in-stock');
    await input(first, 'query').fill('Orbit');
    await text(first, '1 product');
    await first
      .getByRole('link', { name: 'Orbit Bluetooth Speaker', exact: true })
      .click();
    await heading(first, 'Orbit Bluetooth Speaker');
    await button(first, 'Add to cart').click();
    await first.getByRole('link', { name: 'View cart', exact: true }).click();
    await heading(first, 'Shopping cart');
    assert.equal(await button(first, 'Place order').isEnabled(), true);

    const second = await open(context);
    await register(second, 'Duplicate Customer', 'FIRST@EXAMPLE.TEST');
    await text(second, 'That email is already in use.');
    await register(second, 'Second Shopper', 'second@example.test');
    await heading(second, 'Shop products');
    await goto(second, 'shop-profile');
    await input(second, 'name').fill('Second Shopper Updated');
    await input(second, 'phone').fill('555-0101');
    await button(second, 'Save profile').click();
    await text(second, 'Profile saved.');
    await second.goto(base + '/pages/shop-product.html?id=prd5');
    await button(second, 'Add to cart').click();
    await second.getByRole('link', { name: 'View cart', exact: true }).click();
    await button(second, '+').click();
    assert.equal(await second.locator(':focus').textContent(), '+');
    await button(second, '-').count();
    await button(second, '+').click();
    await button(second, '+').click();
    await button(second, 'Place order').click();
    await second.getByRole('heading', { name: /^Order SF-/ }).waitFor();
    await button(second, 'Print invoice').waitFor();
    const orderUrl = second.url();
    const state = await records(second);
    assert.equal(
      state.products.find((product) => product.id === 'prd5').quantity,
      0
    );
    assert.equal(state.orders[0].customer.name, 'Second Shopper Updated');
    assert.equal(state.orders[0].lines[0].quantity, 4);
    assert.equal(state.accounts.length, 2);
    assert.equal(
      JSON.stringify(state.accounts).includes('SampleShop123!'),
      false
    );
    assert.equal(state.accounts[0].digest.length, 64);

    await button(first, 'Place order').click();
    await text(first, 'Insufficient stock');
    assert.equal((await records(first)).orders.length, state.orders.length);
    await goto(first, 'shop-orders');
    await text(first, 'You have no orders yet.');
    await first.goto(orderUrl);
    await heading(first, 'Order unavailable');
    await goto(second, 'shop-orders');
    await text(second, state.orders[0].number);
    await button(second, 'Sign out').click();
    await heading(second, 'Sign in to StockFlow');
    await second.goto(orderUrl);
    await heading(second, 'Sign in to StockFlow');
    await input(second, 'email').fill('SECOND@example.test');
    await input(second, 'password').fill('SampleShop123!');
    await button(second, 'Sign in').click();
    await second.getByRole('heading', { name: /^Order SF-/ }).waitFor();
    assert.equal(second.url(), orderUrl);

    const admin = await open(context);
    await login(admin);
    await goto(admin, 'shop');
    await heading(admin, 'Overview');
    await goto(admin, 'orders');
    await text(admin, state.orders[0].number);
  }));

test('all application routes fit the five target widths in both themes', () =>
  scenario(async (context) => {
    const widths = [320, 390, 768, 1024, 1440];
    const modes = ['light', 'dark'];
    const visualReview = process.env.STOCKFLOW_VISUAL_QA;
    if (visualReview) await mkdir(visualReview, { recursive: true });
    const verify = async (page, path, openRoute) => {
      await openRoute();
      await page.locator('#content h1').waitFor();
      await page.evaluate(() => document.fonts.ready);
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        assert.equal(scrollWidth, width, `${path} at ${width}px in ${await page.locator('html').getAttribute('data-theme')}`);
      }
    };
    const publicPage = await open(context);
    const admin = await open(context);
    const shopper = await open(context);
    await login(admin);
    await register(shopper, 'Layout Shopper', 'layout@example.test');
    await heading(shopper, 'Shop products');
    await shopper.goto(base + '/pages/shop-product.html?id=prd5');
    await button(shopper, 'Add to cart').click();
    await goto(shopper, 'shop-cart');
    await button(shopper, 'Place order').click();
    await shopper.getByRole('heading', { name: /^Order SF-/ }).waitFor();
    const orderUrl = shopper.url();
    const routes = [
      [publicPage, '/'],
      ...['login', 'register'].map((route) => [publicPage, `/pages/${route}.html`]),
      ...['dashboard', 'products', 'inventory', 'categories', 'suppliers', 'customers', 'sales', 'orders', 'invoices', 'analytics', 'reports', 'countries', 'tasks', 'practice', 'settings', 'profile']
        .map((route) => [admin, `/pages/${route}.html`]),
      ...['shop', 'shop-product', 'shop-cart', 'shop-orders', 'shop-order', 'shop-profile']
        .map((route) => [shopper, `/pages/${route}.html`])
    ];

    for (const mode of modes) {
      await publicPage.goto(base);
      if (mode === 'dark') await button(publicPage, 'Switch to dark mode').click();
      await publicPage.waitForSelector(`html[data-theme=${mode}]`, { state: 'attached' });
      for (const [page, path] of routes) {
        const url = path.endsWith('/shop-order.html')
          ? orderUrl
          : base + path + (path.endsWith('/shop-product.html') ? '?id=prd5' : '');
        await verify(page, path, () => page.goto(url));
        assert.equal(await page.locator('html').getAttribute('data-theme'), mode);
        await page.locator('[data-brand] .sf-mark svg').first().waitFor();
        if (visualReview) {
          const route = path.split('/').pop().replace('.html', '') || 'home';
          await page.screenshot({ path: join(visualReview, mode + '-' + route + '.png') });
        }
      }
    }
  }));
