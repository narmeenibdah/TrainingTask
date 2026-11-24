import './auth-shell.js';
import { authenticate, readSession } from './data.js';
import { sessionDestination } from './access.js';
import { bindPasswordVisibility, clearFormError, showFormError } from './forms.js';

const form = document.querySelector('#login-form');
const target = new URLSearchParams(location.search).get('next');
const current = readSession();

if (current) {
  location.replace(sessionDestination(current, target));
} else {
  bindPasswordVisibility();
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    if (button.disabled) return;
    clearFormError(form);
    button.disabled = true;
    try {
      const email = new FormData(form).get('email');
      const password = document.querySelector('#login-password').value;
      if (!await authenticate(email, password)) {
        showFormError(form, 'Email or password is incorrect.', 'password');
        return;
      }
      form.reset();
      location.replace(sessionDestination(readSession(), target));
    } catch {
      showFormError(form, 'GlowSpace could not sign you in. Use localhost or HTTPS with browser storage enabled.');
    } finally {
      button.disabled = false;
    }
  });
}
