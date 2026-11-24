import { deleteImage, imageURL, prepareImage, storeImage } from './image-store.js';
import { hydrateImages, imageMarkup } from './catalog-images.js';

const drafts = new WeakMap();

export function imageEditor(record, kind) {
  return `<fieldset class="dash-media sm:col-span-2" data-image-editor>
    <legend class="font-semibold">Image</legend>
    <div class="dash-media-layout">
      <div data-image-preview>${imageMarkup(record, kind, 'dash-media-image', 'Image preview')}</div>
      <div class="grid min-w-0 gap-2">
        <label class="dash-media-drop">
          <span>Drop an image here or choose a file</span>
          <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" data-image-file aria-describedby="catalog-image-guide">
        </label>
        <p id="catalog-image-guide" class="dash-muted text-xs">JPG, PNG, or WebP. Up to 12 MB. Large images are resized before saving.</p>
        <label class="dash-field"><span>Or use an image URL</span><input type="url" data-image-url></label>
        <button class="dash-button w-fit" type="button" data-image-remove>Remove image</button>
        <p data-image-message class="text-sm" role="status"></p>
      </div>
    </div>
  </fieldset>`;
}

export function bindImageEditor(form, record, kind) {
  const editor = form.querySelector('[data-image-editor]');
  if (!editor) return;
  const wrapper = editor.querySelector('[data-image-preview]');
  const preview = wrapper.querySelector('img');
  const input = editor.querySelector('[data-image-file]');
  const urlField = editor.querySelector('[data-image-url]');
  const message = editor.querySelector('[data-image-message]');
  const drop = editor.querySelector('.dash-media-drop');
  const draft = { change: undefined, pending: false, error: '' };
  drafts.set(form, draft);
  hydrateImages(wrapper);
  let generation = 0;
  let temporary;
  form.closest('dialog')?.addEventListener('close', () => {
    generation++;
    if (temporary) URL.revokeObjectURL(temporary);
  }, { once: true });
  function setPreview(source) {
    if (temporary) URL.revokeObjectURL(temporary);
    temporary = source?.startsWith('blob:') ? source : '';
    const fresh = preview.cloneNode(false);
    fresh.removeAttribute('data-image-id');
    fresh.removeAttribute('data-image-ready');
    fresh.src = source || fresh.dataset.imageFallback;
    wrapper.replaceChildren(fresh);
    hydrateImages(wrapper);
  }
  async function choose(file) {
    if (!file) return;
    const current = ++generation;
    draft.pending = true;
    draft.error = '';
    message.textContent = 'Preparing image…';
    try {
      const blob = await prepareImage(file);
      if (current !== generation || !form.isConnected) return;
      draft.change = blob;
      urlField.value = '';
      setPreview(URL.createObjectURL(blob));
      message.textContent = 'Preview ready. Save to apply this image.';
    } catch (error) {
      if (current !== generation) return;
      draft.error = error.message;
      message.textContent = draft.error;
    } finally {
      if (current === generation) draft.pending = false;
    }
  }
  input.addEventListener('change', () => { choose(input.files[0]); input.value = ''; });
  for (const event of ['dragover', 'dragleave', 'drop']) {
    drop.addEventListener(event, (interaction) => {
      interaction.preventDefault();
      drop.classList.toggle('is-dragging', event === 'dragover');
      if (event === 'drop') choose(interaction.dataTransfer.files[0]);
    });
  }
  urlField.addEventListener('input', () => {
    generation++;
    draft.pending = false;
    const text = urlField.value.trim();
    const url = imageURL(text);
    draft.error = text && !url ? 'Enter a complete HTTP or HTTPS image URL.' : '';
    if (!draft.error) {
      draft.change = url ? { type: 'url', url } : undefined;
      if (url) {
        setPreview(url);
        wrapper.querySelector('img').addEventListener('error', () => {
          if (draft.change?.url === url) message.textContent = 'This URL could not be previewed. A placeholder will appear if it remains unavailable.';
        }, { once: true });
      }
      else {
        wrapper.innerHTML = imageMarkup(record, kind, 'dash-media-image', 'Image preview');
        hydrateImages(wrapper);
      }
    }
    message.textContent = draft.error || (url ? 'URL preview. Save to apply this image.' : '');
  });
  editor.querySelector('[data-image-remove]').addEventListener('click', () => {
    generation++;
    draft.pending = false;
    draft.change = null;
    draft.error = '';
    urlField.value = '';
    setPreview('');
    message.textContent = 'Image will be removed when you save.';
  });
}

export async function saveWithImage(form, oldImage, save) {
  const draft = drafts.get(form);
  if (draft?.pending) return { error: 'Wait for the image preview to finish.' };
  if (draft?.error) return { error: draft.error };
  const change = draft?.change;
  if (change === undefined) return save();
  let ref;
  try { ref = change instanceof Blob ? await storeImage(change) : change; }
  catch { return { error: 'The image could not be saved in browser storage.' }; }
  if (!form.isConnected) {
    await deleteImage(ref).catch(() => {});
    return { error: 'The form was closed before the image was saved.' };
  }
  const result = save(ref);
  if (result.error || !result.stored) {
    await deleteImage(ref).catch(() => {});
    return result.error ? result : { error: 'The record could not be saved. Your previous image is still available.' };
  }
  if (oldImage?.id !== ref?.id) await deleteImage(oldImage).catch(() => {});
  return result;
}
