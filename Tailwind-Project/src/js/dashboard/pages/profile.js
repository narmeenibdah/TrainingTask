import { findDemoLogin, isDemoEmail, saveProfile } from '../../account/data.js';
import { clearFormError, showFormError } from '../../account/forms.js';
import { accountProfile, signInPanel } from '../account-view.js';
import { avatar, escape } from '../ui.js';
import { bindImageEditor, imageEditor, saveWithImage } from '../../media/image-editor.js';
import { imageMarkup } from '../../media/catalog-images.js';
export { defaults, controls } from '../account-view.js';

export function render() {
  const profile = accountProfile();
  if (!profile) return signInPanel('profile', 'Log in to manage your profile.');
  return `<div class="grid items-start gap-4 lg:grid-cols-[minmax(14rem,.7fr)_minmax(0,1.3fr)]">
    <section class="dash-panel grid gap-2">
      <div class="dash-profile-avatar">${profile.image ? imageMarkup(profile, 'profile', 'size-15 rounded-full object-cover', 'Administrator profile photograph') : avatar(profile.name)}</div>
      <h2 class="text-xl font-semibold break-words">${escape(profile.name)}</h2>
      <p class="dash-muted text-sm break-words">${escape(profile.role)} · ${escape(profile.studio)}</p>
      <p class="dash-muted mt-2 text-sm break-all">${escape(profile.email)}</p>
      <button class="dash-button mt-2 w-fit" type="button" data-action="logout">Log out of demo</button>
    </section>
    <section class="dash-panel">
      <div class="dash-panel-head"><h2>Profile details</h2></div>
      <p class="dash-muted mb-4 text-sm">Use fictional details. Your edits are saved in this browser.</p>
      <form id="profile-form" class="dash-form-grid" aria-describedby="profile-form-note">
        <label class="dash-field">Display name<input name="name" value="${escape(profile.name)}" required maxlength="60" autocomplete="off"></label>
        <label class="dash-field">Studio name<input name="studio" value="${escape(profile.studio)}" required maxlength="60" autocomplete="off"></label>
        <label class="dash-field sm:col-span-2">Contact email (optional)<input type="email" name="email" value="${escape(profile.email)}" maxlength="120" autocomplete="off"></label>
        <p id="profile-form-note" class="dash-muted text-sm sm:col-span-2">Use a fictional address. This field does not change your login email.</p>
        ${imageEditor(profile, 'profile')}
        <p id="profile-error" class="dash-error sm:col-span-2" role="alert" data-form-error></p>
        <div class="sm:col-span-2"><button class="dash-button dash-primary" type="submit">Save profile</button></div>
      </form>
    </section>
  </div>`;
}

export function bind(root) {
  const form = root.querySelector('#profile-form');
  if (form) bindImageEditor(form, accountProfile(), 'profile');
}

export async function submit(form) {
  const profile = accountProfile();
  if (!profile) return;
  clearFormError(form);
  const data = new FormData(form);
  const name = data.get('name').trim();
  const studio = data.get('studio').trim();
  const email = data.get('email').trim().toLowerCase();
  if (!/[\p{L}\p{N}]/u.test(name)) return showFormError(form, 'Enter a fictional display name.', 'name');
  if (!/[\p{L}\p{N}]/u.test(studio)) return showFormError(form, 'Enter a fictional studio name.', 'studio');
  if (email && !isDemoEmail(email)) return showFormError(form, 'Use a fictional address on a reserved example domain.', 'email');
  const owner = findDemoLogin(email);
  if (owner && owner !== profile.id) return showFormError(form, 'This address belongs to another demo profile.', 'email');
  const result = await saveWithImage(form, profile.image, (image) => ({
    stored: saveProfile(profile, { name, studio, email, ...(image === undefined ? {} : { image }) }),
  }));
  if (result.error || !result.stored) return showFormError(form, result.error || 'Browser storage is unavailable. Your changes could not be saved.');
  return 'Profile saved.';
}
