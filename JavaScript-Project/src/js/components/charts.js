import { escape as e, money, integer } from '../utils/format.js';
import { empty } from './ui.js';
export function trendChart(series, key = 'revenue', bars = false) {
  if (!series.length)
    return empty('Select a date range to display chart data.');
  const width = 680,
    left = 64,
    right = 24,
    top = 18,
    bottom = 209;
  const rawMax = Math.max(1, ...series.map((row) => row[key]));
  const scale = 10 ** Math.floor(Math.log10(rawMax));
  const step = (Math.ceil(rawMax / ((4 * scale) / 5)) * scale) / 5;
  const max = step * 4;
  const stride = (width - left - right) / series.length;
  const points = series.map((row, i) => ({
    ...row,
    x: left + stride * (i + 0.5),
    y: bottom - (row[key] / max) * (bottom - top)
  }));
  const segments = points
    .map(({ x, y }, i) => (i ? 'L' : 'M') + x + ',' + y)
    .join(' ');
  const grid = Array.from({ length: 5 }, (_, i) => {
    const y = top + ((bottom - top) * i) / 4;
    const amount = max - step * i;
    const label =
      key === 'revenue'
        ? '$' +
          (amount >= 1000
            ? Number((amount / 1000).toFixed(1)) + 'k'
            : Number(amount.toFixed(2)))
        : Number(amount.toFixed(1));
    return `<line x1="${left}" x2="${width - right}" y1="${y}" y2="${y}" class="gridline"/><text x="${left - 12}" y="${y + 4}" text-anchor="end">${label}</text>`;
  }).join('');
  const details = points
    .map(
      ({ label, ...row }) =>
        `<li>${e(row.key)}: ${key === 'revenue' ? money(row[key]) : integer(row[key])}</li>`
    )
    .join('');
  return `<div class="chart-scroll"><svg class="trend-chart" viewBox="0 0 ${width} 242" aria-hidden="true">${grid}
  ${bars ? points.map(({ x, y }) => `<rect x="${x - stride * 0.26}" y="${y}" width="${stride * 0.52}" height="${bottom - y}" rx="4" fill="var(--sf-accent)"/>`).join('') : `<path d="${segments}L${points.at(-1).x},${bottom} L${points[0].x},${bottom}Z" fill="var(--sf-active)"/><path d="${segments}" fill="none" stroke="var(--sf-accent)" stroke-width="3.2"/>${points.map(({ x, y, label, ...row }) => `<circle cx="${x}" cy="${y}" r="4.6" fill="var(--sf-surface)" stroke="var(--sf-accent)" stroke-width="2.3"><title>${e(label)} ${money(row[key])}</title></circle>`).join('')}`}
  ${points.map(({ x, label }, i) => (i % Math.ceil(points.length / 12) === 0 ? `<text x="${x}" y="233" text-anchor="middle">${e(label)}</text>` : '')).join('')}</svg></div><details class="chart-details"><summary>View chart data</summary><ul>${details}</ul></details>`;
}
export function categoryBreakdown(data) {
  const rows = data.categories
    .map(({ id, name }) => ({
      name,
      count: data.products
        .filter((p) => p.categoryId === id)
        .reduce((sum, p) => sum + p.quantity, 0)
    }))
    .filter((row) => row.count)
    .sort((a, b) => b.count - a.count);
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  if (!total) return empty('No stock currently available.');
  return `<div class="category-breakdown">
    <p><strong>${integer(total)}</strong> total units</p>
    <ul>
      ${rows
        .map(
          ({ name, count }) => `<li>
        <div><span>${e(name)}</span><strong>${integer(count)}</strong></div>
        <meter aria-label="${e(name)} share of inventory" min="0" max="${total}" value="${count}"></meter>
      </li>`
        )
        .join('')}
    </ul>
  </div>`;
}
