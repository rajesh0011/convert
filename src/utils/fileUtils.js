// Shared helpers for the file-based tools. Everything runs in the browser –
// no file is ever uploaded to a server.

export const uid = () =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const formatBytes = (bytes, decimals = 1) => {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
};

export const baseName = (name = '') => name.replace(/\.[^/.]+$/, '');

export const savingsPercent = (original, next) =>
  original ? Math.round((1 - next / original) * 100) : 0;

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser time to start the download before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Downloads several files one after another (browsers block bursts). */
export const downloadMany = async (entries) => {
  for (const { blob, filename } of entries) {
    downloadBlob(blob, filename);
    // eslint-disable-next-line no-await-in-loop
    await sleep(350);
  }
};

export const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('This image could not be read.'));
    img.src = src;
  });

export const canvasToBlob = (canvas, type, quality) =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('Your browser cannot export this format.')),
      type,
      quality
    )
  );

/**
 * Draws an image on a canvas and exports it in the requested format.
 * JPEG has no transparency, so a white background is painted first.
 */
export const convertImage = async (src, { type, quality = 0.9, background } = {}) => {
  const img = await loadImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (background || type === 'image/jpeg') {
    ctx.fillStyle = background || '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0);
  const blob = await canvasToBlob(canvas, type, quality);
  // Some browsers silently fall back to PNG when a type is unsupported.
  if (type && blob.type !== type) {
    throw new Error(`Your browser cannot export ${type.replace('image/', '').toUpperCase()}.`);
  }
  return { blob, width: canvas.width, height: canvas.height };
};

export const extensionFor = (mime) =>
  ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/bmp': 'bmp' }[
    mime
  ] || 'img');
