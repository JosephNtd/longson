import { memo, useEffect, useRef } from 'react';
import { bindScrubbedProgress, createWriter, ease, seg } from './scrollScene.js';

// Cảnh C · "Đan tre, nhỏ sáp": chuyện chiếc áo quan dùng chung, kể trong một cảnh dài theo cuộn.
// Nan tre tự đan (nan lên nan xuống thật) → ba cây đèn cầy đỏ chảy sáp, phủ đỏ tấm đan
// → vòng "thỉnh đi · trả về Nhà Lớn" → hơi ấm còn lại. Chữ kể đổi theo 4 bước.
// Hình chỉ là trang trí (aria-hidden); toàn bộ chữ nằm trong danh sách <ol>.

const VB = { w: 560, h: 640 };
const WEAVE = { x: 72, y: 144, size: 416, n: 9, gap: 5 };
const STRAND = (WEAVE.size - WEAVE.gap * (WEAVE.n - 1)) / WEAVE.n;
const strandPos = (k) => WEAVE.x + k * (STRAND + WEAVE.gap);
const strandPosY = (k) => WEAVE.y + k * (STRAND + WEAVE.gap);

// Ô nào nan dọc nằm trên nan ngang: (i + j) lẻ.
const PATCHES = [];
for (let i = 0; i < WEAVE.n; i += 1) {
  for (let j = 0; j < WEAVE.n; j += 1) {
    if ((i + j) % 2 === 1) PATCHES.push({ i, j });
  }
}

const RIM_D = 'M78 136 H482 Q496 136 496 150 V554 Q496 568 482 568 H78 Q64 568 64 554 V150 Q64 136 78 136 Z';
const RIM_TIES = [
  [64, 196], [64, 286], [64, 376], [64, 466],
  [496, 196], [496, 286], [496, 376], [496, 466],
  [170, 136], [280, 136], [390, 136],
  [170, 568], [280, 568], [390, 568],
];

const CANDLES = [
  { x: 168, h: 60 },
  { x: 280, h: 70 },
  { x: 392, h: 56 },
];
const CANDLE_BASE = 128;

const STREAMS = [
  { x: 160, w: 11, len: 214 },
  { x: 178, w: 8, len: 118 },
  { x: 272, w: 13, len: 338 },
  { x: 291, w: 9, len: 168 },
  { x: 384, w: 10, len: 252 },
  { x: 402, w: 12, len: 140 },
];
const POOLS = CANDLES.map((c) => ({ x: c.x, rx: 24, ry: 9 }));
// Vệt sáp loang: mỗi vệt là một cụm giọt chồng lên nhau, filter goo nhập lại thành mảng loang
// có mép mềm. Phần lớn nằm ở cuối các dòng chảy (STREAMS), vài giọt bắn ra xa.
// x, y: tâm nở; at: tiến độ bắt đầu nở (sau khi dòng chảy tương ứng chạm đáy);
// blobs: [dx, dy, rx, ry?]. Giọt lẻ cần rx ≥ 7, nhỏ hơn sẽ bị ngưỡng alpha của filter xoá mất.
const STAINS = [
  { x: 160, y: 336, at: 0.47, blobs: [[0, 0, 21], [-15, 11, 15, 12], [13, 9, 13], [3, 25, 9, 12], [-30, 3, 7], [26, 30, 7]] },
  { x: 178, y: 240, at: 0.49, blobs: [[0, 0, 12], [8, 9, 9], [-7, 8, 8]] },
  {
    x: 272,
    y: 460,
    at: 0.51,
    blobs: [[0, 0, 30, 26], [-24, 10, 19, 16], [20, 15, 22, 18], [-5, 32, 14, 12], [33, -6, 11], [2, 52, 7, 13], [48, 28, 8], [-44, 30, 7]],
  },
  { x: 291, y: 290, at: 0.53, blobs: [[0, 0, 14], [11, 8, 9], [-9, 9, 8], [22, 22, 7]] },
  { x: 384, y: 374, at: 0.545, blobs: [[0, 0, 24, 21], [17, 12, 16, 13], [-15, 14, 14], [5, 30, 10, 13], [35, -3, 7], [-28, 32, 7]] },
  { x: 402, y: 262, at: 0.565, blobs: [[0, 0, 13], [-9, 8, 9], [9, 10, 8]] },
  { x: 224, y: 528, at: 0.575, blobs: [[0, 0, 10, 8], [8, 5, 7]] },
  { x: 446, y: 480, at: 0.59, blobs: [[0, 0, 9], [-6, 7, 7]] },
  { x: 118, y: 420, at: 0.6, blobs: [[0, 0, 8, 10]] },
];

const STEP_AT = [0, 0.3, 0.58, 0.8];
// Nhịp đan nan ngang: nan thứ i bắt đầu ở hAt + i·hStep, chạy trong hDur.
const WEAVE_T = { hAt: 0.12, hStep: 0.013, hDur: 0.06 };

const CustomsBambooWax = memo(function CustomsBambooWax({ casket, label }) {
  const rootRef = useRef(null);
  const steps = casket?.steps || [];

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const w = createWriter();
    const qa = (sel) => Array.from(root.querySelectorAll(sel));
    const els = {
      steps: qa('.cr-wax__step'),
      ticks: qa('.cr-wax__tick'),
      rim: root.querySelector('.cr-wax__rim-line'),
      ties: qa('.cr-wax__tie'),
      vs: qa('.cr-wax__v'),
      hs: qa('.cr-wax__h'),
      patches: qa('.cr-wax__patch').map((el) => ({
        el,
        at:
          WEAVE_T.hAt +
          Number(el.dataset.i) * WEAVE_T.hStep +
          WEAVE_T.hDur * ((Number(el.dataset.j) + 0.55) / WEAVE.n),
      })),
      candles: qa('.cr-wax__candle'),
      bodies: qa('.cr-wax__candle-body'),
      tops: qa('.cr-wax__candle-top'),
      pools: qa('.cr-wax__pool'),
      streams: qa('.cr-wax__stream').map((g) => ({
        stem: g.querySelector('.cr-wax__stream-stem'),
        bead: g.querySelector('.cr-wax__stream-bead'),
      })),
      stains: qa('.cr-wax__stain'),
      tint: root.querySelector('.cr-wax__tint'),
      sheen: root.querySelector('.cr-wax__sheen'),
      loops: qa('.cr-wax__loop-line'),
      heads: qa('.cr-wax__loop-head'),
      labels: qa('.cr-wax__loop-label'),
      glow: root.querySelector('.cr-wax__glow'),
    };

    let activeStep = -1;
    const setStep = (idx) => {
      if (idx === activeStep) return;
      activeStep = idx;
      els.steps.forEach((el, i) => el.classList.toggle('is-active', i === idx));
      els.ticks.forEach((el, i) => el.classList.toggle('is-on', i <= idx));
      root.classList.toggle('is-final', idx === STEP_AT.length - 1);
    };

    // Phóng to/thu nhỏ quanh một điểm cố định bằng ma trận (thuộc tính transform của SVG).
    const scaleAt = (sx, sy, ox, oy) =>
      `matrix(${sx.toFixed(4)} 0 0 ${sy.toFixed(4)} ${(ox * (1 - sx)).toFixed(2)} ${(oy * (1 - sy)).toFixed(2)})`;

    const render = (p) => {
      let idx = 0;
      for (let i = 0; i < STEP_AT.length; i += 1) if (p >= STEP_AT[i]) idx = i;
      setStep(idx);

      // 1 · viền tre, nan dọc, nan ngang luồn lên xuống
      w.style(els.rim, 'stroke-dashoffset', (1 - seg(p, 0, 0.07)).toFixed(3));
      els.ties.forEach((el, i) => w.style(el, 'opacity', seg(p, 0.05 + i * 0.003, 0.06 + i * 0.003).toFixed(3)));
      els.vs.forEach((el, j) => {
        const t = ease.out1(seg(p, 0.04 + j * 0.01, 0.1 + j * 0.01));
        w.attr(el, 'transform', scaleAt(1, t, 0, WEAVE.y));
      });
      els.hs.forEach((el, i) => {
        const a = WEAVE_T.hAt + i * WEAVE_T.hStep;
        const t = seg(p, a, a + WEAVE_T.hDur);
        w.attr(el, 'transform', scaleAt(t, 1, WEAVE.x, 0));
      });
      els.patches.forEach(({ el, at }) => w.attr(el, 'opacity', seg(p, at, at + 0.004).toFixed(3)));

      // 2 · đèn cầy thắp lên, sáp chảy, phủ đỏ tấm đan; nến ngắn dần
      els.candles.forEach((el, k) => {
        const a = seg(p, 0.28 + k * 0.012, 0.32 + k * 0.012);
        w.attr(el, 'opacity', a.toFixed(3));
        w.attr(el, 'transform', `translate(0 ${(14 * (1 - a)).toFixed(2)})`);
      });
      const melt = seg(p, 0.33, 0.63);
      els.bodies.forEach((el, k) => {
        const h = CANDLES[k].h;
        const bodyH = h * (1 - 0.38 * melt);
        w.attr(el, 'y', (CANDLE_BASE - bodyH).toFixed(2));
        w.attr(el, 'height', bodyH.toFixed(2));
      });
      els.tops.forEach((el, k) => {
        w.attr(el, 'transform', `translate(0 ${(CANDLES[k].h * 0.38 * melt).toFixed(2)})`);
      });
      els.pools.forEach((el, k) => {
        const t = seg(p, 0.33 + k * 0.01, 0.39 + k * 0.01);
        w.attr(el, 'transform', scaleAt(t, t, POOLS[k].x, CANDLE_BASE + 4));
      });
      els.streams.forEach(({ stem, bead }, i) => {
        const s = STREAMS[i];
        const t = ease.in1(seg(p, 0.34 + i * 0.018, 0.49 + i * 0.018));
        w.attr(stem, 'height', (s.len * t).toFixed(2));
        w.attr(bead, 'cy', (CANDLE_BASE - 6 + s.len * t).toFixed(2));
        w.attr(bead, 'r', (s.w * 0.75 * Math.min(1, t * 6)).toFixed(2));
      });
      els.stains.forEach((el, i) => {
        const st = STAINS[i];
        const t = ease.out2(seg(p, st.at, st.at + 0.07));
        w.attr(el, 'transform', scaleAt(t, t, st.x, st.y));
      });
      w.style(els.tint, 'opacity', (0.8 * seg(p, 0.42, 0.62)).toFixed(3));
      w.style(els.sheen, 'opacity', seg(p, 0.5, 0.64).toFixed(3));

      // 3 · vòng đi và về
      els.loops.forEach((el, k) => w.style(el, 'stroke-dashoffset', (1 - seg(p, 0.6 + k * 0.05, 0.72 + k * 0.05)).toFixed(3)));
      els.heads.forEach((el, k) => w.style(el, 'opacity', seg(p, 0.7 + k * 0.05, 0.72 + k * 0.05).toFixed(3)));
      els.labels.forEach((el, k) => w.style(el, 'opacity', seg(p, 0.66 + k * 0.05, 0.71 + k * 0.05).toFixed(3)));

      // 4 · hơi ấm còn lại
      w.style(els.glow, 'opacity', seg(p, 0.8, 0.94).toFixed(3));
    };

    const binding = bindScrubbedProgress(root, render);
    // cuộn qua rồi thì mấy ngọn đèn cầy thôi lay
    const io = new IntersectionObserver(([entry]) => root.classList.toggle('is-offscreen', !entry.isIntersecting));
    io.observe(root);
    return () => {
      io.disconnect();
      binding.kill();
    };
  }, []);

  return (
    <section ref={rootRef} className="cr-wax" aria-label={label}>
      {/* __stage ghim và là container để CSS hỏi chiều cao màn; __layout chia chỗ cho chữ và hình */}
      <div className="cr-wax__stage">
        <div className="cr-wax__layout">
          <div className="cr-wax__copy">
            <div className="cr-wax__head">
              <span className="cr-wax__kicker">{casket?.kicker}</span>
              <h3 className="cr-wax__title">{casket?.title}</h3>
            </div>
            <ol className="cr-wax__steps">
              {steps.map((s, i) => (
                <li key={i} className={`cr-wax__step ${i === 0 ? 'is-active' : ''}`}>
                  <span className="cr-wax__step-tag">
                    {String(i + 1).padStart(2, '0')} · {s.tag}
                  </span>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
            <div className="cr-wax__foot">
              <span className="cr-wax__ticks" aria-hidden="true">
                {steps.map((_, i) => (
                  <span key={i} className={`cr-wax__tick ${i === 0 ? 'is-on' : ''}`} />
                ))}
              </span>
              {casket?.stat && <span className="cr-wax__stat">{casket.stat}</span>}
            </div>
          </div>

          <div className="cr-wax__visual" aria-hidden="true">
            <svg viewBox={`0 0 ${VB.w} ${VB.h}`} className="cr-wax__svg">
              <defs>
                <linearGradient id="crBambooV" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#B88A4B" />
                  <stop offset="0.3" stopColor="#E2C38A" />
                  <stop offset="0.52" stopColor="#EED8A6" />
                  <stop offset="0.78" stopColor="#D6B072" />
                  <stop offset="1" stopColor="#A97C40" />
                </linearGradient>
                <linearGradient id="crBambooH" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#B08244" />
                  <stop offset="0.3" stopColor="#DDBD83" />
                  <stop offset="0.52" stopColor="#EAD3A0" />
                  <stop offset="0.78" stopColor="#D1AA6C" />
                  <stop offset="1" stopColor="#A2763B" />
                </linearGradient>
                <linearGradient id="crBambooRim" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#C79A58" />
                  <stop offset="0.5" stopColor="#9C7038" />
                  <stop offset="1" stopColor="#7E5626" />
                </linearGradient>
                <linearGradient id="crCandleWax" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#7E1A10" />
                  <stop offset="0.35" stopColor="#C2392A" />
                  <stop offset="0.6" stopColor="#D9503A" />
                  <stop offset="1" stopColor="#8A2014" />
                </linearGradient>
                <linearGradient id="crWaxFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#C23A26" />
                  <stop offset="1" stopColor="#8C1F14" />
                </linearGradient>
                <linearGradient id="crWaxSheen" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#FFE9D2" stopOpacity="0.32" />
                  <stop offset="0.42" stopColor="#FFE9D2" stopOpacity="0" />
                  <stop offset="0.7" stopColor="#FFE9D2" stopOpacity="0.1" />
                  <stop offset="1" stopColor="#FFE9D2" stopOpacity="0" />
                </linearGradient>
                <radialGradient id="crWaxFlame" cx="50%" cy="72%" r="60%">
                  <stop offset="0%" stopColor="#FFF8E1" />
                  <stop offset="45%" stopColor="#FFD27A" />
                  <stop offset="100%" stopColor="#E8742C" stopOpacity="0.1" />
                </radialGradient>
                <radialGradient id="crWaxHalo" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFC873" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#FFC873" stopOpacity="0" />
                </radialGradient>
                <filter id="crWaxGoo" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b" />
                  <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -8" />
                </filter>
                <filter id="crWaxShade" x="-10%" y="-10%" width="120%" height="130%">
                  <feDropShadow dx="0" dy="1.6" stdDeviation="1.3" floodColor="#2A170C" floodOpacity="0.45" />
                </filter>
                <filter id="crWaxFiber" x="0" y="0" width="100%" height="100%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.9 0.05" numOctaves="2" seed="7" />
                  <feColorMatrix type="saturate" values="0" />
                </filter>
                <radialGradient id="crWaxGlowFill" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#D24A2C" stopOpacity="0.5" />
                  <stop offset="55%" stopColor="#A8321E" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#A8321E" stopOpacity="0" />
                </radialGradient>
                <clipPath id="crWaxClip">
                  <path d={RIM_D} />
                </clipPath>
              </defs>

              <ellipse className="cr-wax__glow" cx="280" cy="356" rx="290" ry="280" fill="url(#crWaxGlowFill)" />
              <ellipse className="cr-wax__floor" cx="280" cy="600" rx="230" ry="16" />

              <path className="cr-wax__base" d={RIM_D} />

              <g clipPath="url(#crWaxClip)">
                {Array.from({ length: WEAVE.n }, (_, j) => (
                  <rect
                    key={`v${j}`}
                    className="cr-wax__v"
                    x={strandPos(j)}
                    y={WEAVE.y}
                    width={STRAND}
                    height={WEAVE.size}
                    fill="url(#crBambooV)"
                  />
                ))}
                {Array.from({ length: WEAVE.n }, (_, i) => (
                  <rect
                    key={`h${i}`}
                    className="cr-wax__h"
                    x={WEAVE.x}
                    y={strandPosY(i)}
                    width={WEAVE.size}
                    height={STRAND}
                    fill="url(#crBambooH)"
                  />
                ))}
                <g filter="url(#crWaxShade)">
                  {PATCHES.map(({ i, j }) => (
                    <rect
                      key={`p${i}-${j}`}
                      className="cr-wax__patch"
                      data-i={i}
                      data-j={j}
                      x={strandPos(j)}
                      y={strandPosY(i) - 1}
                      width={STRAND}
                      height={STRAND + 2}
                      fill="url(#crBambooV)"
                    />
                  ))}
                </g>
                <rect className="cr-wax__fiber" x="64" y="136" width="432" height="432" filter="url(#crWaxFiber)" />
              </g>

              <path className="cr-wax__rim-line" d={RIM_D} pathLength="1" />
              {RIM_TIES.map(([x, y], i) => (
                <g key={i} className="cr-wax__tie" transform={`translate(${x} ${y})`}>
                  <path d="M-7 -5 L7 3 M-7 0 L7 8 M-7 -10 L7 -2" />
                </g>
              ))}

              <rect className="cr-wax__tint" x="64" y="136" width="432" height="432" rx="14" />

              <g className="cr-wax__wax" filter="url(#crWaxGoo)">
                {POOLS.map((p) => (
                  <ellipse key={p.x} className="cr-wax__pool" cx={p.x} cy={CANDLE_BASE + 4} rx={p.rx} ry={p.ry} />
                ))}
                {STREAMS.map((s) => (
                  <g key={s.x} className="cr-wax__stream" data-len={s.len}>
                    <rect
                      className="cr-wax__stream-stem"
                      x={s.x - s.w / 2}
                      y={CANDLE_BASE - 6}
                      width={s.w}
                      height={s.len}
                      rx={s.w / 2}
                    />
                    <circle className="cr-wax__stream-bead" cx={s.x} cy={CANDLE_BASE - 6 + s.len} r={s.w * 0.75} />
                  </g>
                ))}
                {STAINS.map((s) => (
                  <g key={`${s.x}-${s.y}`} className="cr-wax__stain">
                    {s.blobs.map(([dx, dy, rx, ry], j) => (
                      <ellipse key={j} cx={s.x + dx} cy={s.y + dy} rx={rx} ry={ry ?? rx} />
                    ))}
                  </g>
                ))}
              </g>

              <path className="cr-wax__sheen" d={RIM_D} />

              {CANDLES.map((c) => (
                <g key={c.x} className="cr-wax__candle">
                  <rect
                    className="cr-wax__candle-body"
                    data-h={c.h}
                    x={c.x - 9}
                    y={CANDLE_BASE - c.h * 0.62}
                    width="18"
                    height={c.h * 0.62}
                    rx="3"
                  />
                  <g className="cr-wax__candle-top" data-h={c.h} transform={`translate(0 ${c.h * 0.38})`}>
                    <g transform={`translate(${c.x} ${CANDLE_BASE - c.h})`}>
                      <ellipse className="cr-wax__candle-cap" cx="0" cy="0" rx="9" ry="3" />
                      <circle className="cr-wax__halo" cx="0" cy="-18" r="30" />
                      <path className="cr-wax__wick" d="M0 0 L0 -6" />
                      <g className="cr-wax__flame-wrap">
                        <path
                          className="cr-wax__flame"
                          d="M0 -30 C4 -21 7 -16 7 -10 C7 -5 4 -2 0 -2 C-4 -2 -7 -5 -7 -10 C-7 -16 -4 -21 0 -30 Z"
                        />
                      </g>
                    </g>
                  </g>
                </g>
              ))}

              <path className="cr-wax__loop-line" pathLength="1" id="crLoopOut" d="M516 186 C568 262 568 442 516 518" />
              <path className="cr-wax__loop-head" d="M516 518 L519 504 M516 518 L529 512" />
              <path className="cr-wax__loop-line" pathLength="1" id="crLoopBack" d="M44 518 C-8 442 -8 262 44 186" />
              <path className="cr-wax__loop-head" d="M44 186 L41 200 M44 186 L31 192" />
              <text className="cr-wax__loop-label" dy="20">
                <textPath href="#crLoopOut" startOffset="50%" textAnchor="middle">
                  {casket?.loopOut}
                </textPath>
              </text>
              <text className="cr-wax__loop-label" dy="20">
                <textPath href="#crLoopBack" startOffset="50%" textAnchor="middle">
                  {casket?.loopBack}
                </textPath>
              </text>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
});

export default CustomsBambooWax;
