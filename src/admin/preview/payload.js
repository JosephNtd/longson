// Nội dung gửi sang khung xem thử: như lúc xuất bản, nhưng ô còn trống được điền tạm để trang vẫn dựng
// được, và ảnh chưa đưa lên thì trỏ tới ảnh trên máy.
import { eachField, isTranslated, locate, toStory } from '../../content/model.js';
import { ROOT } from '../../content/schema.js';

const NO_PHOTO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><path fill="#ddd6c6" d="M0 0h400v300H0z"/><path fill="none" stroke="#8b8576" stroke-width="6" d="M150 190l35-45 25 30 15-18 25 33zM240 115a10 10 0 1 0 .1 0"/></svg>'
)}`;

function fill(node, value, urls) {
  if (value === undefined && node.optional) return undefined;
  if (node.kind === 'group') {
    return Object.fromEntries(Object.entries(node.fields).map(([key, child]) => [key, fill(child, value?.[key], urls)]));
  }
  if (node.kind === 'list') return (value || []).map((item) => fill(node.item, item, urls));
  if (node.kind === 'image') return urls.get(value)?.url || value || NO_PHOTO;
  if (node.kind === 'link') return /^https:\/\//.test(value) ? value : '';
  if (node.kind === 'number') return Number.isFinite(value) ? value : node.min;
  if (node.kind === 'lines') return { vi: value?.vi?.map((s) => s || '…') ?? Array(node.count).fill('…'), en: value?.en?.every(Boolean) ? value.en : [] };
  if (node.kind === 'text') return isTranslated(node) ? { vi: value?.vi || '…', en: value?.en || '' } : value || '…';
  return value;
}

export const previewStory = (doc, urls) => toStory(fill(ROOT, doc, urls));

// Danh sách { path, lang, text } và { path, src } để khung xem thử biết chữ, ảnh nào thuộc ô nào.
export function previewFields(doc, urls, lang) {
  const fields = [];
  eachField(doc, ({ path, node, value }) => {
    if (node.kind === 'image' && value) fields.push({ path, src: urls.get(value)?.url || value });
    if (node.kind !== 'text' && node.kind !== 'lines') return;
    if (!isTranslated(node)) return void fields.push({ path, lang: 'vi', text: value });
    const own = value?.[lang];
    const shown = lang === 'en' && (Array.isArray(own) ? !own.every(Boolean) : !own) ? value?.vi : own;
    fields.push({ path, lang, text: Array.isArray(shown) ? shown.join(' ') : shown });
    if (Array.isArray(shown)) shown.forEach((text, line) => fields.push({ path, lang, text, line }));
  });
  return fields.filter((f) => (f.src || f.text) && locate(f.path));
}
