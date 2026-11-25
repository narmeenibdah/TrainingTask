import { applyTheme } from '../components/theme.js';
import { read, replace, reset, validate, update } from '../storage/store.js';
import {
  readImage,
  saveImage,
  removeImage,
  encodeImage
} from '../storage/images.js';
import { logout } from '../core/auth.js';
import { download } from '../utils/format.js';
import {
  field,
  showDialog,
  confirm,
  notify,
  onActions
} from '../components/ui.js';

export async function makeBackup(data) {
  const images = {};
  await Promise.all(
    [
      ...new Set(
        data.products.map((p) => p.image).filter((id) => id?.startsWith('img:'))
      )
    ].map(async (id) => {
      const blob = await readImage(id);
      if (!blob)
        throw new Error('A referenced product image could not be found.');
      images[id] = await encodeImage(blob);
    })
  );
  return { format: 'stockflow-backup', data, images };
}
async function importBackup(source) {
  const data = validate(
    source?.format === 'stockflow-backup' ? source.data : source
  );
  const uploads = new Map();
  try {
    const references = [
      ...new Set(
        data.products.map((p) => p.image).filter((id) => id?.startsWith('img:'))
      )
    ];
    for (const id of references) {
      const image = source.images?.[id];
      const match =
        typeof image === 'string' &&
        image.match(
          /^data:(image\/(?:jpeg|png|webp|gif|avif));base64,([A-Za-z0-9+/=]+)$/
        );
      if (!match)
        throw new Error(
          'The backup is missing a valid image for one of its products.'
        );
      const bytes = Uint8Array.from(atob(match[2]), (char) =>
        char.charCodeAt(0)
      );
      uploads.set(id, await saveImage(new Blob([bytes], { type: match[1] })));
    }
    data.products.forEach((p) => {
      if (uploads.has(p.image)) p.image = uploads.get(p.image);
    });
    await replace(data);
  } catch (error) {
    await Promise.all(
      [...uploads.values()].map((id) => removeImage(id).catch(() => {}))
    );
    throw error;
  }
}

export function renderSettings(root) {
  const { preferences } = read();
  const form = root.querySelector('#settings');
  form.elements.theme.value = preferences.theme;
  form.elements.taxRate.defaultValue = preferences.taxRate;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      await update((data) => {
        data.preferences = {
          theme: form.elements.theme.value,
          taxRate: form.elements.taxRate.valueAsNumber
        };
      });
      applyTheme(form.elements.theme.value);
      notify('Preferences saved.');
    } catch (error) {
      notify(error.message, true);
    }
  });
  onActions(root, {
    export: async (id, target) => {
      target.disabled = true;
      try {
        download(
          'stockflow-backup.json',
          JSON.stringify(await makeBackup(read()), null, 2),
          'application/json'
        );
        notify('Backup downloaded.');
      } catch (error) {
        notify(error.message, true);
      } finally {
        target.disabled = false;
      }
    },
    import: () =>
      showDialog(
        'Import backup',
        field(
          'backup',
          'StockFlow JSON backup',
          '',
          'file',
          'accept="application/json,.json" required'
        ) + '<p>Importing replaces the current workspace and preferences.</p>',
        async (values) => {
          const file = values.get('backup');
          if (!file?.size || file.size > 80 * 1024 * 1024)
            throw new Error('Select a JSON backup up to 80 MB.');
          let parsed;
          try {
            parsed = JSON.parse(await file.text());
          } catch {
            throw new Error('This file does not contain readable JSON.');
          }
          await importBackup(parsed);
          sessionStorage.removeItem('stockflow.cart');
          location.reload();
        },
        'Replace with backup'
      ),
    reset: () =>
      confirm(
        'Reset demo data?',
        'This replaces the current workspace, including products, orders, tasks, and preferences.',
        async () => {
          await reset();
          sessionStorage.removeItem('stockflow.cart');
          location.reload();
        },
        'Reset demo data'
      )
  });
}
export function renderProfile(root) {
  const { profile } = read();
  const form = root.querySelector('form.settings-form');
  for (const key of ['name', 'email', 'role']) {
    form.elements[key].defaultValue = profile[key];
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const profile = Object.fromEntries(
      [...new FormData(form)].map(([key, value]) => [key, value.trim()])
    );
    try {
      if (!Object.values(profile).every(Boolean))
        throw new Error('Complete all profile fields.');
      await update((data) => {
        data.profile = profile;
      });
      const name = document.querySelector('.sidebar-profile strong');
      const role = document.querySelector('.sidebar-profile small');
      const initials = profile.name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('');
      name.textContent = profile.name;
      role.textContent = profile.role;
      document.querySelectorAll('.avatar').forEach((avatar) => {
        avatar.textContent = initials;
      });
      notify('Profile saved.');
    } catch (error) {
      form.querySelector('.form-error').textContent = error.message;
    }
  });
  onActions(root, {
    logout: () => {
      logout();
      location.href = './login.html';
    }
  });
}
