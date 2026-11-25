import { catalog } from './catalog.js';

export function seed(now = new Date()) {
  const date = (monthOffset, day) =>
    new Date(
      now.getFullYear(),
      now.getMonth() + monthOffset,
      day,
      12
    ).toISOString();
  const categories = [
    'Electronics',
    'Workspace',
    'Kitchen',
    'Outdoors',
    'Fitness'
  ].map((name, i) => ({
    id: 'cat' + i,
    name,
    description: name + ' essentials'
  }));
  const suppliers = [
    ['Northline Distribution', 'Canada'],
    ['Morrow Supply Co.', 'United Kingdom'],
    ['Juniper Merchandising', 'Germany'],
    ['Westward Trade', 'United States'],
    ['Alto Goods', 'Netherlands']
  ].map(([name, country], i) => ({
    id: 'sup' + i,
    name,
    country,
    email: 'sales' + i + '@example.com',
    phone: '555-010' + i
  }));
  const customers = [
    'Avery Morgan',
    'Samira Haddad',
    'Jordan Chen',
    'Noah Ellis',
    'Maya Patel',
    'Alex Rivera',
    'Leila Mansour',
    'Morgan Brooks',
    'Taylor Lin',
    'Amir Nasser',
    'Riley Flores',
    'Jamie Kim'
  ].map((name, i) => ({
    id: 'cus' + i,
    name,
    email: name.toLowerCase().replace(' ', '.') + '@example.com',
    phone: '555-012' + String(i).padStart(2, '0'),
    company: i % 2 ? 'Independent' : 'Studio ' + name.split(' ')[1]
  }));
  const products = catalog.map(
    ([name, category, price, cost, quantity, reorder], i) => ({
      id: 'prd' + i,
      name,
      sku: 'SF-' + String(1001 + i),
      categoryId: 'cat' + category,
      supplierId: 'sup' + category,
      price,
      cost,
      quantity,
      reorder,
      description: name + ' from the StockFlow demo catalog.',
      image: 'demo:prd' + i,
      status: 'Active',
      createdAt: date(-8, 4)
    })
  );
  const monthlyVolume = [10, 8, 13, 15, 14, 12];
  const orderOffsets = monthlyVolume.flatMap((count, month) =>
    Array.from({ length: count }, (_, day) => ({ month, day: 2 + day * 2 }))
  );
  const orders = orderOffsets.map(({ month, day }, i) => {
    const lines = [products[(i * 7) % 30], products[(i * 7 + 3) % 30]].map(
      (product, j) => ({
        productId: product.id,
        name: product.name,
        sku: product.sku,
        cost: product.cost,
        price: product.price,
        quantity: 1 + ((i + j) % 5)
      })
    );
    const subtotal = lines.reduce(
      (sum, line) => sum + line.price * line.quantity,
      0
    );
    const tax = Math.round(subtotal * 8) / 100;
    const customer = customers[i % customers.length];
    return {
      id: 'ord' + i,
      number: 'SF-' + (2401 + i),
      customerId: customer.id,
      customer: { ...customer },
      lines,
      subtotal,
      tax,
      discount: 0,
      total: subtotal + tax,
      status: i % 4 === 0 ? 'Processing' : 'Completed',
      payment: 'Simulated paid',
      createdAt: date(
        month - 5,
        Math.min(day, month === 5 ? now.getDate() : 27)
      )
    };
  });
  // Opening stock includes units sold before the current balance.
  const sold = new Map();
  orders.forEach((order) =>
    order.lines.forEach((line) => {
      sold.set(line.productId, (sold.get(line.productId) ?? 0) + line.quantity);
    })
  );
  const balances = new Map(
    products.map((product) => [
      product.id,
      product.quantity + (sold.get(product.id) ?? 0)
    ])
  );
  const movements = products.map((product, i) => ({
    id: 'mov' + i,
    productId: product.id,
    productName: product.name,
    type: 'Opening balance',
    delta: balances.get(product.id),
    balance: balances.get(product.id),
    note: 'Demo inventory',
    createdAt: date(-8, 4)
  }));
  orders.forEach((order) =>
    order.lines.forEach((line, i) => {
      const balance = balances.get(line.productId) - line.quantity;
      balances.set(line.productId, balance);
      movements.push({
        id: order.id + '-sale-' + i,
        productId: line.productId,
        productName: line.name,
        type: 'Sale',
        delta: -line.quantity,
        balance,
        note: order.number,
        createdAt: order.createdAt
      });
    })
  );
  return {
    version: 1,
    categories,
    suppliers,
    customers,
    products,
    orders,
    movements,
    tasks: [
      {
        id: 't1',
        name: 'Review items below reorder level',
        priority: 'High',
        completed: false
      },
      {
        id: 't2',
        name: 'Send the monthly inventory report',
        priority: 'Medium',
        completed: false
      },
      {
        id: 't3',
        name: 'Confirm supplier contact details',
        priority: 'Low',
        completed: true
      }
    ],
    activity: [],
    preferences: { theme: 'light', taxRate: 8 },
    profile: {
      name: 'Alex Morgan',
      email: 'demo@stockflow.example',
      role: 'Operations manager'
    }
  };
}
