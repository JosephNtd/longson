import { Fragment, memo, useEffect, useMemo, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BAREFOOT_SOLE_D,
  BAREFOOT_PRESSURE_PADS,
  BAREFOOT_TOES,
} from '../../shared/barefootGeometry.js';
import { bindScrubbedProgress, createWriter, ease, lerp, seg } from './scrollScene.js';
import Sandal from './Sandal.jsx';

// Cảnh A · "Ngưỡng cửa": khung ảnh cổng Nhà Lớn mở ra, đôi dép rơi xuống mép dưới khung
// (ngưỡng cửa), chữ viết tay hiện ra, dấu chân trần bước lên bậc thềm vào cửa,
// rồi máy quay tiến vào ô cửa và chìm vào bóng tối của cảnh B.
// Markup mặc định là trạng thái "đã bày xong" (dùng cho reduced motion); khi có chuyển động,
// render(p) ghi đè toàn bộ theo tiến độ cuộn.

// Toạ độ đo trên ảnh gốc nha-lon-gate.webp (1200×900).
const IMG = { w: 1200, h: 900 };
const DOOR = { x: 563, y: 600 }; // giữa ô cửa chính, tâm zoom
const VIEW_TOP = 236; // phải thấy được tới đây (rồng chầu trên mái cổng)
const VIEW_BOTTOM = 862; // mép dưới khung lúc đầu: vỉa hè trước bậc thềm

// Ô cửa sổ ảnh lúc đầu, tính theo tỉ lệ khung sân khấu (top/right/bottom/left).
// Mép trên chừa chỗ cho navbar (cao ~74px desktop, ~64px mobile) để nhãn washi không bị che.
const WIN = {
  desktop: { t: 0.135, r: 0.16, b: 0.25, l: 0.16 },
  mobile: { t: 0.13, r: 0.05, b: 0.36, l: 0.05 },
};
const WIN_FULL = { t: 0, r: 0, b: 0, l: 0 };

// Dấu chân vẽ bằng mực lên ảnh: từ vỉa hè, lên ba bậc thềm, qua ngưỡng cửa.
// s là cỡ (nhỏ dần theo phối cảnh), a là góc lệch.
const GATE_PRINTS = [
  { x: 522, y: 846, s: 1.72, a: -7, left: true },
  { x: 596, y: 816, s: 1.56, a: 6, left: false },
  { x: 534, y: 786, s: 1.4, a: -5, left: true },
  { x: 592, y: 757, s: 1.25, a: 5, left: false },
  { x: 544, y: 731, s: 1.1, a: -4, left: true },
  { x: 586, y: 708, s: 0.96, a: 3, left: false },
  { x: 552, y: 687, s: 0.82, a: -2, left: true },
  { x: 578, y: 668, s: 0.68, a: 2, left: false },
];
const FORESHORTEN = 0.7;

// Mốc tiến độ của từng nhịp (p ∈ [0, 1] trên cả đoạn cuộn của cảnh).
const T = {
  open: [0, 0.16],
  sandalL: [0.13, 0.22],
  sandalR: [0.18, 0.27],
  thudIn: [0.205, 0.23],
  thudOut: [0.245, 0.285],
  sandalsNote: [0.26, 0.31],
  wordsAt: 0.28,
  wordStep: 0.022,
  wordDur: 0.035,
  underline: [0.42, 0.48],
  note: [0.38, 0.45],
  printsAt: 0.47,
  printStep: 0.024,
  printDur: 0.018,
  clipOpen: [0.68, 0.9],
  zoom: [0.68, 0.98],
  exit: [0.68, 0.8],
  veil: [0.72, 0.92],
  dark: [0.9, 1],
};

function clipInset(win, round = 4) {
  const p = (v) => `${(v * 100).toFixed(2)}%`;
  return `inset(${p(win.t)} ${p(win.r)} ${p(win.b)} ${p(win.l)} round ${round.toFixed(1)}px)`;
}

function growWin(win, d) {
  return { t: win.t + d, r: win.r + d * 1.2, b: win.b + d, l: win.l + d * 1.2 };
}

function lerpWin(a, b, t) {
  return { t: lerp(a.t, b.t, t), r: lerp(a.r, b.r, t), b: lerp(a.b, b.b, t), l: lerp(a.l, b.l, t) };
}

// Đặt ảnh sao cho: mép dưới ô cửa sổ trùng VIEW_BOTTOM, ô cửa chính nằm giữa theo chiều ngang,
// ảnh phủ kín ô cửa sổ. Trả về cả mức zoom cần để ảnh phủ kín sân khấu khi khung mở hết.
function computeGateLayout(W, H, win) {
  const winL = W * win.l;
  const winR = W * (1 - win.r);
  const winT = H * win.t;
  const winB = H * (1 - win.b);
  const winW = winR - winL;
  const winH = winB - winT;
  const halfSpan = Math.min(DOOR.x, IMG.w - DOOR.x);

  const k = Math.max(winH / (VIEW_BOTTOM - VIEW_TOP), winW / (2 * halfSpan));
  const sw = IMG.w * k;
  const sh = IMG.h * k;
  const left = (winL + winR) / 2 - DOOR.x * k;
  const top = winB - VIEW_BOTTOM * k;
  const ox = left + DOOR.x * k;
  const oy = top + DOOR.y * k;

  const needed = Math.max(
    ox / Math.max(1, ox - left),
    (W - ox) / Math.max(1, left + sw - ox),
    oy / Math.max(1, oy - top),
    (H - oy) / Math.max(1, top + sh - oy)
  );

  return { k, sw, sh, left, top, ox, oy, W, H, zoom: Math.max(2.3, needed) * 1.04 };
}

// Mức phóng nhỏ nhất (quanh tâm ô cửa) để ảnh phủ kín ô khung đang mở `win`.
// Dùng khi khung mở ra nhanh hơn nhịp zoom: trên mobile (màn cao) ảnh chỉ dài hơn ô khung
// một chút ở phía dưới, nếu không phóng theo thì lộ một dải nền trống dưới chân ảnh.
function coverScale(g, win) {
  const L = g.W * win.l;
  const R = g.W * (1 - win.r);
  const T = g.H * win.t;
  const B = g.H * (1 - win.b);
  return Math.max(
    (g.ox - L) / Math.max(1, g.ox - g.left),
    (R - g.ox) / Math.max(1, g.left + g.sw - g.ox),
    (g.oy - T) / Math.max(1, g.oy - g.top),
    (B - g.oy) / Math.max(1, g.top + g.sh - g.oy)
  );
}

const CustomsThreshold = memo(function CustomsThreshold({ threshold, caption, label }) {
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const frameRef = useRef(null);
  const sceneRef = useRef(null);

  const scriptWords = useMemo(
    () => String(threshold?.script || '').split(/\s+/).filter(Boolean),
    [threshold?.script]
  );

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const frame = frameRef.current;
    const scene = sceneRef.current;
    if (!root || !stage || !frame || !scene) return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mqDesktop = window.matchMedia('(min-width: 960px)');
    const w = createWriter();
    const q = (sel) => root.querySelector(sel);
    const qa = (sel) => Array.from(root.querySelectorAll(sel));
    const els = {
      tag: q('.cr-gate__tag'),
      caption: q('.cr-gate__caption'),
      ledge: q('.cr-gate__ledge'),
      sandalL: q('.cr-sandal--left'),
      sandalR: q('.cr-sandal--right'),
      thud: q('.cr-gate__thud'),
      sandalsNote: q('.cr-gate__sandals-note'),
      arrows: qa('.cr-gate__sandals-arrow path'),
      words: qa('.cr-gate__word'),
      underline: q('.cr-gate__underline path'),
      note: q('.cr-gate__note'),
      prints: qa('.cr-gate__print use'),
      veil: q('.cr-gate__veil'),
      dark: q('.cr-gate__dark'),
    };

    let geo = null;
    let binding = null;

    const render = (p) => {
      if (!geo) return;
      const { win } = geo;
      const fall = geo.desktop ? 230 : 170;

      // khung ảnh: mở từ ô nhỏ ra ô chuẩn, rồi tới cuối thì mở tràn sân khấu
      // Khung mở hết trước khi bóng tối phủ (clipOpen), còn zoom chạy tiếp tới gần cuối.
      // Chỗ ảnh chưa phủ kín lúc khung mở nhanh là nền tối của khung, nhìn như viền tối.
      const intro = ease.out2(seg(p, ...T.open));
      const openT = ease.inOut(seg(p, ...T.clipOpen));
      const zoomT = ease.in1(seg(p, ...T.zoom));
      const winNow = openT > 0 ? lerpWin(win, WIN_FULL, openT) : lerpWin(growWin(win, 0.05), win, intro);
      const radius = openT > 0 ? lerp(4, 0, openT) : lerp(10, 4, intro);
      w.style(frame, 'clip-path', clipInset(winNow, radius));
      const scale = Math.max(
        lerp(1.1, 1, ease.out2(seg(p, 0, 0.18))) * lerp(1, geo.zoom, zoomT),
        coverScale(geo, winNow)
      );
      w.style(scene, 'transform', `scale(${scale.toFixed(4)})`);

      const exit = seg(p, ...T.exit);

      const tagIn = seg(p, 0.08, 0.14);
      w.style(els.tag, 'opacity', (tagIn * (1 - exit)).toFixed(3));
      w.style(
        els.tag,
        'transform',
        `translate3d(0, ${(lerp(-10, 0, ease.out2(tagIn)) + 64 * exit).toFixed(1)}px, 0) rotate(${lerp(-9, -4, tagIn).toFixed(2)}deg)`
      );
      w.style(els.caption, 'opacity', (seg(p, 0.1, 0.15) * (1 - seg(p, 0.68, 0.74))).toFixed(3));

      // đôi dép rơi xuống ngưỡng, nảy nhẹ rồi nằm yên
      const tl = seg(p, ...T.sandalL);
      w.style(els.sandalL, 'opacity', seg(p, T.sandalL[0], T.sandalL[0] + 0.02).toFixed(3));
      w.style(
        els.sandalL,
        'transform',
        `translate3d(0, ${(-fall * (1 - ease.bounce(tl))).toFixed(1)}px, 0) rotate(${lerp(-34, -8, ease.out2(tl)).toFixed(2)}deg)`
      );
      const tr = seg(p, ...T.sandalR);
      w.style(els.sandalR, 'opacity', seg(p, T.sandalR[0], T.sandalR[0] + 0.02).toFixed(3));
      w.style(
        els.sandalR,
        'transform',
        `translate3d(0, ${(-fall * 1.12 * (1 - ease.bounce(tr))).toFixed(1)}px, 0) rotate(${lerp(30, 6, ease.out2(tr)).toFixed(2)}deg)`
      );
      const thudIn = seg(p, ...T.thudIn);
      w.style(els.thud, 'opacity', (thudIn * (1 - seg(p, ...T.thudOut))).toFixed(3));
      w.style(els.thud, 'transform', `scale(${lerp(0.7, 1, thudIn).toFixed(3)})`);

      const noteIn = seg(p, ...T.sandalsNote);
      w.style(els.sandalsNote, 'opacity', noteIn.toFixed(3));
      w.style(els.sandalsNote, 'transform', `translate3d(${lerp(-8, 0, noteIn).toFixed(1)}px, 0, 0)`);
      const arrowT = seg(p, 0.27, 0.32);
      els.arrows.forEach((el) => w.style(el, 'stroke-dashoffset', (1 - arrowT).toFixed(3)));

      // chữ viết tay hiện như nét bút, từng chữ một
      els.words.forEach((el, i) => {
        const a = T.wordsAt + i * T.wordStep;
        const t = seg(p, a, a + T.wordDur);
        w.style(el, 'clip-path', `inset(-40% ${lerp(100, -8, t).toFixed(2)}% -40% -8%)`);
      });
      w.style(els.underline, 'stroke-dashoffset', (1 - seg(p, ...T.underline)).toFixed(3));
      const bodyIn = seg(p, ...T.note);
      w.style(els.note, 'opacity', bodyIn.toFixed(3));
      w.style(els.note, 'transform', `translate3d(0, ${lerp(14, 0, ease.out2(bodyIn)).toFixed(1)}px, 0)`);

      // dấu chân trần bước lên bậc thềm vào cửa
      els.prints.forEach((el, i) => {
        const a = T.printsAt + i * T.printStep;
        w.style(el, 'opacity', seg(p, a, a + T.printDur).toFixed(3));
      });

      // tiến vào ô cửa: dải giấy lùi xuống, bóng tối khép lại
      w.style(els.ledge, 'opacity', (1 - exit).toFixed(3));
      w.style(els.ledge, 'transform', `translate3d(0, ${(64 * exit).toFixed(1)}px, 0)`);
      w.style(els.veil, 'opacity', seg(p, ...T.veil).toFixed(3));
      w.style(els.dark, 'opacity', seg(p, ...T.dark).toFixed(3));
    };

    const applyLayout = () => {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (!W || !H) return;
      const desktop = mqDesktop.matches;
      const win = desktop ? WIN.desktop : WIN.mobile;
      const g = computeGateLayout(W, H, win);
      geo = { ...g, win, desktop };
      scene.style.width = `${g.sw.toFixed(1)}px`;
      scene.style.height = `${g.sh.toFixed(1)}px`;
      scene.style.left = `${g.left.toFixed(1)}px`;
      scene.style.top = `${g.top.toFixed(1)}px`;
      scene.style.transformOrigin = `${(g.ox - g.left).toFixed(1)}px ${(g.oy - g.top).toFixed(1)}px`;
      stage.style.setProperty('--win-t', `${(win.t * 100).toFixed(2)}%`);
      stage.style.setProperty('--win-r', `${(win.r * 100).toFixed(2)}%`);
      stage.style.setProperty('--win-b', `${(win.b * 100).toFixed(2)}%`);
      stage.style.setProperty('--win-l', `${(win.l * 100).toFixed(2)}%`);
      stage.style.setProperty('--door-x', `${g.ox.toFixed(1)}px`);
      stage.style.setProperty('--door-y', `${g.oy.toFixed(1)}px`);
      if (reduceMotion) {
        frame.style.clipPath = clipInset(win);
      } else if (binding) {
        render(binding.getProgress());
      }
    };

    applyLayout();
    const ro = new ResizeObserver(applyLayout);
    ro.observe(stage);

    if (reduceMotion) {
      return () => ro.disconnect();
    }

    binding = bindScrubbedProgress(root, render);
    ScrollTrigger.addEventListener('refreshInit', applyLayout);

    return () => {
      ScrollTrigger.removeEventListener('refreshInit', applyLayout);
      ro.disconnect();
      binding.kill();
    };
  }, []);

  return (
    <section ref={rootRef} className="cr-gate" aria-label={label}>
      <div ref={stageRef} className="cr-gate__stage">
        <div ref={frameRef} className="cr-gate__frame">
          <div ref={sceneRef} className="cr-gate__scene">
            <img
              className="cr-gate__photo"
              src={threshold?.image}
              alt={threshold?.imageAlt || ''}
              loading="lazy"
              decoding="async"
              width={IMG.w}
              height={IMG.h}
            />
            <svg
              className="cr-gate__prints"
              viewBox={`0 0 ${IMG.w} ${IMG.h}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <filter id="crGateInk" x="-30%" y="-30%" width="160%" height="160%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves="2" result="n" />
                  <feDisplacementMap in="SourceGraphic" in2="n" scale="1.3" xChannelSelector="R" yChannelSelector="G" />
                </filter>
                <g id="crGateFoot">
                  <path d={BAREFOOT_SOLE_D} />
                  {BAREFOOT_PRESSURE_PADS.map((pad, i) => (
                    <ellipse key={i} cx={pad.cx} cy={pad.cy} rx={pad.rx} ry={pad.ry} opacity={pad.opacity} />
                  ))}
                  {BAREFOOT_TOES.map((toe, i) => (
                    <ellipse
                      key={`t${i}`}
                      cx={toe.cx}
                      cy={toe.cy}
                      rx={toe.rx}
                      ry={toe.ry}
                      transform={`rotate(${toe.deg} ${toe.cx} ${toe.cy})`}
                    />
                  ))}
                </g>
              </defs>
              <g filter="url(#crGateInk)">
                {GATE_PRINTS.map((p, i) => (
                  <g
                    key={i}
                    className="cr-gate__print"
                    transform={`translate(${p.x} ${p.y}) rotate(${p.a}) scale(${(p.left ? 1 : -1) * p.s} ${p.s * FORESHORTEN})`}
                  >
                    <use href="#crGateFoot" />
                  </g>
                ))}
              </g>
            </svg>
          </div>
          <div className="cr-gate__veil" aria-hidden="true" />
        </div>

        <span className="cr-gate__tag">{threshold?.kicker}</span>
        {caption && <span className="cr-gate__caption">{caption}</span>}

        <div className="cr-gate__ledge">
          <p className="cr-gate__note">{threshold?.note}</p>

          <div className="cr-gate__sandals">
            <Sandal side="left" />
            <Sandal side="right" />
            <svg className="cr-gate__thud" viewBox="0 0 160 140" aria-hidden="true">
              <path d="M14 112 L2 118" />
              <path d="M16 96 L3 94" />
              <path d="M20 126 L10 136" />
              <path d="M146 112 L158 118" />
              <path d="M144 96 L157 94" />
              <path d="M140 126 L150 136" />
            </svg>
            <span className="cr-gate__sandals-note" aria-hidden="true">
              <svg className="cr-gate__sandals-arrow" viewBox="0 0 60 40">
                <path pathLength="1" d="M56 30 C42 34 22 30 8 14" />
                <path pathLength="1" d="M8 14 L10 25 M8 14 L18 18" />
              </svg>
              {threshold?.sandalsNote}
            </span>
          </div>

          <div className="cr-gate__script-wrap">
            <p className="cr-gate__script">
              {scriptWords.map((word, idx) => (
                <Fragment key={idx}>
                  <span className="cr-gate__word">{word}</span>
                  {idx < scriptWords.length - 1 ? ' ' : ''}
                </Fragment>
              ))}
            </p>
            <svg className="cr-gate__underline" viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true">
              <path pathLength="1" d="M4 12 C70 4 150 15 214 8 S280 6 296 10" />
            </svg>
          </div>
        </div>

        <div className="cr-gate__dark" aria-hidden="true" />
      </div>
    </section>
  );
});

export default CustomsThreshold;
