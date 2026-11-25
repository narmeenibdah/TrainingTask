import { currency, uid } from '../utils/format.js';

export function priceCart(lines, discountRate, taxRate) {
  for (const rate of [discountRate, taxRate]) {
    if (!Number.isFinite(rate) || rate < 0 || rate > 100)
      throw new Error('Discount and tax must be between 0% and 100%.');
  }
  if (!lines.length) throw new Error('Add at least one item to the cart.');
  const subtotal = currency(
    lines.reduce((sum, { price, quantity }) => {
      if (
        !Number.isFinite(price) ||
        price < 0 ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1
      )
        throw new Error(
          'Every item needs a valid price and positive whole quantity.'
        );
      return sum + currency(price * quantity);
    }, 0)
  );
  if (!Number.isSafeInteger(Math.round(subtotal * 100)))
    throw new Error('The subtotal exceeds the supported amount.');
  const discount = currency((subtotal * discountRate) / 100);
  const tax = currency(((subtotal - discount) * taxRate) / 100);
  return {
    subtotal,
    discount,
    tax,
    total: currency(subtotal - discount + tax)
  };
}
export function activity(data, message) {
  data.activity.unshift({
    id: uid(),
    message,
    createdAt: new Date().toISOString()
  });
}
export function movement(data, productId, type, quantity, note = '') {
  const product = data.products.find((item) => item.id === productId);
  if (!product) throw new Error('Product no longer exists.');
  if (
    ![
      'Stock in',
      'Stock out',
      'Adjustment',
      'Sale',
      'Order cancellation'
    ].includes(type) ||
    !Number.isSafeInteger(quantity) ||
    quantity < 0 ||
    (!quantity && type !== 'Adjustment')
  )
    throw new Error('Enter a valid whole quantity.');
  let delta = quantity;
  switch (type) {
    case 'Adjustment':
      delta = quantity - product.quantity;
      break;
    case 'Stock out':
    case 'Sale':
      delta = -quantity;
      break;
  }
  const balance = product.quantity + delta;
  if (balance < 0 || !Number.isSafeInteger(balance))
    throw new Error('This movement would put stock outside its allowed range.');
  product.quantity = balance;
  data.movements.unshift({
    id: uid(),
    productId,
    productName: product.name,
    type,
    delta,
    balance,
    note,
    createdAt: new Date().toISOString()
  });
  return balance;
}
// Validate the entire cart before recording the order and deducting stock.
export function sell(data, cart, customerId, discountRate) {
  const customer = data.customers.find((item) => item.id === customerId);
  if (customerId && !customer) throw new Error('Select an available customer.');
  if (new Set(cart.map((line) => line.id)).size !== cart.length)
    throw new Error('Consolidate duplicate cart lines.');
  const lines = cart.map(({ id, quantity }) => {
    const product = data.products.find(
      (item) => item.id === id && item.status === 'Active'
    );
    if (!product || quantity > product.quantity)
      throw new Error(
        'Insufficient stock for ' +
          (product?.name ?? 'an unavailable product') +
          '.'
      );
    const { name, sku, price, cost } = product;
    return { productId: id, name, sku, price, cost, quantity };
  });
  const totals = priceCart(lines, discountRate, data.preferences.taxRate);
  const nextNumber =
    data.orders.reduce(
      (max, order) => Math.max(max, Number(order.number.slice(3))),
      2400
    ) + 1;
  const number = 'SF-' + nextNumber;
  const order = {
    id: uid(),
    number,
    customerId,
    customer: customer
      ? { ...customer }
      : { name: 'Walk-in customer', email: '', phone: '' },
    lines,
    ...totals,
    status: 'Processing',
    payment: 'Simulated paid',
    createdAt: new Date().toISOString()
  };
  lines.forEach((line) =>
    movement(data, line.productId, 'Sale', line.quantity, number)
  );
  data.orders.unshift(order);
  activity(data, 'Created order ' + number);
  return order;
}
// Cancelling a processing order returns its items to stock once.
export function changeOrder(data, id, status) {
  const order = data.orders.find((item) => item.id === id);
  if (
    !order ||
    order.status !== 'Processing' ||
    !['Completed', 'Cancelled'].includes(status)
  )
    throw new Error('Only processing orders can be completed or cancelled.');
  if (status === 'Cancelled') {
    for (const line of order.lines) {
      const product = data.products.find((p) => p.id === line.productId);
      if (!product || !Number.isSafeInteger(product.quantity + line.quantity))
        throw new Error('Stock cannot be restored for ' + line.name + '.');
    }
    order.lines.forEach((line) =>
      movement(
        data,
        line.productId,
        'Order cancellation',
        line.quantity,
        order.number
      )
    );
    order.payment = 'Simulated refund';
  }
  order.status = status;
  activity(data, order.number + ' marked ' + status.toLowerCase());
}
export function saveRecord(data, group, record, id) {
  if (!String(record.name ?? '').trim()) throw new Error('Name is required.');
  const original = id ? data[group].find((row) => row.id === id) : null;
  if (id && !original) throw new Error('This record was removed.');
  if (group === 'products') {
    record.sku = record.sku.trim().toUpperCase();
    if (!record.sku) throw new Error('SKU is required.');
    if (
      data.products.some(
        (p) => p.id !== id && p.sku.toUpperCase() === record.sku
      )
    )
      throw new Error('That SKU is already in use.');
    if (
      !data.categories.some((row) => row.id === record.categoryId) ||
      !data.suppliers.some((row) => row.id === record.supplierId)
    )
      throw new Error('Select an existing category and supplier.');
  }
  const saved = { ...original, ...record, id: id || uid() };
  if (group === 'products') {
    const target = saved.quantity;
    saved.createdAt = original?.createdAt ?? new Date().toISOString();
    saved.quantity = original?.quantity ?? 0;
    if (original) Object.assign(original, saved);
    else data.products.unshift(saved);
    if (target !== saved.quantity)
      movement(
        data,
        saved.id,
        'Adjustment',
        target,
        id ? 'Product edit' : 'Opening stock'
      );
  } else if (original) Object.assign(original, saved);
  else data[group].unshift(saved);
  activity(data, (id ? 'Updated ' : 'Added ') + saved.name);
  return saved;
}
export function deleteRecord(data, group, id) {
  const row = data[group].find((item) => item.id === id);
  if (!row) throw new Error('This record was already removed.');
  const refs = { categories: 'categoryId', suppliers: 'supplierId' };
  if (
    refs[group] &&
    data.products.some((product) => product[refs[group]] === id)
  )
    throw new Error(
      'Reassign the linked products before deleting this record.'
    );
  if (
    group === 'products' &&
    data.orders.some(
      (order) =>
        order.status === 'Processing' &&
        order.lines.some((line) => line.productId === id)
    )
  )
    throw new Error(
      'Resolve processing orders for this product before deleting it.'
    );
  if (group === 'customers') {
    data.orders
      .filter((order) => order.customerId === id)
      .forEach((order) => {
        order.customerId = '';
      });
    if (data.accounts) {
      data.accounts = data.accounts.filter((account) => account.id !== id);
    }
  }
  data[group] = data[group].filter((item) => item.id !== id);
  activity(data, 'Deleted ' + row.name);
}
