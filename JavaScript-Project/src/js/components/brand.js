const mark = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4 8 8-4 8 4-8 4-8-4zm0 4 8 4 8-4M4 16l8 4 8-4"/></svg>';

export function renderBrand(root) {
  for (const link of root.querySelectorAll('[data-brand]')) {
    link.innerHTML = '<span class="sf-mark" aria-hidden="true">' + mark + '</span><span>StockFlow</span>';
  }
}
