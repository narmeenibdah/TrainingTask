export function bindChartInteraction(container) {
  function pointFor(target) {
    const point = target.closest('[data-chart-point]');
    if (point) return point;
    const segment = target.closest('[data-chart-segment]');
    return segment?.closest('[data-chart]')?.querySelector('[data-chart-point="' + segment.dataset.chartSegment + '"]');
  }

  function show(figure, point, announce = false) {
    const selection = figure.querySelector('[data-chart-selection]');
    const tooltip = figure.querySelector('[data-chart-tip]');
    const active = point?.dataset.chartPoint;
    for (const mark of figure.querySelectorAll('[data-chart-mark]')) {
      mark.classList.toggle('is-active', mark.dataset.chartMark === active);
    }
    if (tooltip) {
      tooltip.hidden = !point;
      if (point) {
        tooltip.textContent = point.dataset.chartValue;
        tooltip.style.setProperty('--tip-x', point.style.getPropertyValue('--point-x'));
        tooltip.style.setProperty('--tip-y', point.style.getPropertyValue('--point-y'));
      }
    }
    if (point && (announce || !selection.classList.contains('sr-only'))) selection.textContent = point.dataset.chartValue;
    if (!point) selection.textContent = selection.dataset.chartSelection;
  }

  function restore(figure) {
    show(figure, figure.querySelector('[aria-pressed="true"]') ?? figure.querySelector(':focus[data-chart-point]'));
  }

  container.addEventListener('pointerover', (event) => {
    const point = pointFor(event.target);
    if (point) show(point.closest('[data-chart]'), point);
  });
  container.addEventListener('pointerout', (event) => {
    const point = pointFor(event.target);
    const figure = point?.closest('[data-chart]');
    const next = event.relatedTarget instanceof Element ? pointFor(event.relatedTarget) : null;
    if (figure && next?.closest('[data-chart]') !== figure) restore(figure);
  });
  container.addEventListener('focusin', (event) => {
    const point = pointFor(event.target);
    if (point) show(point.closest('[data-chart]'), point);
  });
  container.addEventListener('focusout', (event) => {
    const figure = event.target.closest('[data-chart]');
    const next = event.relatedTarget instanceof Element ? pointFor(event.relatedTarget) : null;
    if (figure && next?.closest('[data-chart]') !== figure) restore(figure);
  });
  container.addEventListener('click', (event) => {
    const point = pointFor(event.target);
    if (!point) return;
    const figure = point.closest('[data-chart]');
    for (const button of figure.querySelectorAll('[data-chart-point]')) button.setAttribute('aria-pressed', String(button === point));
    show(figure, point, true);
  });
  container.addEventListener('keydown', (event) => {
    const point = pointFor(event.target);
    if (!point) return;
    const figure = point.closest('[data-chart]');
    if (event.key === 'Escape') {
      for (const button of figure.querySelectorAll('[aria-pressed="true"]')) button.setAttribute('aria-pressed', 'false');
      show(figure, undefined);
      return;
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const points = [...figure.querySelectorAll('[data-chart-point]')];
    const index = points.indexOf(point);
    const offset = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? points.length - 1 : (index + offset + points.length) % points.length;
    points[next].focus({ preventScroll: true });
  });
}
