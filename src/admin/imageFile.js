// Chuẩn bị ảnh ngay trên máy người dùng: xoay đúng chiều, thu nhỏ vừa chỗ dùng, nén sang WebP. Vẽ lại qua
// canvas nên thông tin kèm trong ảnh (nơi chụp, loại máy) cũng bị bỏ.
import { UPLOAD_DIR } from '../content/model.js';

const MAX_BYTES = 3.5 * 1024 * 1024; // máy chủ nhận tối đa 4 MB
export const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif';

export const plainText = (s) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

const slug = (name) =>
  plainText(name.replace(/\.[^.]+$/, '')).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, '') || 'anh';

const toBlob = (canvas, type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));

function draw(bitmap, longest) {
  const scale = Math.min(1, longest / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// Trả về { path, blob, width, height, small }. small: ảnh gốc nhỏ hơn hẳn chỗ dùng nên có thể bị mờ.
export async function prepareImage(file, longest) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('Trình duyệt không đọc được ảnh này. Đổi ảnh sang JPG hoặc PNG rồi thử lại.');
  }
  let canvas = draw(bitmap, longest);
  let blob = await toBlob(canvas, 'image/webp', 0.84);
  // Trình duyệt cũ không nén được WebP thì trả về PNG. Giữ PNG cho ảnh nền trong suốt, còn lại dùng JPG.
  if (blob.type !== 'image/webp' && file.type !== 'image/png') blob = await toBlob(canvas, 'image/jpeg', 0.86);
  for (let size = longest; blob.size > MAX_BYTES && size > 400; ) {
    size = Math.round(size * 0.75);
    canvas = draw(bitmap, size);
    blob = await toBlob(canvas, blob.type, 0.8);
  }
  const small = Math.max(bitmap.width, bitmap.height) < longest * 0.55;
  bitmap.close();

  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()));
  const hash = [...digest.slice(0, 4)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const ext = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }[blob.type];
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return { path: `${UPLOAD_DIR}${month}/${slug(file.name)}-${hash}.${ext}`, blob, width: canvas.width, height: canvas.height, small };
}
