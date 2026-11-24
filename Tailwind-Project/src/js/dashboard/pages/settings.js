import { readNotifications, saveNotifications } from '../../account/data.js';
import { clearFormError, showFormError } from '../../account/forms.js';
import { readTheme, save, state, withSharedWrite } from '../data.js';
import { businessPreferences, currencies } from '../business.js';
import { accountProfile, signInPanel } from '../account-view.js';
import { escape, icon, button } from '../ui.js';
export { defaults, controls } from '../account-view.js';

const notificationTypes = [
  ['appointments', 'Appointments', 'Show today’s active bookings in the notification menu.'],
  ['inventory', 'Low stock', 'Show products with five or fewer units remaining.'],
  ['orders', 'Orders', 'Show pending and processing orders in the notification menu.'],
];

export function render() {
  const theme = readTheme();
  const appearance = `<section class="dash-panel">
    <div class="dash-panel-head"><h2>Appearance</h2></div>
    <p class="dash-muted mb-4 text-sm">Choose the theme used across this dashboard. Your preference is saved in this browser.</p>
    <div class="flex flex-wrap gap-2" role="group" aria-label="Dashboard theme">
      ${['light', 'dark'].map((mode) => `<button type="button" class="dash-button" data-action="set-theme" data-id="${mode}" aria-pressed="${theme === mode}">${icon(mode === 'light' ? 'sun' : 'moon', 'size-4')}${mode === 'light' ? 'Light' : 'Dark'}</button>`).join('')}
    </div>
  </section>`;
  const layout = (content) => `<div class="grid items-start gap-4 xl:grid-cols-[minmax(0,.72fr)_minmax(0,1.28fr)]">${appearance}${content}</div>`;
  if (!accountProfile()) return layout(signInPanel('settings', 'Sign in to save notification preferences for your demo profile.'));
  const settings = readNotifications();
  const business = businessPreferences(state);
  return layout(`<section class="dash-panel">
    <div class="dash-panel-head"><h2>Notifications</h2></div>
    <p class="dash-muted mb-3 text-sm">Choose what appears in the dashboard’s notification menu. These preferences apply to your demo profile.</p>
    <form id="notification-form">
      <fieldset class="divide-y divide-dash-line">
        <legend class="sr-only">Notification categories</legend>
        ${notificationTypes.map(([id, label, description]) => `<label class="dash-preference">
          <span><strong class="block text-sm">${label}</strong><span class="dash-muted text-sm">${description}</span></span>
          <input type="checkbox" class="size-5 shrink-0 accent-dash-accent" name="${id}"${settings[id] ? ' checked' : ''}>
        </label>`).join('')}
      </fieldset>
      <p id="notification-error" class="dash-error" role="alert" data-form-error></p>
      <button class="dash-button dash-primary mt-4" type="submit">Save preferences</button>
    </form>
  </section>`) + `<section class="dash-panel"><div class="dash-panel-head"><h2>Business information</h2></div>
    <form id="business-form" class="dash-form-grid">
      <label class="dash-field">Studio name<input name="name" value="${escape(business.name)}" required maxlength="60"></label>
      <label class="dash-field">Currency<select name="currency">${currencies.map((code) => `<option${business.currency === code ? ' selected' : ''}>${code}</option>`).join('')}</select></label>
      <label class="dash-field">Opens<input type="time" name="opens" value="${escape(business.opens)}" required></label>
      <label class="dash-field">Closes<input type="time" name="closes" value="${escape(business.closes)}" required></label>
      <p class="dash-muted text-sm sm:col-span-2">Hours apply daily to new customer bookings. Currency changes the display of demo prices without conversion.</p>
      <p id="business-error" class="dash-error sm:col-span-2" role="alert" data-form-error></p>
      <div><button class="dash-button dash-primary" type="submit">Save business settings</button></div>
    </form>
  </section><section class="dash-panel"><div class="dash-panel-head"><h2>Demo data</h2></div>
    <p class="dash-muted mb-3 text-sm">Restore the fictional catalog and business records. This removes saved bookings, orders, and catalog edits.</p>
    ${button('Reset demo data', 'reset', { glyph: 'warning' })}</section>`;
}

export async function submit(form) {
  clearFormError(form);
  const data = new FormData(form);
  if (form.id === 'business-form') {
    const name = data.get('name').trim();
    const opens = data.get('opens');
    const closes = data.get('closes');
    const currency = data.get('currency');
    if (!name) return showFormError(form, 'Enter a studio name.', 'name');
    if (!opens || !closes || opens >= closes) return showFormError(form, 'Closing time must be after opening time.', 'closes');
    if (!currencies.includes(currency)) return showFormError(form, 'Select a supported currency.', 'currency');
    const stored = await withSharedWrite(() => {
      const previous = state.business;
      state.business = { name, opens, closes, currency };
      if (save()) return true;
      state.business = previous;
      return false;
    });
    if (!stored) return showFormError(form, 'Business settings could not be saved.');
    return 'Business settings saved.';
  }
  const next = Object.fromEntries(notificationTypes.map(([id]) => [id, data.has(id)]));
  if (!saveNotifications(next)) return showFormError(form, 'Preferences could not be saved in this browser.');
  return 'Notification preferences saved.';
}
