import './auth-shell.js';
import { findDemoLogin, isDemoEmail, readSession, registerProfile } from './data.js';
import { sessionDestination } from './access.js';
import { bindPasswordVisibility, clearFormError, showFormError } from './forms.js';

const form = document.querySelector('#register-form');
const plans = ['Starter', 'Professional', 'Premium'];
const plan = new URLSearchParams(location.search).get('plan');
const current = readSession();

if (current) {
  location.replace(sessionDestination(current));
} else {
  if (plans.includes(plan)) {
    document.querySelector('#plan-note').textContent = plan + ' is a pricing preview. Registration opens a free customer account.';
  }
  bindPasswordVisibility();
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    if (button.disabled) return;
    clearFormError(form);
    const data = new FormData(form);
    const name = data.get('name').trim();
    const email = data.get('email').trim().toLowerCase();
    const password = document.querySelector('#register-password').value;

    if (!/[\p{L}\p{N}]/u.test(name)) return showFormError(form, 'Enter a fictional display name.', 'name');
    if (!isDemoEmail(email)) return showFormError(form, 'Use a fictional address on a reserved example domain.', 'email');
    if (findDemoLogin(email)) return showFormError(form, 'Choose a different fictional email address.', 'email');
    if (password.length < 8) return showFormError(form, 'Enter at least 8 characters for the practice password.', 'password');
    if (password !== document.querySelector('#register-confirmation').value) return showFormError(form, 'The passwords must match.', 'confirmation');

    button.disabled = true;
    try {
      if (!await registerProfile({ name, email }, password)) {
        showFormError(form, 'GlowSpace could not create this account. Try another fictional address or check browser storage.');
        return;
      }
      form.reset();
      location.replace('./customer/index.html');
    } catch {
      showFormError(form, 'GlowSpace could not create this account. Use localhost or HTTPS with browser storage enabled.');
    } finally {
      button.disabled = false;
    }
  });
}
