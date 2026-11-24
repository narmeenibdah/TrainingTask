import { updateCatalogPhotos } from './catalog-photos.js';

export const specialists = [
  { name: 'Amara Ellis', specialty: 'Skin and facial rituals', category: 'Facial treatments' },
  { name: 'Leila Brooks', specialty: 'Hair styling and care', category: 'Hair care' },
  { name: 'Maya Chen', specialty: 'Nail artistry', category: 'Nail care' },
  { name: 'Nina Rossi', specialty: 'Restorative massage', category: 'Massage and spa' },
  { name: 'Elena Hart', specialty: 'Occasion makeup', category: 'Makeup' },
  { name: 'Samira Vale', specialty: 'Brows and lashes', category: 'Eyebrow and lash' },
];

const treatments = [
  ['Botanical skin renewal', 'Facial treatments', 55, 88, 'A gentle facial with a botanical mask and relaxing facial massage.'],
  ['Calm complexion facial', 'Facial treatments', 45, 78, 'A quiet, hydrating treatment for skin that feels dry or tight.'],
  ['Silk press and finish', 'Hair care', 75, 98, 'A smooth finish with careful styling and time for aftercare advice.'],
  ['Scalp and gloss ritual', 'Hair care', 40, 58, 'A scalp massage, cleansing ritual, and lightweight gloss finish.'],
  ['Rose studio pedicure', 'Nail care', 55, 62, 'A foot soak, nail shaping, and your choice of polish.'],
  ['Sheer polish manicure', 'Nail care', 30, 35, 'A quick manicure with a clean, sheer finish.'],
  ['Quiet hour massage', 'Massage and spa', 60, 110, 'A slow, full-body massage with adjustable pressure.'],
  ['Neck and shoulder reset', 'Massage and spa', 30, 62, 'A focused session for the neck, shoulders, and upper back.'],
  ['Event makeup consultation', 'Makeup', 50, 82, 'Plan a look around your features, outfit, and occasion.'],
  ['Brow shaping ritual', 'Eyebrow and lash', 25, 34, 'Map and shape the brows with a natural finish.'],
  ['Lash tint', 'Eyebrow and lash', 25, 38, 'Add subtle definition with a studio lash tint.'],
];

const retail = [
  ['Soft Milk Cleanser', 'Cleansers', 24, 18, 'A gentle cleansing step for an everyday routine.'],
  ['Botanical Gel Cleanser', 'Cleansers', 27, 16, 'A rinse-off gel for removing daily buildup.'],
  ['Evening Cleansing Balm', 'Cleansers', 31, 12, 'A balm-textured cleanser for the end of the day.'],
  ['Barrier Support Serum', 'Serums', 36, 20, 'A lightweight serum for layering under moisturizer.'],
  ['Rosewater Hydration Serum', 'Serums', 39, 14, 'A hydrating step for simple morning or evening routines.'],
  ['Soft Focus Gel Cream', 'Moisturizers', 33, 13, 'A light daily moisturizer with a comfortable finish.'],
  ['Evening Comfort Cream', 'Moisturizers', 44, 15, 'A rich face cream for an evening skincare ritual.'],
  ['Daily Sun Veil SPF 30', 'Sunscreen', 32, 23, 'An everyday sun-protection step for the face.'],
  ['Studio Sun Fluid SPF 50', 'Sunscreen', 38, 19, 'A lightweight sunscreen for a morning routine.'],
  ['Mineral Sun Cream SPF 30', 'Sunscreen', 36, 10, 'A cream-textured mineral sunscreen.'],
  ['Rose Clay Mask', 'Face masks', 29, 19, 'A rinse-off clay mask for a weekly skincare ritual.'],
  ['Hydrating Overnight Mask', 'Face masks', 37, 10, 'A creamy mask to use as the last step of an evening routine.'],
  ['Gloss Ritual Hair Treatment', 'Hair care', 35, 14, 'A lightweight finishing treatment for styled hair.'],
  ['Silk Repair Conditioner', 'Hair care', 28, 19, 'A rinse-out treatment for soft-feeling lengths.'],
  ['Botanical Body Polish', 'Body care', 32, 17, 'A body exfoliator for a gentle shower ritual.'],
  ['Soft Bloom Body Cream', 'Body care', 35, 16, 'A moisturizing body cream for after bathing.'],
  ['Studio Blending Brush', 'Beauty accessories', 23, 20, 'A soft brush for blending powder and blush.'],
  ['Rose Facial Massage Stone', 'Beauty accessories', 27, 15, 'A smooth handheld tool for a gentle facial massage.'],
];
const legacyProductDescriptions = [
  'A lightweight face serum for a simple daily skincare routine.',
  'A soft-textured face cream for your morning or evening routine.',
  'A daily cleanser to rinse away makeup and buildup.',
  'A face cream with a comfortable finish for everyday wear.',
  'A cleansing shampoo for everyday hair care.',
  'A rinse-out conditioner for softer-feeling hair.',
  'A lightweight finishing oil for smoothing the ends of styled hair.',
  'A rosy lipstick with a soft velvet finish.',
  'A versatile eye palette with soft neutral tones.',
  'A fluffy brush for blending face powder.',
  'A facial roller for your skincare routine.',
  'A handheld tool for a gentle facial massage.',
];

export const specialistsFor = (service) => service?.specialists?.length
  ? service.specialists : specialists.map((person) => person.name);

function expandRecords(data) {
  if (data.catalogRevision >= 1) return false;
  for (const record of data.services) {
    if (/^s[1-9]$/.test(record.id)) {
      record.description ??= 'A ' + record.category.toLowerCase() + ' appointment tailored to your preferences.';
      record.specialists ??= specialists.map((person) => person.name);
    }
  }
  for (const record of data.products) {
    if (/^p(?:[1-9]|1[0-2])$/.test(record.id)) record.description ??= legacyProductDescriptions[Number(record.id.slice(1)) - 1];
  }
  const idSet = (records) => new Set(records.map((record) => record.id));
  const serviceIds = idSet(data.services);
  const productIds = idSet(data.products);
  for (const [index, [name, category, duration, price, description]] of treatments.entries()) {
    const id = 's' + (index + 10);
    if (serviceIds.has(id)) continue;
    const trained = specialists.find((person) => person.category === category).name;
    data.services.push({ id, name, category, duration, price, description, available: true, specialists: [...new Set([trained, 'Amara Ellis'])] });
  }
  for (const [index, [name, category, price, stock, description]] of retail.entries()) {
    const id = 'p' + (index + 13);
    if (!productIds.has(id)) data.products.push({ id, name, category, price, stock, description, newArrival: index >= 12 });
  }
  data.catalogRevision = 1;
  return true;
}

export function expandCatalog(data) {
  const expanded = expandRecords(data);
  const updatedPhotos = updateCatalogPhotos(data);
  return expanded || updatedPhotos;
}
