import { escape as e } from '../utils/format.js';
import { readImage } from '../storage/images.js';
import { icon } from './ui.js';

const photos = import.meta.glob('../../assets/images/prd*.jpg', {
  eager: true,
  query: '?url',
  import: 'default'
});
export function productImage(product, large = false) {
  const saved = product.image;
  const local = saved?.startsWith('demo:')
    ? photos['../../assets/images/' + saved.slice(5) + '.jpg']
    : '';
  return `<span class="product-image ${large ? 'large' : ''}">${icon('box', large ? 36 : 16)}${local ? `<img src="${local}" alt="" loading="lazy">` : saved?.startsWith('img:') ? `<img data-image="${e(saved)}" alt="" hidden>` : ''}</span>`;
}
export function hydrateImages(root) {
  root.querySelectorAll('[data-image]').forEach(async (image) => {
    try {
      const blob = await readImage(image.dataset.image);
      if (!blob || !image.isConnected) return;
      const url = URL.createObjectURL(blob);
      image.onload = () => URL.revokeObjectURL(url);
      image.onerror = () => {
        image.hidden = true;
        URL.revokeObjectURL(url);
      };
      image.src = url;
      image.hidden = false;
    } catch {
      image.hidden = true;
    }
  });
}
