export function bindPasswordVisibility(root = document) {
  for (const toggle of root.querySelectorAll('[data-password-toggle]')) {
    const field = document.getElementById(toggle.getAttribute('aria-controls'));
    toggle.addEventListener('click', () => {
      const visible = field.type === 'password';
      field.type = visible ? 'text' : 'password';
      toggle.setAttribute('aria-pressed', String(visible));
      toggle.textContent = visible ? 'Hide' : 'Show';
    });
  }
}

export function showFormError(form, message, field) {
  const status = form.querySelector('[data-form-error]');
  status.textContent = message;
  if (!field) return;
  const input = form.elements.namedItem(field) ?? form.querySelector('[data-field="' + field + '"]');
  input?.setAttribute('aria-invalid', 'true');
  input?.setAttribute('aria-errormessage', status.id);
  input?.focus();
}

export function clearFormError(form) {
  form.querySelector('[data-form-error]').textContent = '';
  for (const input of form.querySelectorAll('[aria-invalid]')) {
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-errormessage');
  }
}

