import { currencySymbol } from './ui.js';
import { escape, icon, empty } from './ui.js';

const compactNumber = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
const width = 600;
const height = 160;
const tones = ['berry', 'rose', 'pink', 'plum', 'mauve'];

export function metricCards(metrics) {
  return `<dl class="analytics-metrics">${metrics.map(({ label, value, glyph, note, change }) => {
    const difference = change ? change.current - change.previous : 0;
    const points = change?.mode === 'points';
    const amount = points ? difference : change?.previous ? difference / change.previous * 100 : 0;
    const tone = difference > 0 ? 'up' : difference < 0 ? 'down' : 'flat';
    const labelText = change?.previous === 0 && difference > 0 && !points
      ? 'No prior activity'
      : (amount > 0 ? '+' : amount < 0 ? '−' : '') + percent.format(Math.abs(amount)) + (points ? ' pp' : '%');
    return `<div class="dash-stat analytics-metric">
      <dt><span class="dash-icon-tile">${icon(glyph, 'size-4')}</span><span>${escape(label)}</span></dt>
      <dd><span class="analytics-value">${escape(value)}</span>
        ${change ? `<span class="analytics-comparison"><span class="analytics-delta ${tone}">${labelText}</span><span>vs. ${escape(change.period ?? 'prior period')}</span></span>` : ''}
        <small class="dash-muted mt-1 block text-xs font-normal tracking-normal">${escape(note)}</small>
      </dd>
    </div>`;
  }).join('')}</dl>`;
}

function card(title, description, content, legend = '') {
  return `<section class="dash-panel analytics-card">
    <div class="analytics-card-head"><div><h2>${escape(title)}</h2><p>${escape(description)}</p></div>${legend}</div>
    ${content}
  </section>`;
}

function dataDetails(data, format) {
  return `<details class="analytics-data"><summary>View chart data</summary>
    <ul>${data.map(([label, value]) => `<li><span>${escape(label)}</span><strong>${escape(format(value))}</strong></li>`).join('')}</ul>
  </details>`;
}

function hitButton(label, value, index, extra = '') {
  const text = label + ': ' + value;
  return `type="button" data-chart-point="${index}" data-chart-value="${escape(text)}" aria-label="${escape(text)}" aria-pressed="false" ${extra}`;
}

function scale(maximum) {
  const raw = Math.max(1, maximum / 4);
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * magnitude).find((number) => number >= raw && Number.isInteger(number));
  const ticks = Math.max(1, Math.ceil(maximum / step));
  return { step, ticks, ceiling: step * ticks };
}

function position(index, count) {
  return (index + 0.5) / count * width;
}

function smoothLine(points) {
  return points.reduce((path, [x, y], index) => {
    if (!index) return `M ${x} ${y}`;
    const [lastX, lastY] = points[index - 1];
    const midpoint = (lastX + x) / 2;
    return path + ` C ${midpoint} ${lastY}, ${midpoint} ${y}, ${x} ${y}`;
  }, '');
}

export function trendChart(title, data, options) {
  const { type = 'line', description, label, currency = false, format = String } = options;
  const { step, ticks, ceiling } = scale(Math.max(...data.map(([, value]) => value), 0));
  const yAxis = Array.from({ length: ticks + 1 }, (_, index) => (ticks - index) * step);
  const points = data.map(([, value], index) => [position(index, data.length), height * (1 - value / ceiling)]);
  const line = smoothLine(points);
  const area = points.length ? `${line} L ${points.at(-1)[0]} ${height} H ${points[0][0]} Z` : '';
  const barWidth = Math.min(54, width / data.length * 0.5);
  const grid = yAxis.map((_, index) => {
    const y = height * index / ticks;
    return `<line class="analytics-gridline" x1="0" x2="${width}" y1="${y}" y2="${y}"/>`;
  }).join('');
  const marks = type === 'bars'
    ? points.map(([x, y], i) => y < height ? `<rect data-chart-mark="${i}" class="analytics-bar" x="${x - barWidth / 2}" y="${y}" width="${barWidth}" height="${height - y}" rx="5"/>` : '').join('')
    : `${type === 'area' ? `<path class="analytics-area" d="${area}"/>` : ''}<path class="analytics-line" d="${line}"/>`;
  const tickIndexes = new Set([0, Math.round((data.length - 1) / 3), Math.round((data.length - 1) * 2 / 3), data.length - 1]);
  return card(title, description, `<figure class="analytics-figure" data-chart>
    <div class="analytics-plot-grid">
      <div class="analytics-y-axis" aria-hidden="true">${yAxis.map((value) => `<span>${currency ? currencySymbol() : ''}${compactNumber.format(value)}</span>`).join('')}</div>
      <div class="analytics-plot">
        <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">${grid}${marks}</svg>
        ${data.map(([date, value], index) => {
          const [x, y] = points[index];
          return `<button class="analytics-point ${type === 'bars' ? 'is-bar' : ''}" ${hitButton(date, format(value), index)}
            style="--point-x:${x / width * 100}%;--point-y:${y / height * 100}%;--point-width:${100 / data.length}%"><span aria-hidden="true"></span></button>`;
        }).join('')}
        <div class="analytics-tooltip" data-chart-tip aria-hidden="true" hidden></div>
      </div>
      <div class="analytics-x-axis" aria-hidden="true">${data.map(([date], index) => tickIndexes.has(index)
        ? `<span style="--tick-x:${position(index, data.length) / width * 100}%">${escape(date.split(' – ')[0])}</span>` : '').join('')}</div>
    </div>
    <p class="analytics-selection sr-only" data-chart-selection aria-live="polite"></p>
    ${dataDetails(data, format)}
  </figure>`, `<span class="analytics-key"><i></i>${escape(label)}</span>`);
}

export function donutChart(title, description, data) {
  const total = data.reduce((sum, [, count]) => sum + count, 0);
  const hint = total ? 'Select a status for details.' : 'No appointments in this period.';
  let offset = 0;
  const slices = data.map(([, count], index) => {
    if (!count) return '';
    const ratio = count / total * 100;
    const gap = ratio === 100 ? 0 : Math.min(1.15, ratio * 0.24);
    const slice = `<circle class="analytics-slice tone-${tones[index % tones.length]}" data-chart-segment="${index}" data-chart-mark="${index}" cx="64" cy="64" r="51" pathLength="100"
      stroke-dasharray="${ratio - gap} ${100 - ratio + gap}" stroke-dashoffset="${-offset - gap / 2}"/>`;
    offset += ratio;
    return slice;
  }).join('');
  return card(title, description, `<figure class="analytics-distribution" data-chart>
    <div class="analytics-donut">
      <svg viewBox="0 0 128 128" aria-hidden="true"><circle class="analytics-track" cx="64" cy="64" r="51"/><g transform="rotate(-90 64 64)">${slices}</g></svg>
      <div class="analytics-donut-total" aria-hidden="true"><strong>${total}</strong><span>Total</span></div>
      <div class="analytics-tooltip analytics-donut-tooltip" data-chart-tip aria-hidden="true" hidden></div>
    </div>
    <ul class="analytics-donut-legend">${data.map(([label, count], index) => {
      const share = total ? count / total * 100 : 0;
      return `<li><button class="analytics-legend-item" ${hitButton(label, `${count} (${percent.format(share)}%)`, index)}>
        <span class="analytics-swatch tone-${tones[index % tones.length]}"></span><span>${escape(label)}</span><strong>${count}</strong><small>${percent.format(share)}%</small></button></li>`;
    }).join('')}</ul>
    <p class="analytics-selection" data-chart-selection="${hint}" aria-live="polite">${hint}</p>
  </figure>`);
}

export function rankChart(title, description, data, format = String) {
  if (!data.length) return card(title, description, empty('No activity for this date range.'));
  const maximum = Math.max(1, ...data.map(([, value]) => value));
  return card(title, description, `<figure class="analytics-ranking" data-chart>
    <ol>${data.map(([label, value], index) => `<li><button class="analytics-rank-item" ${hitButton(label, format(value), index)}>
      <span class="analytics-rank-label">${escape(label)}</span><strong>${escape(format(value))}</strong>
      <svg viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true"><rect class="analytics-rank-track" x="0" y="0" width="100" height="4"/><rect class="analytics-rank-fill" x="0" y="0" width="${value / maximum * 100}" height="4"/></svg>
    </button></li>`).join('')}</ol>
    <p class="analytics-selection" data-chart-selection="Select a row for details." aria-live="polite">Select a row for details.</p>
  </figure>`);
}
