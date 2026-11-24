import { findDemoLogin, isDemoEmail, readSession, saveProfile } from '../account/data.js';
import { clearFormError, showFormError } from '../account/forms.js';
import { categories } from '../dashboard/data.js';
import { updateCustomerAccount } from '../dashboard/commerce.js';
import { avatar, escape } from '../dashboard/ui.js';
import { heading, selectField } from './components.js';

export function render({ account }) {
  return heading('Your account', 'My profile.', 'Manage the details and preferences for your customer demo account.')
    + `<div class="portal-two-column portal-profile-grid">
      <section class="portal-panel">
        <h2>Personal details</h2>
        <form id="customer-profile-form" class="portal-form-grid mt-4" aria-describedby="customer-profile-tip">
          <label class="portal-field"><span>Fictional name</span><input name="name" required maxlength="60" value="${escape(account.name)}"></label>
          <label class="portal-field"><span>Demo email</span><input name="email" type="email" required maxlength="120" value="${escape(account.email)}"></label>
          <label class="portal-field"><span>Demo phone (optional)</span><input name="phone" type="tel" maxlength="25" value="${escape(account.phone)}" placeholder="202-555-0100"></label>
          ${selectField('favorite', 'Preferred treatment', [['', 'No preference'], ...categories.services.map((value) => [value, value])], account.favorite ?? '')}
          <label class="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="reminders" class="portal-checkbox"${account.reminders ? ' checked' : ''}> Save my appointment reminder preference</label>
          <p class="portal-muted text-sm sm:col-span-2" id="customer-profile-tip">Use fictional details and a reserved 555-01xx phone number. Reminder preferences are stored locally.</p>
          <p class="portal-error sm:col-span-2" id="customer-profile-error" data-form-error role="alert"></p>
          <div class="sm:col-span-2"><button class="portal-button" type="submit">Save profile</button></div>
        </form>
      </section>
      <section class="portal-panel portal-summary grid gap-2">
        ${avatar(account.name)}<h2 class="wrap-anywhere">${escape(account.name)}</h2><p class="portal-muted wrap-anywhere text-sm">${escape(account.email)}</p>
        <p class="portal-muted text-sm">Customer demo account</p><button class="portal-button portal-outline mt-2 w-fit" type="button" data-portal-action="logout">Log out</button>
      </section>
    </div>`;
}

export async function submit(form, context) {
  clearFormError(form);
  const data = new FormData(form);
  const name = data.get('name').trim();
  const email = data.get('email').trim().toLowerCase();
  const phone = data.get('phone').trim();
  if (!/[\p{L}\p{N}]/u.test(name)) return showFormError(form, 'Enter a fictional display name.', 'name');
  if (!isDemoEmail(email)) return showFormError(form, 'Use a reserved address such as customer@example.com.', 'email');
  if (phone && !/^(?:1)?\d{3}55501\d{2}$/.test(phone.replace(/[^\d]/g, ''))) return showFormError(form, 'Use a reserved number such as 202-555-0100.', 'phone');
  const accountId = findDemoLogin(email);
  if (accountId && accountId !== context.account.id) return showFormError(form, 'This email is already used by another demo account.', 'email');
  const changes = { name, email, phone, favorite: data.get('favorite'), reminders: data.has('reminders') };
  const result = await context.write((account) => {
    if (!saveProfile(account, changes)) return { error: 'This browser could not save your profile.' };
    const synced = updateCustomerAccount({ ...account, ...changes });
    return { message: synced ? 'Profile saved.' : 'Profile saved. Contact details will sync on your next booking or order.' };
  });
  if (result.error) return showFormError(form, result.error);
  context.account = readSession();
  context.refresh();
  context.notice(result.message);
  document.querySelector('#customer-profile-form button[type="submit"]').focus({ preventScroll: true });
}
