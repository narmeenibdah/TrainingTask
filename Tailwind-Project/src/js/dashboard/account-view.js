import { readSession } from '../account/data.js';
import { escape, icon } from './ui.js';

export const defaults = () => ({});
export const controls = () => '';

export function signInPanel(page, description) {
  return `<section class="dash-panel mx-auto grid w-full max-w-lg gap-3 p-6 sm:p-8">
    <span class="dash-icon-tile">${icon('profile')}</span>
    <h2 class="text-xl font-semibold">Sign in to manage your demo account</h2>
    <p class="dash-muted text-sm leading-relaxed">${escape(description)}</p>
    <div><a class="dash-button dash-primary" href="./login.html?next=${page}">Log in to demo</a></div>
  </section>`;
}

export function accountProfile() {
  return readSession();
}
