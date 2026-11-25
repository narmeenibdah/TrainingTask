export const escape = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        char
      ]
  );
export const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD'
}).format;
export const integer = new Intl.NumberFormat('en-US').format;
export const date = (value) =>
  new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(new Date(value));
export const uid = () => globalThis.crypto.randomUUID();
export const stock = (product) =>
  product.quantity === 0
    ? 'Out of stock'
    : product.quantity <= product.reorder
      ? 'Low stock'
      : 'In stock';
export const matches = (value, query) =>
  String(value ?? '')
    .toLowerCase()
    .includes(query.trim().toLowerCase());
export const currency = (value) =>
  Math.round((value + Number.EPSILON) * 100) / 100;
export const byNewest = (a, b) => b.createdAt.localeCompare(a.createdAt);
export const dateInput = (value = new Date()) =>
  [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, '0'),
    String(value.getDate()).padStart(2, '0')
  ].join('-');
export function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = Object.assign(document.createElement('a'), {
    href: url,
    download: filename
  });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function csv(rows) {
  return rows
    .map((row) =>
      row
        .map((value) => {
          let cell = String(value ?? '');
          if (typeof value === 'string' && /^[\s]*[=+@-]/.test(cell))
            cell = "'" + cell;
          return '"' + cell.replaceAll('"', '""') + '"';
        })
        .join(',')
    )
    .join('\r\n');
}
