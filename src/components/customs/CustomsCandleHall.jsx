import { memo, useEffect, useRef, useState } from 'react';
import { bindScrubbedProgress, createWriter, seg } from './scrollScene.js';
import { useI18n } from '../../i18n/I18nContext';

// Cảnh B · "Chánh điện tối": cả gian chìm trong bóng tối, ánh nến soi lên bốn tấm bảng sơn son.
// - Desktop: nến theo con trỏ. Khi chưa rê chuột (hoặc để yên chuột quá POINTER_IDLE_MS),
//   nến tự đi lần lượt qua các tấm chưa thắp đang nằm trong màn hình.
// - Mobile: nến lướt theo dòng đọc; chạm vào tấm nào thì nến tới tấm đó.
// Soi đủ lâu thì tấm bảng được thắp hẳn; thắp đủ bốn thì gian thờ sáng lên và hiện câu
// "không chuông mõ, không kinh kệ". Chữ luôn nằm trong DOM, bóng tối chỉ là lớp phủ aria-hidden.

const LIGHT_TIME = 0.75; // giây soi liên tục để thắp một tấm bảng (con trỏ cầm nến)
const LIGHT_TIME_AUTO = 1.15; // desktop, nến tự đi: soi chậm hơn, như người đứng đọc từng tấm
const LIGHT_DECAY = 0.6; // tốc độ nguội khi nến rời đi (đơn vị/giây)
const POINTER_IDLE_MS = 2600; // để yên chuột lâu hơn mức này thì nến tự đi tiếp
const NAV_CLEARANCE = 76; // phần trên màn hình bị navbar che
const FINE_POINTER_MQ = '(pointer: fine) and (hover: hover)';

function readMatch(query) {
  return typeof window !== 'undefined' && window.matchMedia(query).matches;
}

const CustomsCandleHall = memo(function CustomsCandleHall({ hall, pillars = [], label }) {
  const { t } = useI18n();
  const sectionRef = useRef(null);
  const darkRef = useRef(null);
  const candleRef = useRef(null);
  const silenceRef = useRef(null);
  const boardRefs = useRef([]);
  const [isFinePointer] = useState(() => readMatch(FINE_POINTER_MQ));
  const [isStatic] = useState(() => readMatch('(prefers-reduced-motion: reduce)'));
  const [litMask, setLitMask] = useState(0);
  const [hasPointer, setHasPointer] = useState(false);

  const total = pillars.length;
  const litCount = isStatic ? total : pillars.reduce((n, _, i) => n + ((litMask >> i) & 1), 0);
  const allLit = total > 0 && litCount >= total;

  useEffect(() => {
    if (isStatic) return undefined;
    const section = sectionRef.current;
    const dark = darkRef.current;
    const candle = candleRef.current;
    if (!section || !dark || !candle) return undefined;

    const mqDesktop = window.matchMedia('(min-width: 960px)');
    const boards = boardRefs.current.slice(0, total);
    const acc = boards.map(() => 0);
    const lit = boards.map(() => false);
    let rects = [];
    let silenceY = Infinity;
    let baseR = 220;

    const measure = () => {
      const sr = section.getBoundingClientRect();
      baseR = Math.max(150, Math.min(270, sr.width * 0.17));
      const silenceEl = silenceRef.current;
      silenceY = silenceEl ? silenceEl.getBoundingClientRect().top - sr.top : Infinity;
      rects = boards.map((el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height };
      });
    };

    const pointer = { active: false, cx: 0, cy: 0, last: 0 };
    const tap = { idx: -1, until: 0 };
    const cur = { x: 0, y: 0, ready: false };
    let raf = 0;
    let lastTs = 0;
    let inView = false;
    let pageVisible = !document.hidden;
    // Con trỏ đang cầm nến hay không (khớp class has-pointer, lúc đó CSS ẩn con trỏ thật).
    let steering = false;
    const setSteering = (v) => {
      if (steering === v) return;
      steering = v;
      setHasPointer(v);
    };

    // Tấm chưa thắp đầu tiên đang hiện gần trọn trong màn hình (theo thứ tự đọc).
    const firstUnlitInView = (srTop, vh) => {
      for (let i = 0; i < rects.length; i += 1) {
        const r = rects[i];
        if (!r || lit[i]) continue;
        const top = srTop + r.y;
        const shown = Math.min(top + r.h, vh) - Math.max(top, NAV_CLEARANCE);
        if (shown >= r.h * 0.7) return i;
      }
      return -1;
    };

    // Tấm gần dòng đọc nhất (mobile, hoặc khi không còn tấm chưa thắp trong màn hình).
    const nearestReadingLine = (srTop, vh) => {
      const readY = vh * 0.52 - srTop;
      let idx = -1;
      let best = Infinity;
      rects.forEach((r, i) => {
        if (!r) return;
        const d = Math.abs(r.y + r.h * 0.5 - readY);
        if (d < best) {
          best = d;
          idx = i;
        }
      });
      return idx;
    };

    const markLit = (i) => {
      if (lit[i]) return;
      lit[i] = true;
      boards[i]?.style.setProperty('--glow', '1');
      setLitMask((m) => m | (1 << i));
    };

    const step = (now) => {
      raf = 0;
      const dt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 0.016;
      lastTs = now;

      const sr = section.getBoundingClientRect();
      const vh = window.innerHeight;

      // Ai cầm nến: con trỏ (đang rê), hay nến tự đi (chạm, hoặc tự dạo trên desktop).
      const idle = pointer.active && now - pointer.last > POINTER_IDLE_MS;
      let autoIdx = -1;
      if (!pointer.active || idle) {
        autoIdx = tap.idx >= 0 && now < tap.until ? tap.idx : -1;
        if (autoIdx < 0 && mqDesktop.matches) autoIdx = firstUnlitInView(sr.top, vh);
      }
      const followPointer = pointer.active && (!idle || autoIdx < 0);
      setSteering(followPointer);

      let tx;
      let ty;
      if (followPointer) {
        tx = pointer.cx - sr.left;
        ty = pointer.cy - sr.top;
      } else {
        const idx = autoIdx >= 0 ? autoIdx : nearestReadingLine(sr.top, vh);
        const r = rects[idx];
        if (r) {
          tx = r.x + r.w * 0.5;
          ty = r.y + Math.min(r.h * 0.38, 150);
        } else {
          tx = sr.width * 0.5;
          ty = vh * 0.5 - sr.top;
        }
      }

      if (!cur.ready) {
        cur.x = tx;
        cur.y = ty;
        cur.ready = true;
      }
      const k = 1 - Math.exp(-dt * (followPointer ? 11 : 3.4));
      cur.x += (tx - cur.x) * k;
      cur.y += (ty - cur.y) * k;

      // ánh nến lập loè: bán kính dao động nhẹ, tâm rung rất ít
      const s = now / 1000;
      const flicker =
        1 + 0.045 * Math.sin(s * 13.7) * Math.sin(s * 7.1 + 1.3) + 0.022 * Math.sin(s * 31 + 0.5);
      const jx = Math.sin(s * 9.3) * 1.3;
      const jy = Math.cos(s * 11.1) * 1.1;

      dark.style.setProperty('--cx', `${(cur.x + jx).toFixed(1)}px`);
      dark.style.setProperty('--cy', `${(cur.y + jy).toFixed(1)}px`);
      dark.style.setProperty('--r', `${(baseR * flicker).toFixed(1)}px`);
      candle.style.transform = `translate3d(${cur.x.toFixed(1)}px, ${cur.y.toFixed(1)}px, 0)`;

      for (let i = 0; i < boards.length; i += 1) {
        if (lit[i]) continue;
        const b = rects[i];
        if (!b) continue;
        const inside =
          cur.x > b.x - 24 && cur.x < b.x + b.w + 24 && cur.y > b.y - 24 && cur.y < b.y + b.h + 24;
        const prev = acc[i];
        acc[i] = inside
          ? Math.min(1, acc[i] + dt / (followPointer || !mqDesktop.matches ? LIGHT_TIME : LIGHT_TIME_AUTO))
          : Math.max(0, acc[i] - dt * LIGHT_DECAY);
        if (acc[i] !== prev) boards[i].style.setProperty('--glow', acc[i].toFixed(3));
        if (acc[i] >= 1) {
          markLit(i);
        } else if (sr.top + b.y + b.h < vh * 0.08) {
          // đã cuộn qua hẳn mà chưa soi: thắp luôn để lúc quay lại không còn tấm nào tối
          markLit(i);
        }
      }

      // Câu kết đã lên tới gần nửa màn hình mà còn tấm chưa soi thì thắp nốt,
      // để ai cũng thấy lúc gian thờ sáng lên. Mốc 45%: trên desktop câu kết nằm ngay dưới
      // hàng bảng, đặt mốc sát đáy màn hình (80% như trước) thì vừa cuộn tới đã thắp hết.
      if (sr.top + silenceY < vh * 0.45) {
        for (let i = 0; i < boards.length; i += 1) markLit(i);
      }

      if (inView && pageVisible) raf = requestAnimationFrame(step);
    };

    const start = () => {
      if (!raf && inView && pageVisible) {
        lastTs = 0;
        raf = requestAnimationFrame(step);
      }
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        candle.classList.toggle('is-offscreen', !inView); // cuộn qua rồi thì ngọn nến thôi lay
        if (inView) {
          measure();
          start();
        } else {
          stop();
        }
      },
      { rootMargin: '10% 0px 10% 0px' }
    );
    io.observe(section);

    const ro = new ResizeObserver(measure);
    ro.observe(section);
    document.fonts?.ready?.then(measure);

    const onVisibility = () => {
      pageVisible = !document.hidden;
      if (pageVisible) start();
      else stop();
    };

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      pointer.cx = e.clientX;
      pointer.cy = e.clientY;
      pointer.last = performance.now();
      pointer.active = true;
    };
    const onPointerLeave = (e) => {
      if (e.pointerType === 'touch') return;
      pointer.active = false;
      setSteering(false);
    };
    const onPointerDown = (e) => {
      if (e.pointerType !== 'touch') return;
      const board = e.target.closest?.('.cr-board');
      if (!board) return;
      tap.idx = Number(board.dataset.idx);
      tap.until = performance.now() + 2600;
    };

    const ac = new AbortController();
    const opts = { signal: ac.signal, passive: true };
    section.addEventListener('pointermove', onPointerMove, opts);
    section.addEventListener('pointerleave', onPointerLeave, opts);
    section.addEventListener('pointerdown', onPointerDown, opts);
    document.addEventListener('visibilitychange', onVisibility, { signal: ac.signal });

    measure();

    return () => {
      stop();
      ac.abort();
      io.disconnect();
      ro.disconnect();
    };
  }, [isStatic, total]);

  // Sáp nến nhỏ giọt ở mép dưới gian thờ, dài dần khi cuộn tới, dẫn sang chuyện áo quan.
  useEffect(() => {
    if (isStatic) return undefined;
    const section = sectionRef.current;
    const dripsEl = section?.querySelector('.cr-hall__drips');
    if (!dripsEl) return undefined;
    const w = createWriter();
    const drips = Array.from(dripsEl.querySelectorAll('.cr-hall__drip')).map((g, i) => ({
      stem: g.querySelector('.cr-hall__drip-stem'),
      bead: g.querySelector('.cr-hall__drip-bead'),
      len: HALL_DRIPS[i]?.len || 60,
      at: i * 0.06,
    }));
    const render = (p) => {
      drips.forEach((d) => {
        const t = seg(p, d.at, d.at + 0.52);
        w.attr(d.stem, 'height', (d.len * t).toFixed(2));
        w.attr(d.bead, 'cy', Math.max(4, d.len * t).toFixed(2));
      });
    };
    const binding = bindScrubbedProgress(dripsEl, render, { start: 'top 92%', end: 'bottom 45%', scrub: 0.5 });
    return () => binding.kill();
  }, [isStatic]);

  const sectionClass = [
    'cr-hall',
    isStatic ? 'is-static' : '',
    allLit ? 'is-all-lit' : '',
    hasPointer && isFinePointer ? 'has-pointer' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section ref={sectionRef} className={sectionClass} aria-label={label}>
      <svg className="cr-hall__beams" viewBox="0 0 1440 220" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
        <path className="cr-hall__beam" d="M-20 196 H1460" />
        <path className="cr-hall__beam cr-hall__beam--thin" d="M-20 176 H1460" />
        <path className="cr-hall__rafter" d="M720 18 L120 196 M720 18 L1320 196" />
        <path className="cr-hall__rafter cr-hall__rafter--thin" d="M720 18 L420 196 M720 18 L1020 196 M720 18 L720 196" />
        <path
          className="cr-hall__tiles"
          d="M-20 206 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0 q 24 14 48 0"
        />
      </svg>
      <div className="cr-hall__columns" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>

      <header className="cr-hall__head">
        <span className="cr-hall__kicker">{hall?.kicker}</span>
        <h3 className="cr-hall__title">{hall?.title}</h3>
        {!isStatic && (
          <p className="cr-hall__hint">
            {isFinePointer ? t('customs.hallHintPointer') : t('customs.hallHintTouch')}
          </p>
        )}
        {!isStatic && total > 0 && (
          <div className="cr-hall__count" aria-hidden="true">
            <span className="cr-hall__count-flames">
              {pillars.map((_, i) => (
                <span key={i} className={`cr-hall__count-flame ${(litMask >> i) & 1 ? 'is-on' : ''}`} />
              ))}
            </span>
            {t('customs.hallCount', { n: litCount, total })}
          </div>
        )}
      </header>

      <div className="cr-hall__boards">
        {pillars.map((item, idx) => (
          <article
            key={item.num || idx}
            ref={(el) => {
              boardRefs.current[idx] = el;
            }}
            className={`cr-board ${isStatic || (litMask >> idx) & 1 ? 'is-lit' : ''}`}
            data-idx={idx}
          >
            <span className="cr-board__cord" aria-hidden="true" />
            <div className="cr-board__plaque">
              <span className="cr-board__num">{item.num}</span>
              <h4 className="cr-board__title">{item.title}</h4>
              <span className="cr-board__rule" aria-hidden="true" />
              <p className="cr-board__text">{item.detail}</p>
            </div>
          </article>
        ))}
      </div>

      <p ref={silenceRef} className="cr-hall__silence">
        {hall?.silence}
      </p>

      <svg className="cr-hall__drips" viewBox="0 0 1440 170" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
        <defs>
          <filter id="crHallGoo" x="-10%" y="-20%" width="120%" height="160%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="b" />
            <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" />
          </filter>
        </defs>
        <g className="cr-hall__drips-wax" filter="url(#crHallGoo)">
          <rect x="-20" y="-8" width="1480" height="14" />
          {HALL_DRIPS.map((d) => (
            <g key={d.x} className="cr-hall__drip" data-len={d.len}>
              <rect className="cr-hall__drip-stem" x={d.x - d.w / 2} y="0" width={d.w} height={d.len} rx={d.w / 2} />
              <circle className="cr-hall__drip-bead" cx={d.x} cy={d.len} r={d.w * 0.72} />
            </g>
          ))}
        </g>
      </svg>

      {!isStatic && (
        <>
          <div ref={darkRef} className="cr-hall__dark" aria-hidden="true" />
          <div ref={candleRef} className="cr-candle" aria-hidden="true">
            <span className="cr-candle__halo" />
            <svg className="cr-candle__flame" viewBox="0 0 24 44">
              <defs>
                <radialGradient id="crFlameCore" cx="50%" cy="72%" r="60%">
                  <stop offset="0%" stopColor="#FFF8E1" />
                  <stop offset="45%" stopColor="#FFD27A" />
                  <stop offset="100%" stopColor="#E8742C" stopOpacity="0.15" />
                </radialGradient>
              </defs>
              <path d="M12 2 C17 13 21 20 21 29 C21 37 17 42 12 42 C7 42 3 37 3 29 C3 20 7 13 12 2 Z" fill="url(#crFlameCore)" />
              <path d="M12 20 C14.5 26 15.5 29 15.5 33 C15.5 36.5 14 39 12 39 C10 39 8.5 36.5 8.5 33 C8.5 29 9.5 26 12 20 Z" fill="#FFFDF3" opacity="0.9" />
            </svg>
            <span className="cr-candle__wick" />
            <span className="cr-candle__stick" />
          </div>
        </>
      )}
    </section>
  );
});

// Giọt sáp ở mép dưới gian thờ: vị trí theo viewBox 1440×170, len là độ dài lúc chảy hết.
const HALL_DRIPS = [
  { x: 96, w: 10, len: 46 },
  { x: 214, w: 14, len: 92 },
  { x: 388, w: 9, len: 38 },
  { x: 540, w: 12, len: 118 },
  { x: 702, w: 16, len: 150 },
  { x: 846, w: 10, len: 64 },
  { x: 1010, w: 13, len: 104 },
  { x: 1172, w: 9, len: 52 },
  { x: 1330, w: 12, len: 84 },
];

export default CustomsCandleHall;
