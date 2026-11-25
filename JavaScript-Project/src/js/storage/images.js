function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('stockflow-images', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('images');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function imageTransaction(mode, action) {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('images', mode);
      const request = action(transaction.objectStore('images'));
      transaction.oncomplete = () => resolve(request?.result);
      transaction.onabort = () =>
        reject(
          transaction.error ?? new Error('Image storage was interrupted.')
        );
      transaction.onerror = () =>
        reject(transaction.error ?? new Error('Image storage failed.'));
    });
  } finally {
    db.close();
  }
}
export function validateImage(file) {
  if (
    ![
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'image/avif'
    ].includes(file.type) ||
    !file.size ||
    file.size > 5 * 1024 * 1024
  ) {
    throw new Error('Select a JPEG, PNG, WebP, GIF or AVIF image up to 5 MB.');
  }
}
export async function saveImage(file) {
  validateImage(file);
  const id = 'img:' + crypto.randomUUID();
  await imageTransaction('readwrite', (store) => store.put(file, id));
  return id;
}
export const readImage = (id) =>
  imageTransaction('readonly', (store) => store.get(id));
export const removeImage = (id) =>
  imageTransaction('readwrite', (store) => store.delete(id));
export function encodeImage(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
