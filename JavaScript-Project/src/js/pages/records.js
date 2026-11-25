import { read, update } from '../storage/store.js';
import { saveImage, removeImage, validateImage } from '../storage/images.js';
import { saveRecord, deleteRecord } from '../core/operations.js';
import { activeOrders } from '../core/metrics.js';
import {
  escape as e,
  money,
  stock,
  matches,
  date,
  byNewest
} from '../utils/format.js';
import {
  button,
  badge,
  field,
  select,
  option,
  table,
  pager,
  showDialog,
  confirm,
  notify,
  onActions,
  filterForm,
  actionGroup
} from '../components/ui.js';
import { productImage, hydrateImages } from '../components/product-image.js';

const recordNames = {
  products: 'product',
  categories: 'category',
  suppliers: 'supplier',
  customers: 'customer'
};
const options = (items, all) => [
  option('', all),
  ...items.map((row) => option(row.id, row.name))
];
const storedImage = (id) => id?.startsWith('img:');
const linkedProducts = (data, group, id) =>
  data.products.filter(
    (product) =>
      product[group === 'suppliers' ? 'supplierId' : 'categoryId'] === id
  );
const customerOrders = (data, id) =>
  data.orders.filter((order) => order.customerId === id);

function productFields(data, row) {
  return `<div class="form-grid">${field('name', 'Product name', row.name, 'text', 'required maxlength="90"')}${field('sku', 'SKU', row.sku, 'text', 'required maxlength="32"')}
  ${select('categoryId', 'Category', options(data.categories, 'Select a category'))}${select('supplierId', 'Supplier', options(data.suppliers, 'Select a supplier'))}
  ${field('cost', 'Cost price', row.cost, 'number', 'required min="0" step=".01"')}${field('price', 'Selling price', row.price, 'number', 'required min="0" step=".01"')}
  ${field('quantity', 'Quantity', row.quantity, 'number', 'required min="0" step="1"')}${field('reorder', 'Reorder level', row.reorder, 'number', 'required min="0" step="1"')}
  ${select(
    'status',
    'Product status',
    ['Active', 'Archived'].map((x) => option(x))
  )}</div>
  <label>Description<textarea name="description" maxlength="600">${e(row.description)}</textarea></label>
  <div class="image-editor"><div data-preview>${productImage(row, true)}</div><div><label>Product image<input name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif"></label>
  <small>JPEG, PNG, WebP, GIF or AVIF · Up to 5 MB</small><button class="button small" type="button" data-remove-image>Remove image</button></div></div>`;
}
function fieldsFor(group, data, row) {
  if (group === 'products') return productFields(data, row);
  const name = field(
    'name',
    'Name',
    row.name,
    'text',
    'required maxlength="100"'
  );
  if (group === 'categories')
    return (
      name +
      `<label>Description<textarea name="description" maxlength="500">${e(row.description)}</textarea></label>`
    );
  return `<div class="form-grid">${name}${field('email', 'Email', row.email, 'email', 'required maxlength="120"')}
    ${field('phone', 'Phone', row.phone, 'tel', 'required maxlength="40"')}
    ${group === 'suppliers' ? field('country', 'Country', row.country, 'text', 'required maxlength="90"') : field('company', 'Company', row.company, 'text', 'maxlength="90"')}</div>
    ${group === 'suppliers' ? '<p><a class="text-link" href="./countries.html">Look up a country</a></p>' : ''}`;
}
function details(group, row, data) {
  const info = [['Name', row.name]];
  let extra = '';
  if (group === 'products') {
    info.push(
      ['SKU', row.sku],
      ['Category', data.categories.find((x) => x.id === row.categoryId)?.name],
      ['Supplier', data.suppliers.find((x) => x.id === row.supplierId)?.name],
      ['Cost', money(row.cost)],
      ['Price', money(row.price)],
      ['Quantity', row.quantity],
      ['Reorder level', row.reorder],
      ['Stock', stock(row)],
      ['Status', row.status],
      ['Created', date(row.createdAt)],
      ['Description', row.description]
    );
    extra = productImage(row, true);
  } else if (group === 'customers') {
    const orders = customerOrders(data, row.id);
    info.push(
      ['Email', row.email],
      ['Phone', row.phone],
      ['Company', row.company],
      [
        'Total spending',
        money(activeOrders(orders).reduce((sum, o) => sum + o.total, 0))
      ]
    );
    extra =
      '<h3>Purchase history</h3>' +
      table(
        ['Order', 'Date', 'Total', 'Status'],
        [...orders]
          .sort(byNewest)
          .map((o) => [
            e(o.number),
            date(o.createdAt),
            money(o.total),
            badge(o.status)
          ])
      );
  } else {
    if (group === 'suppliers')
      info.push(
        ['Email', row.email],
        ['Phone', row.phone],
        ['Country', row.country]
      );
    else info.push(['Description', row.description]);
    const items = linkedProducts(data, group, row.id);
    info.push(['Products', items.length]);
    extra =
      '<h3>Linked products</h3>' +
      table(
        ['Product', 'SKU', 'Stock'],
        items.map((p) => [e(p.name), e(p.sku), badge(stock(p))])
      );
  }
  hydrateImages(
    showDialog(
      row.name,
      `<dl class="details">${info.map(([label, value]) => `<div><dt>${e(label)}</dt><dd>${e(value || (value === 0 ? 0 : '—'))}</dd></div>`).join('')}</dl>${extra}`
    )
  );
}
export function renderRecords(root, group) {
  const singular = recordNames[group];
  let data = read();
  const isProducts = group === 'products';
  const params = new URLSearchParams(location.search);
  let page = 1,
    view = 'table',
    filters = {};
  const size = 8;
  if (isProducts) {
    root
      .querySelector('[name=category]')
      .insertAdjacentHTML(
        'beforeend',
        data.categories.map((row) => option(row.id, row.name)).join('')
      );
  }
  root.querySelector('[name=query]').value = params.get('q') ?? '';
  const spend = (id) =>
    activeOrders(customerOrders(data, id)).reduce(
      (sum, order) => sum + order.total,
      0
    );
  // Read the latest records, then apply the current filters, sort, and page.
  function render() {
    data = read();
    if (group === 'suppliers') {
      const control = root.querySelector('[name=country]');
      const previous = control.value;
      control.innerHTML = [
        option('', 'All countries'),
        ...[...new Set(data.suppliers.map((row) => row.country))]
          .sort()
          .map((value) => option(value))
      ].join('');
      control.value = [...control.options].some(
        (item) => item.value === previous
      )
        ? previous
        : '';
      filters.country = control.value;
    }
    const query = filters.query ?? '';
    const records = data[group].filter((row) => {
      if (
        ![row.name, row.sku, row.email, row.company, row.description].some(
          (value) => matches(value, query)
        )
      )
        return false;
      if (isProducts)
        return (
          (!filters.category || row.categoryId === filters.category) &&
          (!filters.stock || stock(row) === filters.stock) &&
          (!filters.min || row.price >= Number(filters.min)) &&
          (!filters.max || row.price <= Number(filters.max))
        );
      if (group === 'suppliers')
        return !filters.country || row.country === filters.country;
      if (group === 'categories')
        return (
          !filters.linked ||
          linkedProducts(data, group, row.id).length > 0 ===
            (filters.linked === 'linked')
        );
      return (
        !filters.purchases ||
        activeOrders(customerOrders(data, row.id)).length > 0 ===
          (filters.purchases === 'yes')
      );
    });
    const sorts = {
      name: (a, b) => a.name.localeCompare(b.name),
      reverse: (a, b) => b.name.localeCompare(a.name),
      price: (a, b) => a.price - b.price,
      priceDown: (a, b) => b.price - a.price,
      quantity: (a, b) => a.quantity - b.quantity,
      new: byNewest,
      spend: (a, b) => spend(b.id) - spend(a.id)
    };
    records.sort(sorts[filters.sort] ?? sorts.name);
    page = Math.min(page, Math.max(1, Math.ceil(records.length / size)));
    const rows = records.slice((page - 1) * size, page * size);
    const actions = (row) =>
      actionGroup(
        button('View', 'details', row.id, 'small'),
        button('Edit', 'edit', row.id, 'small'),
        button('Delete', 'delete', row.id, 'small danger')
      );
    const headers = {
      products: [
        'Product',
        'Category',
        'Price',
        'Stock',
        'Availability',
        'Actions'
      ],
      categories: ['Category', 'Description', 'Products', 'Actions'],
      suppliers: ['Supplier', 'Contact', 'Country', 'Products', 'Actions'],
      customers: ['Customer', 'Company', 'Contact', 'Total spending', 'Actions']
    };
    const viewRows = rows.map((row) => {
      if (isProducts)
        return [
          `<div class="product-cell">${productImage(row)}<div><strong>${e(row.name)}</strong><small>${e(row.sku)} · ${e(row.status)}</small></div></div>`,
          e(data.categories.find((c) => c.id === row.categoryId)?.name),
          money(row.price),
          row.quantity,
          badge(stock(row)),
          actions(row)
        ];
      if (group === 'categories')
        return [
          e(row.name),
          e(row.description),
          linkedProducts(data, group, row.id).length,
          actions(row)
        ];
      if (group === 'suppliers')
        return [
          e(row.name),
          `<strong>${e(row.email)}</strong><small class="block">${e(row.phone)}</small>`,
          e(row.country),
          linkedProducts(data, group, row.id).length,
          actions(row)
        ];
      return [
        e(row.name),
        e(row.company),
        `<strong>${e(row.email)}</strong><small class="block">${e(row.phone)}</small>`,
        money(spend(row.id)),
        actions(row)
      ];
    });
    const results = root.querySelector('[data-results]');
    results.innerHTML =
      (view === 'grid' && rows.length
        ? `<div class="product-grid">${rows.map((row) => `<article>${productImage(row, true)}<div><small>${e(row.sku)}</small><h3>${e(row.name)}</h3><p>${money(row.price)} · ${row.quantity} units</p>${badge(stock(row))}${actions(row)}</div></article>`).join('')}</div>`
        : table(headers[group], viewRows)) + pager(records.length, page, size);
    hydrateImages(results);
  }
  function edit(id) {
    const original = data[group].find((row) => row.id === id);
    const row = original ?? {
      quantity: 0,
      reorder: 5,
      status: 'Active',
      country: params.get('country') ?? ''
    };
    let remove = false,
      preview;
    const modal = showDialog(
      (id ? 'Edit ' : 'Add ') + singular,
      fieldsFor(group, data, row),
      async (values) => {
        const payload = Object.fromEntries(values);
        Object.keys(payload).forEach((key) => {
          if (typeof payload[key] === 'string')
            payload[key] = payload[key].trim();
        });
        let newImage;
        if (isProducts) {
          for (const key of ['quantity', 'reorder', 'price', 'cost']) {
            if (!payload[key])
              throw new Error('Provide every price and quantity.');
            payload[key] = Number(payload[key]);
          }
          const file = payload.file;
          delete payload.file;
          if (file?.size) newImage = await saveImage(file);
          if (newImage || remove || !id) payload.image = newImage ?? '';
          if (id && payload.quantity === row.quantity) delete payload.quantity;
        }
        if (
          (group === 'suppliers' || group === 'customers') &&
          (!payload.email ||
            !payload.phone ||
            (group === 'suppliers' && !payload.country))
        )
          throw new Error('Complete all required contact fields.');
        let replacedImage;
        try {
          await update((state) => {
            const current = state[group].find((item) => item.id === id);
            if (
              isProducts &&
              current &&
              payload.quantity !== undefined &&
              current.quantity !== row.quantity
            )
              throw new Error(
                'Stock changed while editing. Reopen the product and try again.'
              );
            if (isProducts && current && 'image' in payload)
              replacedImage = current.image;
            saveRecord(state, group, payload, id);
          });
        } catch (error) {
          if (newImage) await removeImage(newImage).catch(() => {});
          throw error;
        }
        if (
          storedImage(replacedImage) &&
          !read().products.some((p) => p.image === replacedImage)
        )
          await removeImage(replacedImage).catch(() => {});
        render();
        notify(id ? 'Changes saved.' : 'Record created.');
      },
      id ? 'Save changes' : 'Create ' + singular
    );
    if (!isProducts) return;
    for (const name of ['categoryId', 'supplierId', 'status']) {
      const input = modal.querySelector('[name=' + name + ']');
      input.value = row[name] ?? '';
      input.required = true;
    }
    const imageField = modal.querySelector('[name=file]');
    const previewContainer = modal.querySelector('[data-preview]');
    hydrateImages(modal);
    imageField.addEventListener('change', () => {
      URL.revokeObjectURL(preview);
      imageField.setCustomValidity('');
      const file = imageField.files[0];
      if (!file) {
        previewContainer.innerHTML = productImage(remove ? {} : row, true);
        hydrateImages(previewContainer);
        return;
      }
      try {
        validateImage(file);
        preview = URL.createObjectURL(file);
        previewContainer.innerHTML = `<span class="product-image large"><img src="${preview}" alt="Selected image preview"></span>`;
      } catch (error) {
        imageField.setCustomValidity(error.message);
        imageField.reportValidity();
      }
    });
    modal.querySelector('[data-remove-image]').addEventListener('click', () => {
      remove = true;
      imageField.value = '';
      imageField.setCustomValidity('');
      URL.revokeObjectURL(preview);
      previewContainer.innerHTML = productImage({}, true);
    });
    modal.addEventListener(
      'close',
      () => {
        if (preview) URL.revokeObjectURL(preview);
      },
      { once: true }
    );
  }
  onActions(root, {
    new: () => edit(''),
    edit,
    details: (id) => {
      const row = data[group].find((item) => item.id === id);
      if (row) details(group, row, data);
    },
    delete: (id) => {
      const row = data[group].find((r) => r.id === id);
      if (!row) return;
      confirm(
        'Delete ' + singular + '?',
        row.name + ' will be removed from the directory.',
        async () => {
          await update((state) => deleteRecord(state, group, id));
          if (storedImage(row.image))
            await removeImage(row.image).catch(() => {});
          render();
          notify('Record deleted.');
        }
      );
    },
    page: (id, trigger) => {
      page = Number(id);
      render();
      const next = root.querySelector('[data-action=page]:not(:disabled)');
      next?.focus();
    },
    view: (id, target) => {
      view = view === 'table' ? 'grid' : 'table';
      target.textContent = view === 'grid' ? 'Table view' : 'Grid view';
      render();
    }
  });
  filterForm(root, (values) => {
    page = 1;
    filters = values;
    render();
  })();
  if (params.get('action') === 'new') edit('');
}
