import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Ghi nhớ người dùng đang đọc tới đâu trước khi đổi ngôn ngữ, để dựng lại trang xong thì
// đưa họ về đúng đoạn đó. Bản tiếng Anh dài ngắn khác bản tiếng Việt, nên không giữ số pixel
// mà giữ "đang ở section nào, đã đọc được bao nhiêu phần của section đó".
const ANCHOR_IDS = ['chapter-01', 'chapter-03', 'chapter-04', 'chapter-05', 'chapter-epilogue', 'act-sunset'];

function absoluteTop(el) {
  return el.getBoundingClientRect().top + window.scrollY;
}

export function captureReadingPosition() {
  if (typeof window === 'undefined') return null;
  const y = window.scrollY;
  // Còn trong vùng hero (cao bằng nhau ở hai ngôn ngữ): giữ nguyên số pixel.
  if (y < window.innerHeight * 0.9) return { type: 'absolute', y };

  let anchor = null;
  for (const id of ANCHOR_IDS) {
    const el = document.getElementById(id);
    if (!el) continue;
    const top = absoluteTop(el);
    if (top <= y + 1) anchor = { id, top, height: Math.max(1, el.offsetHeight) };
  }
  if (!anchor) return { type: 'absolute', y };
  return { type: 'anchor', id: anchor.id, ratio: (y - anchor.top) / anchor.height };
}

export function restoreReadingPosition(point, lenis) {
  if (!point || typeof window === 'undefined') return;
  let y = point.y || 0;
  if (point.type === 'anchor') {
    const el = document.getElementById(point.id);
    if (el) y = absoluteTop(el) + point.ratio * Math.max(1, el.offsetHeight);
  }
  const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  y = Math.min(maxY, Math.max(0, Math.round(y)));

  if (lenis) {
    lenis.scrollTo(y, { immediate: true, force: true });
  } else {
    window.scrollTo(0, y);
  }
  ScrollTrigger.update();
}
