// Photos are indexed by the original numeric suffix of each demo record ID.
const servicePhotos = [
  'signature-glow-facial', 'hydration-facial', 'gloss-blowout', 'silk-repair-treatment',
  'gel-manicure', 'massage', 'makeup', 'brow-sculpt-tint', 'lash-lift',
  'ritual', 'mask', 'silk-press', 'scalp-gloss-ritual', 'rose-pedicure',
  'sheer-manicure', 'quiet-hour-massage', 'neck-shoulder-massage',
  'event-makeup-consultation', 'brows', 'lash-tint',
];

const productPhotos = [
  'serum', 'cream', 'cleanser', 'veil', 'shampoo', 'conditioner', 'oil', 'lipstick',
  'palette', 'brush', 'rose-quartz-facial-roller', 'gua-sha', 'soft-milk-cleanser', 'botanical-gel-cleanser',
  'evening-cleansing-balm', 'barrier-support-serum', 'rosewater-serum', 'soft-focus-gel-cream',
  'evening-comfort-cream', 'sun-veil', 'sunscreen', 'mineral-sun-cream', 'rose-clay-mask',
  'hydrating-overnight-mask', 'gloss-ritual-hair-treatment', 'silk-repair-conditioner',
  'botanical-body-polish', 'soft-bloom-body-cream', 'studio-blending-brush', 'rose-massage-stone',
];

export function updateCatalogPhotos(data) {
  if (data.catalogPhotoRevision >= 1) return false;
  for (const [records, prefix, photos] of [
    [data.services, 's', servicePhotos],
    [data.products, 'p', productPhotos],
  ]) {
    const byId = new Map(photos.map((photo, index) => [prefix + (index + 1), photo]));
    for (const record of records) {
      const photo = byId.get(record.id);
      // A separate image override (including an explicit removal) still wins in the renderer.
      if (photo) record.photo = photo;
    }
  }
  data.catalogPhotoRevision = 1;
  return true;
}
