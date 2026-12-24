// Các phép sửa trên cây nội dung. Hàm thuần: nhận bản cũ, trả bản mới.
import { counterpart, getAt, nodeAt, same, setAt, unitKeys } from '../content/model.js';

const empty = (v) => (Array.isArray(v) ? v.every((s) => !s) : !v);
const parentOf = (path) => path.slice(0, path.lastIndexOf('.'));
const keyOf = (path) => path.slice(path.lastIndexOf('.') + 1);
const isList = (node) => node?.kind === 'list';

// Sửa một ô song ngữ. Sửa tiếng Việt thì bản Anh thành "cần xem lại", trừ khi gõ về đúng câu đang dùng;
// sửa tiếng Anh thì coi như đã xem lại.
export function editText(doc, base, path, lang, value) {
  const node = nodeAt(path);
  const blank = node.kind === 'lines' ? Array(node.count).fill('') : '';
  const { vi = blank, en = blank } = getAt(doc, path) || {};
  const next = { vi, en, [lang]: value };
  const published = counterpart(doc, base, path);
  const back = published && same(next.vi, published.vi) && same(next.en, published.en);
  if (back ? published.stale : lang === 'vi' && !empty(next.en) && !same(next.vi, published?.vi)) next.stale = true;
  return setAt(doc, path, next);
}

export function markReviewed(doc, path) {
  const { vi, en } = getAt(doc, path);
  return setAt(doc, path, { vi, en });
}

// Các ô đi thành bộ với ô này (vị trí: vĩ độ + kinh độ; logo: ảnh + kích thước).
export function unitPaths(path) {
  const parent = nodeAt(parentOf(path));
  if (isList(parent) || !parent?.fields) return [path];
  return unitKeys(parent.fields, keyOf(path)).map((key) => `${parentOf(path)}.${key}`);
}

export const revert = (doc, base, path) => unitPaths(path).reduce((d, p) => setAt(d, p, counterpart(doc, base, p)), doc);

export const setMany = (doc, parent, values) => Object.entries(values).reduce((d, [key, v]) => setAt(d, `${parent}.${key}`, v), doc);

const editList = (doc, path, change) => {
  const items = [...(getAt(doc, path) || [])];
  change(items);
  return setAt(doc, path, items);
};
export const insertItem = (doc, path, index, item) => editList(doc, path, (items) => items.splice(index, 0, item));
export const removeItem = (doc, path, index) => editList(doc, path, (items) => items.splice(index, 1));
export const moveItem = (doc, path, from, to) => editList(doc, path, (items) => items.splice(to, 0, ...items.splice(from, 1)));

// ---------- Tìm trong nội dung ----------
// Bỏ dấu từng ký tự một để vị trí trong chữ đã bỏ dấu khớp với vị trí trong chữ gốc.
export const fold = (text) =>
  [...text.normalize('NFC')].map((c) => (c === 'đ' || c === 'Đ' ? 'd' : c.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()[0] || c)).join('');

// ---------- So sánh hai câu theo từng từ ----------
// Trả về các đoạn { text, kind: 'same' | 'old' | 'new' }.
export function wordDiff(before, after) {
  const a = before.split(/(?<=\s)/);
  const b = after.split(/(?<=\s)/);
  const table = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i][j] = a[i].trim() === b[j].trim() ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const out = [];
  const put = (text, kind) => {
    const last = out[out.length - 1];
    if (last?.kind === kind) last.text += text;
    else out.push({ text, kind });
  };
  let [i, j] = [0, 0];
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i].trim() === b[j].trim()) {
      put(b[j], 'same');
      i += 1;
      j += 1;
    } else if (j >= b.length || (i < a.length && table[i + 1][j] >= table[i][j + 1])) {
      put(a[i], 'old');
      i += 1;
    } else {
      put(b[j], 'new');
      j += 1;
    }
  }
  return out;
}
