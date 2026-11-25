import { read, update } from '../storage/store.js';
import { icon, notify } from './ui.js';

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    button.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
    button.setAttribute(
      'aria-label',
      theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
    );
  });
}

export function bindTheme(onChange) {
  applyTheme(read().preferences.theme);
  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        const theme = await update((data) => {
          const current = data.preferences.theme;
          data.preferences.theme = current === 'dark' ? 'light' : 'dark';
          return data.preferences.theme;
        });
        applyTheme(theme);
        onChange?.(theme);
      } catch (error) {
        notify(error.message, true);
      }
    });
  });
}
