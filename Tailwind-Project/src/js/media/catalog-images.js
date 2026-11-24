import facial from '../../assets/images/marketing/facial.jpg';
import fallback from '../../assets/images/brand/image-placeholder.svg';
import { getImage, imageURL } from './image-store.js';

const photos = import.meta.glob('../../assets/images/{products,services}/*.jpg', { eager: true, query: '?url', import: 'default' });
const serviceImages = { 'Hair care': 'hair', 'Nail care': 'nails', 'Massage and spa': 'massage', Makeup: 'makeup', 'Eyebrow and lash': 'brows' };
const serviceFraming = {
  'signature-glow-facial': 'object-[center_65%]!',
  'lash-lift': 'object-[center_59%]!',
  mask: 'object-[center_65%]!',
  'silk-press': 'object-[center_63%]!',
};
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const urls = new Map();

export function defaultPhoto(record, kind) {
  if (record?.image === null) return fallback;
  if (kind === 'services') return photos['../../assets/images/services/' + (record?.photo || serviceImages[record?.category]) + '.jpg'] ?? facial;
  return photos['../../assets/images/products/' + record?.photo + '.jpg'] ?? fallback;
}

export function imageMarkup(record, kind, classes, alt = '') {
  const base = defaultPhoto(record, kind);
  const ref = record?.image;
  const direct = ref?.type === 'url' ? imageURL(ref.url) : '';
  const framing = !direct && !ref && base !== fallback
    ? (kind === 'products' ? 'object-contain! bg-soft-pink/20' : serviceFraming[record?.photo] ?? '')
    : '';
  return `<img src="${escape(direct || base)}" alt="${escape(alt)}" class="${classes} ${framing}" loading="lazy" data-image-fallback="${escape(fallback)}"${ref?.type === 'upload' ? ` data-image-id="${escape(ref.id)}"` : ''}>`;
}

export function hydrateImages(root) {
  for (const img of root.querySelectorAll('img[data-image-fallback]:not([data-image-ready])')) {
    img.dataset.imageReady = '';
    const recover = () => {
      if (img.getAttribute('src') !== img.dataset.imageFallback) img.src = img.dataset.imageFallback;
    };
    img.addEventListener('error', recover, { once: true });
    if (img.complete && !img.naturalWidth) recover();
    const id = img.dataset.imageId;
    if (!id) continue;
    if (!urls.has(id)) urls.set(id, getImage(id).then((blob) => blob ? URL.createObjectURL(blob) : null).catch(() => null));
    urls.get(id).then((source) => { if (img.isConnected) img.src = source || img.dataset.imageFallback; });
  }
}

window.addEventListener('pagehide', (event) => {
  if (event.persisted) return;
  for (const url of urls.values()) url.then((source) => { if (source) URL.revokeObjectURL(source); });
});
