import gsap from 'gsap';

// Tiện ích cho các cảnh dài theo cuộn của chương 04.
//
// Vì sao không dùng thẳng timeline GSAP: trong timeline đang scrub, fromTo có stagger chỉ dựng
// trạng thái đầu cho phần tử đầu tiên, và mỗi lần ScrollTrigger.refresh() (App gọi khi chiều cao
// trang đổi) timeline bị revert về markup mà không vẽ lại nếu tiến độ không đổi. Kết quả là chữ,
// dấu chân, sáp... hiện sẵn từ đầu (đã đo ngày 23/12/2026).
// Cách làm ở đây: mỗi cảnh viết một hàm render(p) thuần, tính mọi thứ từ tiến độ p ∈ [0, 1].
// GSAP chỉ tween một object proxy (không đụng DOM) để có độ mượt của scrub.

export const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
export const seg = (p, a, b) => (p <= a ? 0 : p >= b ? 1 : (p - a) / (b - a));
export const lerp = (a, b, t) => a + (b - a) * t;

export const ease = {
  in1: (t) => t * t,
  out1: (t) => 1 - (1 - t) * (1 - t),
  out2: (t) => 1 - (1 - t) ** 3,
  inOut: (t) => t * t * (3 - 2 * t),
  bounce: (t) => {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) {
      const u = t - 1.5 / d1;
      return n1 * u * u + 0.75;
    }
    if (t < 2.5 / d1) {
      const u = t - 2.25 / d1;
      return n1 * u * u + 0.9375;
    }
    const u = t - 2.625 / d1;
    return n1 * u * u + 0.984375;
  },
};

// Ghi style/attribute có nhớ giá trị cũ: render chạy mỗi frame lúc cuộn, phần lớn giá trị không đổi.
export function createWriter() {
  const cache = new WeakMap();
  const memo = (el) => {
    let m = cache.get(el);
    if (!m) {
      m = {};
      cache.set(el, m);
    }
    return m;
  };
  return {
    style(el, prop, value) {
      if (!el) return;
      const m = memo(el);
      const key = `s:${prop}`;
      if (m[key] === value) return;
      m[key] = value;
      el.style.setProperty(prop, value);
    },
    attr(el, name, value) {
      if (!el) return;
      const m = memo(el);
      const key = `a:${name}`;
      if (m[key] === value) return;
      m[key] = value;
      el.setAttribute(name, value);
    },
  };
}

// Gắn render(p) vào một đoạn cuộn. Trả về { getProgress, kill }.
export function bindScrubbedProgress(trigger, render, { start = 'top top', end = 'bottom bottom', scrub = 0.6 } = {}) {
  const proxy = { p: 0 };
  const tween = gsap.to(proxy, {
    p: 1,
    ease: 'none',
    onUpdate: () => render(proxy.p),
    scrollTrigger: {
      trigger,
      start,
      end,
      scrub,
      // refresh() (xoay máy, chiều cao trang đổi) đặt lại tiến độ mà không gọi onUpdate. Không tự vẽ lại
      // thì cảnh nằm im ở trạng thái cũ, có khi là lúc chữ chưa hiện, cho tới lần cuộn kế tiếp.
      onRefresh: () => render(proxy.p),
    },
  });
  render(proxy.p);
  return {
    getProgress: () => proxy.p,
    kill: () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    },
  };
}

export const fmt = (n, d = 2) => Number(n.toFixed(d));
