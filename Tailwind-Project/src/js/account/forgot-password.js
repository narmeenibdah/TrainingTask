import './auth-shell.js';
import { isDemoEmail } from './data.js';
import { clearFormError, showFormError } from './forms.js';

const form = document.querySelector('#recovery-form');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  clearFormError(form);
  const email = new FormData(form).get('email').trim();
  const status = document.querySelector('#recovery-status');
  status.hidden = true;
  if (!isDemoEmail(email)) return showFormError(form, 'Enter a fictional address on a reserved example domain.', 'email');

  status.hidden = false;
  status.focus();
});
