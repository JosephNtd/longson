// Trong khung xem thử: rê chuột thì khoanh chỗ sửa được, bấm vào thì trang quản trị nhảy tới đúng ô.
// Nhìn đủ các lớp ngay chỗ trỏ, từ trên xuống: trỏ trúng chữ hoặc ảnh của ô nào thì lấy ô đó. Không trúng gì
// thì đi từ chỗ trỏ lên phần tử cha, tới khi chữ bên trong khớp (gần) trọn một ô (trang tách chữ thành từng
// từ, từng dòng, số thì thành bánh xe chữ số, nên không so từng phần tử được).
import { locate } from '../../content/model.js';

const squeeze = (text) => String(text || '').normalize('NFC').replace(/[\s\u00a0\u200b]+/g, '').replace(/[–—]/g, '-').toLowerCase();
const pathOf = (src) => (src.startsWith('blob:') || src.startsWith('data:') ? src : new URL(src, window.location.href).pathname);
const MIN_SHARE = 0.45; // chữ của ô phải chiếm ít nhất chừng này trong phần tử (có chỗ in chữ hai lần: một cho mắt, một cho trình đọc)
const MAX_TEXT = 1600;
const MAX_AREA = 0.35; // khớp một phần thì phần tử không được lớn quá chừng này màn hình
const MIN_OPACITY = 0.2; // mờ hơn chừng này coi như chưa hiện: các bước của một cảnh thường nằm chồng lên nhau
const RESCAN_MS = 400;
const SLACK = 6; // trỏ lệch khỏi chữ chừng này px vẫn tính là trúng
const CONTROL = 'a, button, input, summary, [role="button"], [role="tab"]';

// Chữ của một phần tử, đã gọn để so. Dài hơn mọi ô thì khỏi so. Chỗ nào chữ trên trang không đọc ra được đúng câu
// trong ô (chữ cái nằm xen kẽ, chỉ có biểu tượng, đổi cách viết) thì component ghi sẵn câu đó vào data-words.
const wordsOf = (el) => {
  const words = el.dataset?.words || el.textContent;
  return words.length > MAX_TEXT ? '' : squeeze(words);
};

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

// Phần tử nằm đúng phần trang mà ô đó thuộc về.
function isInPlace({ path }, el) {
  const { map, sel } = locate(path).block.at;
  if (map) return Boolean(el.closest('.ls-map-modal-shell'));
  return [...document.querySelectorAll(sel)].some((box) => box.contains(el));
}

// Nhiều ô cùng một câu: chọn ô thuộc đúng phần trang đang bấm.
const nearest = (fields, el) => fields.find((field) => isInPlace(field, el)) || fields[0];

// Vài chữ trong một câu có khi trùng trọn một ô khác ("Long Sơn" trong tên mốc): lấy ô của cả câu.
function wholeText(el, texts) {
  let hit = { el, field: nearest(texts.get(wordsOf(el)), el) };
  if (isInPlace(hit.field, el)) return hit;
  for (let box = el.parentElement; box && wordsOf(box); box = box.parentElement) {
    const field = texts.get(wordsOf(box))?.find((f) => isInPlace(f, box));
    if (field && field.path !== hit.field.path) hit = { el: box, field };
  }
  return hit;
}

function imageOf(el) {
  if (el.tagName === 'IMG') return el.currentSrc || el.src;
  return getComputedStyle(el).backgroundImage.match(/^url\("?(.+?)"?\)/)?.[1];
}

const isLarge = (el) => {
  const { width, height } = el.getBoundingClientRect();
  return width * height > window.innerWidth * window.innerHeight * MAX_AREA;
};

function isShown(el) {
  let opacity = 1;
  for (let node = el; node; node = node.parentElement) opacity *= getComputedStyle(node).opacity;
  return opacity >= MIN_OPACITY;
}

const isOpaque = (el) => {
  const [, , , alpha = 1] = getComputedStyle(el).backgroundColor.match(/[\d.]+/g).map(Number);
  return alpha > 0.9;
};

// Nhãn trang trí được đặt cho chuột đi xuyên qua (pointer-events: none). Nhãn, ảnh nào có ô sửa thì đánh dấu để
// nhận chuột (preview.css). Chỉ đánh dấu phần tử trong cùng, vì phần tử bọc ngoài to hơn chữ nhiều.
function markLabels({ texts, images }) {
  const isWord = (el) => texts.has(wordsOf(el));
  for (const el of document.body.querySelectorAll('*')) {
    if (el instanceof SVGSVGElement) continue; // nhận chuột trên cả khung hình chứ không riêng chỗ có chữ
    const isMine = el.tagName === 'IMG' ? images.has(pathOf(el.currentSrc || el.src)) : isWord(el) && ![...el.children].some(isWord);
    if (!isMine) continue;
    if (!isShown(el)) delete el.dataset.lsPick; // nhãn đang ẩn mà nhận chuột thì che mất nút bên dưới
    else if (getComputedStyle(el).pointerEvents === 'none') el.dataset.lsPick = '';
  }
}

function isOnText(el, x, y) {
  if (el instanceof SVGElement) return el instanceof SVGTextContentElement; // chữ trong SVG chỉ nhận chuột ngay trên chữ
  const range = document.createRange();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    range.selectNode(walker.currentNode);
    if ([...range.getClientRects()].some((r) => x > r.left - SLACK && x < r.right + SLACK && y > r.top - SLACK && y < r.bottom + SLACK)) return true;
  }
  return false;
}

function find({ target, clientX: x, clientY: y }, { texts, images }) {
  const layers = document.elementsFromPoint(x, y).filter(isShown); // trên trước, dưới sau
  const control = target.closest?.(CONTROL);
  for (const el of layers) {
    if (texts.has(wordsOf(el)) && isOnText(el, x, y)) return wholeText(el, texts);
    const src = imageOf(el);
    const photos = src && images.get(pathOf(src));
    if (photos) return { el, field: nearest(photos, el) };
    if (el === control || isOpaque(el)) break; // lớp dưới bị che, hoặc người dùng đang bấm một nút thật
  }

  for (let node = isShown(target) ? target : layers[0]; node && node !== document.body; node = node.parentElement) {
    // aria-label của nút là lời tả nút ("Mở bản đồ…"), của cả một vùng lớn là tên vùng: đều không phải chữ ở chỗ đang bấm
    const label = node === control || isLarge(node) ? '' : squeeze(node.getAttribute('aria-label'));
    for (const text of [wordsOf(node), label]) {
      if (!text) continue;
      let hit = texts.has(text) ? text : '';
      if (!hit && !isLarge(node) && (text === label || isOnText(node, x, y))) {
        for (const key of texts.keys()) {
          if (key.length > Math.max(2, hit.length) && key.length >= text.length * MIN_SHARE && text.includes(key)) hit = key;
        }
      }
      if (hit) return { el: node, field: nearest(texts.get(hit), node) };
    }
    if (node === control || squeeze(node.textContent).length > MAX_TEXT) break; // chữ ngoài nút không liên quan tới nút
  }
  // Ảnh thường nằm dưới lớp phủ: xét cả những ảnh cùng khối đang nằm ngay chỗ con trỏ.
  let depth = 0;
  for (let node = target; node && depth < 5; node = node === control ? null : node.parentElement, depth += 1) {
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
  let markedAt = 0;

  // Trang dựng thêm, gỡ bớt nhiều thứ khi cuộn nên thỉnh thoảng đánh dấu lại.
  const look = (event) => {
    if (event.timeStamp - markedAt > RESCAN_MS) {
      markLabels(index);
      markedAt = event.timeStamp;
    }
    return find(event, index);
  };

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

  // Nhãn cho chuột đi xuyên qua thì không báo pointerover, nên theo từng bước chuột đi, mỗi khung hình dò một lần.
  let last = null;
  document.addEventListener('pointermove', (event) => {
    if (!onPick || event.pointerType === 'touch') return;
    if (!last) {
      requestAnimationFrame(() => {
        const hit = onPick && look(last);
        last = null;
        if ((hit?.el || null) !== hovered) outline(hit?.el || null);
      });
    }
    last = event;
  });
  document.addEventListener('scroll', () => hovered && outline(null), { passive: true, capture: true });
  document.documentElement.addEventListener('pointerleave', () => outline(null));

  // Chặn ở pha capture để nút, liên kết bên dưới không chạy. Chỗ nào không thuộc ô nào thì trang vẫn chạy như thường.
  document.addEventListener(
    'click',
    (event) => {
      if (!onPick || !event.isTrusted) return;
      const hit = look(event);
      if (!hit) return;
      event.preventDefault();
      event.stopPropagation();
      onPick({ path: hit.field.path, lang: hit.field.lang, line: hit.field.line });
    },
    true
  );

  return {
    setFields(fields) {
      index = indexFields(fields);
      markedAt = 0;
    },
    setPick(pick) {
      onPick = pick;
      document.documentElement.classList.toggle('is-picking', Boolean(pick));
      if (!pick) outline(null);
    },
    // Khoanh chỗ đang sửa trong chốc lát.
    async flash(text, src) {
      const want = text ? squeeze(text) : '';
      const boxes = src ? [...document.images].filter((img) => pathOf(img.currentSrc || img.src) === pathOf(src)) : [];
      if (want) {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
        for (let el = walker.nextNode(); el; el = walker.nextNode()) if (wordsOf(el) === want) boxes.push(el);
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
