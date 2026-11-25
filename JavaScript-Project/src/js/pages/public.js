import layout from '../components/auth-shell.html?raw';
import { login, registerCustomer } from '../core/auth.js';
import { loginDestination } from '../core/routes.js';
import { icon } from '../components/ui.js';

export function renderAuth(root, page, session) {
  const params = new URLSearchParams(location.search);
  if (session) {
    location.replace(loginDestination(session.role, params));
    return;
  }

  const content = root.querySelector('#auth-content').content;
  root.innerHTML = layout;
  root.querySelector('[data-auth-content]').append(content);

  for (const symbol of root.querySelectorAll('[data-icon]')) {
    symbol.innerHTML = icon(symbol.dataset.icon, 24);
  }
  const form = root.querySelector('form');
  const switchLink = root.querySelector('.identity-switch a');
  for (const key of ['next', 'id']) {
    if (!params.has(key)) continue;
    const destination = new URL(switchLink.href);
    destination.searchParams.set(key, params.get(key));
    switchLink.href = destination.href;
  }
  const error = form.querySelector('.form-error');
  const submit = form.querySelector('[type=submit]');
  const label = submit.textContent.trim();
  form.addEventListener('input', () => {
    error.textContent = '';
  });
  for (const toggle of form.querySelectorAll('[data-visibility]')) {
    toggle.addEventListener('click', () => {
      const password = form.elements[toggle.getAttribute('aria-controls')];
      const shown = password.type === 'password';
      password.type = shown ? 'text' : 'password';
      toggle.textContent = shown ? 'Hide' : 'Show';
      toggle.setAttribute('aria-pressed', String(shown));
      if (password.name === 'confirmation') {
        toggle.setAttribute('aria-label', (shown ? 'Hide' : 'Show') + ' confirmation password');
      }
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    error.textContent = '';
    submit.disabled = true;
    submit.textContent = page === 'register' ? 'Creating account…' : 'Signing in…';

    try {
      const fields = Object.fromEntries(new FormData(form));
      if (page === 'register') {
        await registerCustomer(fields);
        location.replace(loginDestination('customer', params));
      } else {
        const { role } = await login(fields.email, fields.password);
        location.replace(loginDestination(role, params));
      }
    } catch (problem) {
      error.textContent = problem.message;
      submit.disabled = false;
      submit.textContent = label;
    }
  });
}

