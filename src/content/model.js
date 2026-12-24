// Đọc, kiểm tra, so sánh, trộn và ghi nội dung theo schema.js. JS thuần: trang quản trị, máy chủ
// (server/admin) và lúc build (vite.config.js) cùng dùng, để cả ba luôn hiểu nội dung giống nhau.
//
// Trong bộ nhớ, hai ngôn ngữ gộp thành MỘT cây: ô có bản dịch là { vi, en, stale }, ô khác là giá trị trơn.
// Nhờ vậy thêm, xoá, đổi thứ tự phần tử luôn đụng cả hai bản cùng lúc, không lệch vị trí.
// stale = đã sửa tiếng Việt nhưng chưa xem lại bản Anh.
import { NHA_LON_ID, ROOT, SECTIONS } from './schema.js';

export const FILES = {
  vi: 'src/content/story.vi.json',
  en: 'src/content/story.en.json',
  waypoints: 'src/content/waypoints.json',
  review: 'src/content/review.json',
};
export const UPLOAD_DIR = '/images/uploads/';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
export const isTranslated = (node) => (node.kind === 'text' || node.kind === 'lines') && node.max.length > 1;
const isBlank = (v) => (Array.isArray(v) ? v.every((s) => !s) : v === undefined || v === null || v === '');
const emptyOf = (node) => (node.kind === 'lines' ? Array(node.count).fill('') : '');
// Giới hạn độ dài của vài ô tuỳ vào phần tử chứa nó (ghi chú một dòng, ghi chú nhiều dòng).
export const fit = (node, item) => {
  const max = node.maxFor?.(item || {});
  return max ? { ...node, max } : node;
};
// Vài ô đi thành bộ với ô khác (partOf): kinh độ với vĩ độ, chiều rộng và cao với ảnh logo.
// Bộ nào cũng sửa, so sánh, trộn một lượt.
export const unitKeys = (fields, key) => [key, ...Object.keys(fields).filter((k) => fields[k].partOf === key)];

// Dấu nhận biết một câu tiếng Việt, để review.json nhớ được câu nào chờ xem lại bản Anh mà không cần
// ghi đường dẫn (đường dẫn đổi khi thêm bớt phần tử). Thuật toán cyrb53, không dùng cho bảo mật.
export function textKey(value) {
  const s = Array.isArray(value) ? value.join('\n') : String(value ?? '');
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

// ---------- JSON ↔ cây gộp ----------
function join(node, vi, en, stale) {
  if (node.kind === 'group') {
    const out = {};
    for (const [key, child] of Object.entries(node.fields)) {
      if (vi?.[key] === undefined && child.optional) continue;
      out[key] = join(child, vi?.[key], en?.[key], stale);
    }
    return out;
  }
  if (node.kind === 'list') return (Array.isArray(vi) ? vi : []).map((item, i) => join(node.item, item, en?.[i], stale));
  if (!isTranslated(node)) return vi;
  const leaf = { vi: vi ?? emptyOf(node), en: en ?? emptyOf(node) };
  if (stale.has(textKey(leaf.vi)) && !isBlank(leaf.en)) leaf.stale = true;
  return leaf;
}

// Trả về [bản Việt, bản Anh hoặc undefined]. Khoá luôn theo thứ tự trong schema nên mỗi lần ghi chỉ
// đổi đúng chỗ đã sửa.
function split(node, value, stale) {
  if (node.kind === 'group') {
    const vi = {};
    const en = {};
    for (const [key, child] of Object.entries(node.fields)) {
      if (value?.[key] === undefined) continue;
      const [v, e] = split(child, value[key], stale);
      vi[key] = v;
      if (e !== undefined) en[key] = e;
    }
    return [vi, Object.keys(en).length ? en : undefined];
  }
  if (node.kind === 'list') {
    const pairs = value.map((item) => split(node.item, item, stale));
    const en = pairs.map(([, e]) => e ?? {});
    return [pairs.map(([v]) => v), pairs.some(([, e]) => e !== undefined) ? en : undefined];
  }
  if (!isTranslated(node)) return [value, undefined];
  if (value.stale && !isBlank(value.en)) stale.add(textKey(value.vi));
  return [value.vi, isBlank(value.en) ? undefined : value.en];
}

// Hai bản đúng như viết trong file, điểm bản đồ ghép chung vào cây.
function trees(files) {
  const read = (key) => JSON.parse(files[FILES[key]]);
  const places = read('waypoints');
  return {
    vi: { ...read('vi'), waypoints: places.map(({ en, ...rest }) => rest) },
    en: { ...read('en'), waypoints: places.map((p) => p.en) },
  };
}

export function fromFiles(files) {
  const { vi, en } = trees(files);
  return join(ROOT, vi, en, new Set(JSON.parse(files[FILES.review]).stale));
}

export function toStory(doc) {
  const [{ waypoints, ...vi }, enAll = {}] = split(ROOT, doc, new Set());
  const { waypoints: enPlaces = [], ...en } = enAll;
  return {
    vi,
    en,
    waypoints: waypoints.map((p, i) => (enPlaces[i] && Object.keys(enPlaces[i]).length ? { ...p, en: enPlaces[i] } : p)),
  };
}

export function toFiles(doc) {
  const stale = new Set();
  split(ROOT, doc, stale);
  const { vi, en, waypoints } = toStory(doc);
  const text = (data) => `${JSON.stringify(data, null, 2)}\n`;
  return {
    [FILES.vi]: text(vi),
    [FILES.en]: text(en),
    [FILES.waypoints]: text(waypoints),
    [FILES.review]: text({ stale: [...stale].sort() }),
  };
}

// Có khoá nào trong file mà schema chưa biết không? Ghi lại lúc đó sẽ làm mất khoá ấy.
export function unknownKeys(files) {
  const found = [];
  const walk = (node, value, path) => {
    if (node.kind === 'list' && Array.isArray(value)) value.forEach((item, i) => walk(node.item, item, `${path}.${i}`));
    if (node.kind !== 'group' || !isObject(value)) return;
    for (const key of Object.keys(value)) {
      const at = path ? `${path}.${key}` : key;
      if (!(key in node.fields)) found.push(at);
      else walk(node.fields[key], value[key], at);
    }
  };
  const { vi, en } = trees(files);
  walk(ROOT, vi, '');
  walk(ROOT, en, 'en');
  return found;
}

// Danh sách nào ở bản Anh dài ngắn khác bản Việt? Trang quản trị không gây ra chuyện này, nhưng sửa tay
// một file mà quên file kia thì chữ Anh lệch sang mục khác mà không ai hay.
export function unevenLists(files) {
  const found = [];
  const walk = (node, vi, en, path) => {
    if (en == null) return;
    if (node.kind === 'group') {
      for (const [key, child] of Object.entries(node.fields)) walk(child, vi?.[key], en[key], path ? `${path}.${key}` : key);
    } else if (node.kind === 'list' && Array.isArray(vi)) {
      if (vi.length !== en.length) found.push(`${path}: bản Việt có ${vi.length} mục, bản Anh có ${en.length}`);
      else vi.forEach((item, i) => walk(node.item, item, en[i], `${path}.${i}`));
    }
  };
  const { vi, en } = trees(files);
  walk(ROOT, vi, en, '');
  return found;
}

// ---------- Đi khắp các ô ----------
export const getAt = (doc, path) => path.split('.').reduce((o, key) => o?.[key], doc);

export function setAt(doc, path, value) {
  const [key, ...rest] = path.split('.');
  const next = rest.length ? setAt(doc?.[key] ?? {}, rest.join('.'), value) : value;
  if (Array.isArray(doc)) return doc.map((item, i) => (String(i) === key ? next : item));
  return { ...doc, [key]: next };
}

export function nodeAt(path) {
  return path.split('.').reduce((node, key) => (node?.kind === 'list' ? node.item : node?.fields?.[key]), ROOT);
}

const itemTitle = (node, item, i) => node.title?.(item) || `${node.item.label} ${i + 1}`;

// Gọi visit({ path, node, value, trail }) cho mọi ô sửa được. trail là đường đi bằng tên gọi.
export function eachField(doc, visit, from = '') {
  const walk = (node, value, path, trail) => {
    if ((value === undefined && node.optional) || node.partOf) return;
    if (node.kind === 'group') {
      for (const [key, child] of Object.entries(node.fields)) {
        walk(child, value?.[key], path ? `${path}.${key}` : key, trail);
      }
    } else if (node.kind === 'list') {
      (value || []).forEach((item, i) => walk(node.item, item, `${path}.${i}`, [...trail, itemTitle(node, item, i)]));
    } else if (node.kind !== 'fixed') {
      visit({ path, node, value, trail: [...trail, node.label] });
    }
  };
  walk(from ? nodeAt(from) : ROOT, from ? getAt(doc, from) : doc, from, []);
}

// Giá trị ở cùng ô đó trong một bản khác. Phần tử của danh sách tìm theo mã chứ không theo vị trí,
// nên đổi thứ tự xong vẫn so đúng. Không có ở bản kia (phần tử mới thêm) thì trả về undefined.
export function counterpart(doc, other, path) {
  let [node, here, there] = [ROOT, doc, other];
  for (const key of path.split('.')) {
    if (node?.keyBy) {
      const id = here?.[key]?.[node.keyBy];
      there = there?.find?.((item) => item[node.keyBy] === id);
    } else {
      there = there?.[key];
    }
    here = here?.[key];
    node = node?.kind === 'list' ? node.item : node?.fields?.[key];
    if (there === undefined) return undefined;
  }
  return there;
}

// Ô này nằm ở mục nào, khối nào của trang quản trị.
export function locate(path) {
  let best = null;
  for (const section of SECTIONS) {
    section.blocks.forEach((block, index) => {
      for (const p of block.paths) {
        if ((path === p || path.startsWith(`${p}.`)) && (!best || p.length > best.length)) best = { section, block, index, length: p.length };
      }
    });
  }
  return best;
}

// ---------- Kiểm tra ----------
// Trả về các lỗi { path, message, lang?, missing?, soft?, broken? }. missing: ô bắt buộc còn trống.
// soft: trang vẫn chạy được (chữ quá dài, thừa dấu cách). broken: sai khuôn, không phải do người nhập.
// Trang quản trị không cho xuất bản khi còn bất kỳ lỗi nào; lúc build thì lỗi soft chỉ cảnh báo.
const IMAGE = /^\/(images|long-son-map\/assets)\/[\w-]+(\/[\w.-]+)*\.(webp|jpe?g|png)$/i;
const badText = (s) => /[\u0000-\u0009\u000b-\u001f]|\n/.test(s);

function checkText(value, max, keepEnd) {
  if (typeof value !== 'string') return ['Phải là chữ.', 'broken'];
  if (badText(value)) return ['Không xuống dòng trong ô này.'];
  if (!keepEnd && value !== value.trim()) return ['Thừa dấu cách ở đầu hoặc cuối.', 'soft'];
  const n = [...value].length;
  return n > max ? [`Dài ${n} ký tự, tối đa ${max}.`, 'soft'] : null;
}

export function validate(doc) {
  const issues = [];
  const walk = (node, value, path) => {
    const at = node.partOf ? path.replace(/[^.]+$/, node.partOf) : path; // lỗi của ô đi kèm báo ở ô chính
    const fail = (message, lang, kind) => {
      if (issues.some((i) => i.path === at && i.message === message && i.lang === lang)) return;
      issues.push({ path: at, message, ...(lang ? { lang } : {}), ...(kind ? { [kind]: true } : {}) });
    };
    if (value === undefined && node.optional) return;

    if (node.kind === 'group') {
      if (!isObject(value)) return void fail('Thiếu phần này.', undefined, 'broken');
      for (const key of Object.keys(value)) if (!(key in node.fields)) fail(`Trường lạ: ${key}`, undefined, 'broken');
      for (const [key, child] of Object.entries(node.fields)) walk(fit(child, value), value[key], path ? `${path}.${key}` : key);
    } else if (node.kind === 'list') {
      if (!Array.isArray(value)) return void fail('Thiếu danh sách này.', undefined, 'broken');
      if (value.length < node.min) fail(`Cần ít nhất ${node.min} ${node.noun || 'mục'}.`);
      if (value.length > node.max) fail(`Nhiều nhất ${node.max} ${node.noun || 'mục'}.`);
      value.forEach((item, i) => walk(node.item, item, `${path}.${i}`));
      if (node.keyBy) {
        const keys = value.map((item) => item?.[node.keyBy]);
        const twice = keys.findIndex((k, i) => keys.indexOf(k) !== i);
        if (twice >= 0) issues.push({ path: `${path}.${twice}.${node.keyBy}`, message: node.keyBy === 'side' ? 'Hai chú thích trùng một vị trí.' : 'Trùng mã với mục khác.' });
      }
    } else if (node.kind === 'text') {
      const both = isTranslated(node) ? value : { vi: value };
      if (both === undefined || isBlank(both.vi)) {
        if (!node.optional) fail('Chưa có nội dung.', 'vi', 'missing');
      } else {
        const wrong = checkText(both.vi, node.max[0], node.keepEnd);
        if (wrong) fail(wrong[0], 'vi', wrong[1]);
      }
      if (both && !isBlank(both.en)) {
        const wrong = checkText(both.en, node.max[1], node.keepEnd);
        if (wrong) fail(wrong[0], 'en', wrong[1]);
      }
    } else if (node.kind === 'lines') {
      for (const [lang, max] of [['vi', node.max[0]], ['en', node.max[1]]]) {
        const rows = value?.[lang];
        if (lang === 'en' && isBlank(rows)) continue;
        if (!Array.isArray(rows) || rows.length !== node.count || rows.some((s) => !s)) {
          fail(`Cần đủ ${node.count} dòng.`, lang, 'missing');
          continue;
        }
        const wrong = rows.map((s) => checkText(s, max)).find(Boolean);
        if (wrong) fail(wrong[0], lang, wrong[1]);
      }
    } else if (node.kind === 'image') {
      if (isBlank(value)) fail('Chưa có ảnh.', undefined, 'missing');
      else if (typeof value !== 'string' || value.includes('..') || !IMAGE.test(value)) fail('Đường dẫn ảnh không hợp lệ.');
    } else if (node.kind === 'link') {
      if (isBlank(value)) {
        if (!node.optional) fail('Chưa có đường dẫn.', undefined, 'missing');
      } else {
        let url = null;
        try {
          url = new URL(value);
        } catch {
          // để url = null
        }
        if (typeof value !== 'string' || url?.protocol !== 'https:' || /\s/.test(value)) fail('Đường dẫn phải bắt đầu bằng https://');
      }
    } else if (node.kind === 'number') {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < node.min || value > node.max) {
        fail(node.outside || `Phải là số từ ${node.min} đến ${node.max}.`);
      }
    } else if (node.kind === 'choice') {
      if (!node.options.some(([v]) => v === value)) fail('Chưa chọn.');
    } else if (node.kind === 'fixed') {
      const ok = Array.isArray(node.test) ? node.test.includes(value) : typeof value === 'string' && node.test.test(value);
      if (!ok) fail('Mã cố định bị đổi.', undefined, 'broken');
    }
  };
  walk(ROOT, doc, '');
  if (!doc?.waypoints?.some?.((p) => p?.id === NHA_LON_ID)) issues.push({ path: 'waypoints', message: 'Không được xoá điểm Nhà Lớn.' });
  return issues;
}

// ---------- So sánh ----------
// Mỗi thay đổi: { path, trail, type, lang?, from?, to?, noun? }. type: 'edit' sửa một ô, 'add' | 'remove' |
// 'move' phần tử của danh sách, 'review' chỉ đánh dấu đã xem lại bản Anh.
export function diff(before, after) {
  const changes = [];
  const edit = (path, trail, from, to, lang) => {
    if (!same(from, to)) changes.push({ path, trail, type: 'edit', from, to, ...(lang ? { lang } : {}) });
  };
  const walk = (node, a, b, path, trail) => {
    if (same(a, b)) return;
    if (node.kind === 'group') {
      for (const [key, child] of Object.entries(node.fields)) {
        if (child.kind === 'fixed' || child.partOf) continue;
        const at = path ? `${path}.${key}` : key;
        const unit = unitKeys(node.fields, key);
        const leaf = child.kind !== 'group' && child.kind !== 'list';
        const here = leaf ? [...trail, child.label] : trail;
        if (unit.length === 1) walk(child, a?.[key], b?.[key], at, here);
        else if (!same(unit.map((k) => a?.[k]), unit.map((k) => b?.[k]))) changes.push({ path: at, trail: here, type: 'edit', from: a?.[key], to: b?.[key] });
      }
    } else if (node.kind === 'list') {
      const was = a || [];
      const now = b || [];
      if (!node.keyBy) {
        now.forEach((item, i) => walk(node.item, was[i], item, `${path}.${i}`, [...trail, itemTitle(node, item, i)]));
        return;
      }
      const key = (item) => item[node.keyBy];
      const old = new Map(was.map((item) => [key(item), item]));
      const kept = new Set(now.map(key));
      was.forEach((item, i) => {
        if (!kept.has(key(item))) changes.push({ path, trail: [...trail, itemTitle(node, item, i)], type: 'remove', noun: node.noun });
      });
      now.forEach((item, i) => {
        const here = [...trail, itemTitle(node, item, i)];
        if (old.has(key(item))) walk(node.item, old.get(key(item)), item, `${path}.${i}`, here);
        else changes.push({ path: `${path}.${i}`, trail: here, type: 'add', noun: node.noun });
      });
      const order = was.map(key).filter((k) => kept.has(k));
      if (!same(order, now.map(key).filter((k) => old.has(k)))) changes.push({ path, trail: [...trail, node.label], type: 'move' });
    } else if (isTranslated(node)) {
      const before = changes.length;
      edit(path, trail, a?.vi, b?.vi, 'vi');
      edit(path, trail, a?.en, b?.en, 'en');
      if (changes.length === before && a?.stale && !b?.stale) changes.push({ path, trail, type: 'review' });
    } else {
      edit(path, trail, a, b);
    }
  };
  walk(ROOT, before, after, '', []);
  return changes;
}

// ---------- Trộn hai bản cùng sửa từ một gốc ----------
// Chỉ một bên sửa thì lấy bên đó. Cả hai cùng sửa một ô thì tạm lấy bản của mình và ghi vào conflicts.
export function merge(base, mine, theirs) {
  const conflicts = [];
  const pick = (b, m, t, note) => {
    if (same(m, t) || same(b, t)) return m;
    if (same(b, m)) return t;
    conflicts.push({ ...note, mine: m, theirs: t });
    return m;
  };
  const walk = (node, b, m, t, path, trail) => {
    if (same(m, t) || same(b, t)) return m;
    if (same(b, m)) return t;
    if (node.kind === 'group' && isObject(m) && isObject(t)) {
      const out = {};
      for (const [key, child] of Object.entries(node.fields)) {
        if (child.partOf) continue;
        const at = path ? `${path}.${key}` : key;
        const here = [...trail, child.label].filter(Boolean);
        const unit = unitKeys(node.fields, key);
        const values = unit.length === 1
          ? [walk(child, b?.[key], m[key], t[key], at, here)]
          : pick(...[b, m, t].map((o) => unit.map((k) => o?.[k])), { path: at, trail: here, unit });
        unit.forEach((k, i) => {
          if (values[i] !== undefined) out[k] = values[i];
        });
      }
      return out;
    }
    if (node.kind === 'list' && Array.isArray(m) && Array.isArray(t)) {
      if (!node.keyBy) return m.map((item, i) => walk(node.item, b?.[i], item, t[i], `${path}.${i}`, [...trail, itemTitle(node, item, i)]));
      const key = (item) => item[node.keyBy];
      const by = (items) => new Map((items || []).map((item) => [key(item), item]));
      const [inB, inM, inT] = [by(b), by(m), by(t)];
      const moved = !same((b || []).map(key).filter((k) => inM.has(k)), m.map(key).filter((k) => inB.has(k)));
      const [lead, other] = moved ? [m, t] : [t, m]; // giữ thứ tự của bên có đổi thứ tự
      const keys = lead.map(key);
      other.forEach((item, i) => {
        if (keys.includes(key(item))) return;
        const before = i > 0 ? keys.indexOf(key(other[i - 1])) : -1;
        keys.splice(before + 1, 0, key(item));
      });
      const out = [];
      for (const k of keys) {
        const [ib, im, it] = [inB.get(k), inM.get(k), inT.get(k)];
        const title = [...trail, itemTitle(node, im || it, out.length)];
        // Một bên xoá, bên kia để nguyên: xoá. Một bên xoá, bên kia có sửa: giữ lại, thà thừa hơn mất.
        if (ib && !im && same(ib, it)) continue;
        if (ib && !it && same(ib, im)) continue;
        out.push(im && it ? walk(node.item, ib, im, it, `${path}.${out.length}`, title) : im || it);
      }
      return out;
    }
    if (isTranslated(node) && isObject(m) && isObject(t)) {
      const out = {
        vi: pick(b?.vi, m.vi, t.vi, { path, trail, lang: 'vi' }),
        en: pick(b?.en, m.en, t.en, { path, trail, lang: 'en' }),
      };
      if ((m.stale && same(out.vi, m.vi)) || (t.stale && same(out.vi, t.vi)) || (!same(out.vi, b?.vi) && same(out.en, b?.en))) out.stale = true;
      return out;
    }
    return pick(b, m, t, { path, trail });
  };
  return { doc: walk(ROOT, base, mine, theirs, '', []), conflicts };
}

// Chọn bản của người kia cho một chỗ xung đột.
export function takeTheirs(doc, { path, lang, unit, theirs }) {
  if (!unit) return setAt(doc, lang ? `${path}.${lang}` : path, theirs);
  return unit.reduce((d, key, i) => setAt(d, path.replace(/[^.]+$/, key), theirs[i]), doc);
}
