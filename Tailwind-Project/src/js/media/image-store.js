let database;

function open() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('glowspace-media', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('images');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((error) => { database = undefined; throw error; });
  return database;
}

async function transact(mode, operation) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('images', mode);
    const request = operation(transaction.objectStore('images'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error ?? Error('Image storage was interrupted.'));
  });
}

export async function storeImage(blob) {
  const id = crypto.randomUUID();
  await transact('readwrite', (store) => store.put(blob, id));
  return { type: 'upload', id };
}

export const getImage = (id) => transact('readonly', (store) => store.get(id));
export const deleteImage = (ref) => ref?.type === 'upload' ? transact('readwrite', (store) => store.delete(ref.id)) : Promise.resolve();

export function imageURL(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

export async function prepareImage(file) {
  if (!file || file.size === 0 || file.size > 12 * 1024 ** 2) throw Error('Choose an image up to 12 MB.');
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const ascii = String.fromCharCode(...header);
  const type = header[0] === 255 && header[1] === 216 && header[2] === 255 ? 'image/jpeg'
    : ascii.startsWith('\x89PNG\r\n\x1a\n') ? 'image/png'
    : ascii.startsWith('RIFF') && ascii.slice(8) === 'WEBP' ? 'image/webp' : '';
  if (!type) throw Error('Choose a valid JPG, PNG, or WebP image.');
  let bitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw Error('This image could not be decoded. Try another file.'); }
  try {
    if (bitmap.width * bitmap.height > 40_000_000) throw Error('Use an image smaller than 40 megapixels.');
    const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= 500_000) return file.slice(0, file.size, type);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const result = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82));
    if (!result) throw Error('This browser could not resize the image.');
    return result;
  } finally { bitmap.close(); }
}
