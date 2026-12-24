// Bản nháp nằm trên máy người sửa: chữ trong localStorage, ảnh chưa đưa lên trong IndexedDB.
export const DRAFT_KEY = 'ls_admin_draft';

export function loadDraft() {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY));
  } catch {
    return null;
  }
}

// draft: { files: nội dung lúc bắt đầu sửa, doc: bản đang sửa }, hoặc null để xoá. Trả về false nếu máy không cho lưu.
export function saveDraft(draft) {
  try {
    if (draft) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    else localStorage.removeItem(DRAFT_KEY);
    return true;
  } catch {
    return false;
  }
}

let opening;
const openDb = () =>
  (opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('ls-admin', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('images');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }));

async function withImages(mode, run) {
  const store = (await openDb()).transaction('images', mode).objectStore('images');
  return new Promise((resolve, reject) => {
    const request = run(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const keepImage = (path, blob) => withImages('readwrite', (s) => s.put(blob, path));
export const dropImage = (path) => withImages('readwrite', (s) => s.delete(path));

export async function keptImages() {
  const [paths, blobs] = await Promise.all([withImages('readonly', (s) => s.getAllKeys()), withImages('readonly', (s) => s.getAll())]);
  return paths.map((path, i) => [path, blobs[i]]);
}
