// Trong khung xem thử: rê chuột thì khoanh chỗ sửa được, bấm vào thì trang quản trị nhảy tới đúng ô.
// Trang tách chữ thành từng từ, từng dòng, số thì thành bánh xe chữ số; nên không so từng phần tử mà đi từ
// chỗ bấm lên phần tử cha, tới khi chữ bên trong khớp (gần) trọn một ô.
import { locate } from '../../content/model.js';

const squeeze = (text) => String(text || '').normalize('NFC').replace(/[\s\u00a0\u200b]+/g, '').toLowerCase();
const pathOf = (src) => (src.startsWith('blob:') || src.startsWith('data:') ? src : new URL(src, window.location.href).pathname);
const MIN_SHARE = 0.45; // chữ của ô phải chiếm ít nhất chừng này trong phần tử (có chỗ in chữ hai lần: một cho mắt, một cho trình đọc)
const MAX_TEXT = 1600;
const MAX_AREA = 0.35; // khớp một phần thì phần tử không được lớn quá chừng này màn hình

function indexFields(fields) {
  const texts = new Map();
  const images = new Map();
  const add = (map, key, field) => key && map.set(key, [...(map.get(key) || []), field]);
  for (const field of fields) {
    if (field.src) add(images, pathOf(field.src), field);
    else add(texts, squeeze(field.text), field);
  }
  return { texts, images };
}

// Nhiều ô cùng một câu: chọn ô thuộc đúng phần trang đang bấm.
function nearest(fields, el) {
  return (
    fields.find(({ path }) => {
      const sel = locate(path)?.block.at.sel;
      return sel && [...document.querySelectorAll(sel)].some((box) => box.contains(el));
    }) || fields[0]
  );
}

function imageOf(el) {
  if (el.tagName === 'IMG') return el.currentSrc || el.src;
  return getComputedStyle(el).backgroundImage.match(/^url\("?(.+?)"?\)/)?.[1];
}

const isLarge = (el) => {
  const { width, height } = el.getBoundingClientRect();
  return width * height > window.innerWidth * window.innerHeight * MAX_AREA;
};

function find({ target, clientX: x, clientY: y }, { texts, images }) {
  for (let node = target; node && node !== document.body; node = node.parentElement) {
    for (const words of [node.textContent, node.getAttribute('aria-label')]) {
      const text = squeeze(words);
      if (!text || text.length > MAX_TEXT) continue;
      let hit = texts.has(text) ? text : '';
      if (!hit && !isLarge(node)) {
        for (const key of texts.keys()) {
          if (key.length > Math.max(2, hit.length) && key.length >= text.length * MIN_SHARE && text.includes(key)) hit = key;
        }
      }
      if (hit) return { el: node, field: nearest(texts.get(hit), node) };
    }
    if (squeeze(node.textContent).length > MAX_TEXT) break;
  }
  // Ảnh thường nằm dưới lớp phủ: xét cả những ảnh cùng khối đang nằm ngay chỗ con trỏ.
  let depth = 0;
  for (let node = target; node && depth < 5; node = node.parentElement, depth += 1) {
    for (const box of [node, ...node.querySelectorAll('img')]) {
      const r = box.getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      const src = imageOf(box);
      const hit = src && images.get(pathOf(src));
      if (hit) return { el: box, field: nearest(hit, box) };
    }
  }
  return null;
}

export function createPicker() {
  let index = indexFields([]);
  let onPick = null;
  let hovered = null;

  const frame = document.createElement('div');
  frame.className = 'ls-pick-frame';
  document.body.append(frame);
  const outline = (el) => {
    hovered = el;
    frame.classList.toggle('is-on', Boolean(el));
    if (!el) return;
    const r = el.getBoundingClientRect();
    Object.assign(frame.style, { left: `${r.left - 6}px`, top: `${r.top - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` });
  };

  document.addEventListener('pointerover', (event) => {
    if (!onPick || event.pointerType === 'touch') return;
    const hit = find(event, index);
    if (hit?.el !== hovered) outline(hit?.el || null);
  });
  document.addEventListener('scroll', () => hovered && outline(null), { passive: true, capture: true });
  document.documentElement.addEventListener('pointerleave', () => outline(null));

  // Chặn ở pha capture để nút, liên kết bên dưới không chạy. Chỗ nào không thuộc ô nào thì trang vẫn chạy như thường.
  document.addEventListener(
    'click',
    (event) => {
      if (!onPick || !event.isTrusted) return;
      const hit = find(event, index);
      if (!hit) return;
      event.preventDefault();
      event.stopPropagation();
      onPick({ path: hit.field.path, lang: hit.field.lang });
    },
    true
  );

  return {
    update(fields, pick) {
      index = indexFields(fields);
      onPick = pick;
      if (!pick) outline(null);
    },
    // Khoanh chỗ đang sửa trong chốc lát.
    async flash(text, src) {
      const want = text ? squeeze(text) : '';
      const boxes = src ? [...document.images].filter((img) => pathOf(img.currentSrc || img.src) === pathOf(src)) : [];
      if (want) {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
        for (let el = walker.nextNode(); el; el = walker.nextNode()) if (squeeze(el.textContent) === want) boxes.push(el);
      }
      const visible = boxes.reverse().find((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.left < window.innerWidth && r.right > 0;
      });
      if (!visible) return;
      outline(visible);
      await new Promise((done) => setTimeout(done, 1400));
      if (hovered === visible) outline(null);
    },
  };
}
