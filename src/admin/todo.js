// Việc còn dở trong nội dung: chưa phải lỗi, vẫn xuất bản được, nhưng nên làm.
import { eachField, isTranslated, locate, nodeAt } from '../content/model.js';
import { fold } from './editing.js';

const text = (value) => (Array.isArray(value) ? value.join(' ') : value || '');
// Tên riêng và con số không có dấu tiếng Việt (Facebook, 1910) thì hai ngôn ngữ viết như nhau.
const needsWords = (vi) => fold(vi) !== vi.normalize('NFC').toLowerCase();

export function waiting(doc) {
  const stale = [];
  const untranslated = [];
  eachField(doc, ({ path, node, value, trail }) => {
    if (!isTranslated(node) || !locate(path)) return;
    const vi = text(value?.vi);
    const row = { path, lang: 'en', trail, before: vi.slice(0, 80) };
    if (value?.stale) stale.push(row);
    else if (needsWords(vi) && !text(value?.en).trim()) untranslated.push(row);
  });
  return { stale, untranslated };
}

// Kênh mạng xã hội còn trỏ về trang chủ của dịch vụ (facebook.com, zalo.me…) chứ chưa phải trang riêng.
export const bareLinks = (doc) =>
  doc.socialLinks.flatMap(({ label, href }, i) => (/^https:\/\/[^/]+\/?$/.test(href || '') ? [{ path: `socialLinks.${i}.href`, name: label.vi }] : []));

// Tên đầy đủ của một ô: "Bản đồ › Cầu Chà Và › Tên điểm".
export function trailOf(doc, path) {
  let trail = [];
  eachField(doc, (field) => {
    if (field.path === path) trail = field.trail;
  });
  return [locate(path)?.section.title, ...(trail.length ? trail : [nodeAt(path)?.label])].filter(Boolean).join(' › ');
}
