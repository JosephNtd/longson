import { Fragment, memo, useEffect, useMemo, useRef } from 'react';
import { BAREFOOT_SOLE_D, BAREFOOT_TOES } from '../../shared/barefootGeometry.js';
import { bindScrubbedProgress, clamp01, createWriter, ease, lerp, seg } from './scrollScene.js';
import { ClogArt, CLOG_PRINT_D } from './Clog.jsx';

// Câu trích cuối chương · "đọc theo bước chân".
// Một người đi chân trần bước dưới từng dòng chữ: bước tới đâu, chữ đậm mực tới đó.
// Hết câu thì tới chỗ đôi guốc (đôi guốc đã bỏ lại ở ngưỡng cửa, cảnh A). Đôi guốc quay mũi ra
// đường về, tự bước đi và để lại dấu guốc, rồi con dấu bưu điện đóng xuống ở cuối đường.
//
// Đôi guốc và con dấu nằm trong một ô trống (inline-block) đặt ngay sau chữ cuối. Trình duyệt tự
// quyết ô ấy nằm cùng dòng cuối hay xuống dòng mới, nên đường đi luôn là các đoạn ngang chạy theo
// dòng chữ, không có chỗ phải vòng ngược.
// Markup mặc định là trạng thái đã đọc xong (dùng cho reduced motion); khi có chuyển động,
// render(p) ghi đè theo tiến độ cuộn.

const SVG_NS = 'http://www.w3.org/2000/svg';

// Mốc tiến độ, p ∈ [0, 1] trên cả đoạn cuộn của câu trích.
const Q = {
  mark: [0, 0.05],
  walk: [0.02, 0.72], // bàn chân trần đi hết các dòng, tới chỗ đôi guốc
  source: [0.66, 0.74],
  turn: [0.73, 0.77], // xỏ guốc: đôi guốc quay mũi ra đường về
  note: [0.745, 0.8],
  stroll: [0.77, 0.875], // đôi guốc tự bước đi
  vanish: [0.86, 0.89],
  sealNear: [0.87, 0.905], // bóng con dấu hạ xuống
  sealHit: [0.905, 0.915], // mực in lên giấy
  sealSettle: [0.905, 0.945],
};

const FOOT_LEN = 32; // chiều dài BAREFOOT_SOLE_D tính cả ngón, đơn vị gốc
// Đôi guốc trong hệ toạ độ của Clog.jsx (mỗi chiếc 60×140, mũi hướng lên):
// chiếc trái ở (0, 0), chiếc phải lệch sang (66, 8). Tâm cả đôi là (63, 74).
const PAIR = { cx: 63, cy: 74, len: 148, rx: 66, ry: 8 };

const PRINT_PEAK = 0.78;
const PRINT_TRACE = 0.2;
const PRINT_STATIC = 0.24;
const CLOG_PRINT_PEAK = 0.85;
const CLOG_PRINT_TRACE = 0.5;

const INK = [25, 27, 25];
const FRESH = [124, 62, 33]; // mực còn ướt, ngả nâu đỏ

const THUD_ANGLES = [18, 62, 112, 158, 202, 248, 296, 340];

const mixInk = (t) =>
  `rgb(${Math.round(lerp(INK[0], FRESH[0], t))}, ${Math.round(lerp(INK[1], FRESH[1], t))}, ${Math.round(lerp(INK[2], FRESH[2], t))})`;

const median = (arr) => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

// Vị trí của chiếc guốc sau bước j: bước j đưa chiếc (j % 2) lên (j + 1) · adv, như người đi bộ,
// chân này vượt chân kia. Riêng bước đầu dài hơn một chút để dấu guốc thứ hai không chồng lên dấu
// chỗ đôi guốc nằm chờ.
const stepTarget = (j, adv) => (j + 1) * adv + (j === 0 ? 0.3 * adv : 0);

// Vị trí hai chiếc guốc theo bộ đếm bước liên tục u ∈ [0, n].
function footAdvance(u, n, adv) {
  const a = [0, 0];
  const lift = [0, 0];
  for (let j = 0; j < n; j++) {
    const t = u - j;
    if (t <= 0) break;
    const f = j % 2;
    const from = j < 2 ? 0 : stepTarget(j - 2, adv);
    const to = stepTarget(j, adv);
    if (t >= 1) {
      a[f] = to;
      continue;
    }
    a[f] = lerp(from, to, ease.inOut(t));
    lift[f] = Math.sin(Math.PI * t);
  }
  return { a, lift };
}

const clogTransform = (ox, oy, a, lift) =>
  `translate(${ox} ${(oy - a).toFixed(2)}) translate(30 70) scale(${(1 + 0.07 * lift).toFixed(3)}) translate(-30 -70)`;

const CustomsQuoteWalk = memo(function CustomsQuoteWalk({ quote, source, farewell, seal, label }) {
  const rootRef = useRef(null);
  const bodyRef = useRef(null);

  const words = useMemo(() => String(quote || '').split(/\s+/).filter(Boolean), [quote]);

  useEffect(() => {
    const root = rootRef.current;
    const body = bodyRef.current;
    if (!root || !body) return undefined;

    const q = (sel) => root.querySelector(sel);
    const els = {
      text: q('.cr-quote__text'),
      words: Array.from(root.querySelectorAll('.cr-quote__word')),
      slot: q('.cr-quote__slot'),
      prints: q('.cr-quote__prints'),
      clogPrints: q('.cr-quote__clog-prints'),
      pair: q('.cr-quote__pair'),
      clogL: q('.cr-quote__clog--left'),
      clogR: q('.cr-quote__clog--right'),
      note: q('.cr-quote__note'),
      seal: q('.cr-quote__seal'),
      sealShadow: q('.cr-quote__seal-shadow'),
      sealInk: q('.cr-quote__seal-ink'),
      sealThud: q('.cr-quote__seal-thud'),
      mark: q('.cr-quote__mark'),
      source: q('.cr-quote__source'),
    };
    if (!els.text || !els.slot || !els.words.length) return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mqDesktop = window.matchMedia('(min-width: 960px)');
    const w = createWriter();

    let geo = null;
    let binding = null;
    let raf = 0;
    let alive = true;

    const pairTransform = (turn, dip) =>
      `translate(${geo.pcx.toFixed(1)} ${geo.pcy.toFixed(1)}) rotate(${(90 * turn).toFixed(2)}) scale(${(geo.k * dip).toFixed(4)}) translate(${-PAIR.cx} ${-PAIR.cy})`;

    const render = (p) => {
      if (!geo) return;
      const { step } = geo;
      const walk = geo.D * seg(p, ...Q.walk);

      // chữ đậm mực theo bước chân; mực còn ướt thì ngả nâu, khô dần về màu mực
      for (const wd of geo.words) {
        const t = seg(walk, wd.s0 - step * 0.4, wd.s1 - step * 0.1);
        const dry = seg(walk, wd.s1, wd.s1 + step * 5);
        w.style(wd.el, 'opacity', lerp(0.2, 1, ease.out1(t)).toFixed(3));
        const wet = t * (1 - dry);
        w.style(wd.el, 'color', wet > 0.004 ? mixInk(wet) : '');
      }

      // dấu chân trần: in đậm lúc vừa bước, nhạt dần còn vệt mờ
      for (const pr of geo.prints) {
        const since = walk - pr.d;
        let op = 0;
        let s = 1;
        if (since > -step * 0.05) {
          const press = clamp01((since + step * 0.05) / (step * 0.45));
          const fade = seg(since, step * 1.2, step * 7);
          op = press < 1 ? PRINT_PEAK * ease.out1(press) : lerp(PRINT_PEAK, PRINT_TRACE, fade);
          s = lerp(1.16, 1, ease.out2(press));
        }
        w.style(pr.el, 'opacity', op.toFixed(3));
        w.attr(
          pr.el,
          'transform',
          s === 1 ? pr.rest : `${pr.base} scale(${(pr.sx * s).toFixed(3)} ${(pr.sy * s).toFixed(3)})`
        );
      }

      // xỏ guốc: cả đôi quay mũi ra đường về rồi tự bước đi
      const turnRaw = seg(p, ...Q.turn);
      w.attr(els.pair, 'transform', pairTransform(ease.inOut(turnRaw), 1 - 0.05 * Math.sin(Math.PI * turnRaw)));
      const u = seg(p, ...Q.stroll) * geo.nSteps;
      const feet = footAdvance(u, geo.nSteps, geo.advLocal);
      w.attr(els.clogL, 'transform', clogTransform(0, 0, feet.a[0], feet.lift[0]));
      w.attr(els.clogR, 'transform', clogTransform(PAIR.rx, PAIR.ry, feet.a[1], feet.lift[1]));
      const vanish = seg(p, ...Q.vanish);
      w.style(els.pair, 'opacity', (1 - vanish).toFixed(3));

      for (const sp of geo.clogPrints) {
        let op;
        if (sp.j < 0) {
          op = CLOG_PRINT_TRACE * vanish;
        } else {
          const t = u - sp.j;
          op =
            t <= 0
              ? 0
              : t < 0.35
                ? CLOG_PRINT_PEAK * (t / 0.35)
                : lerp(CLOG_PRINT_PEAK, CLOG_PRINT_TRACE, clamp01((t - 0.8) / 2.5));
        }
        w.style(sp.el, 'opacity', op.toFixed(3));
      }

      const noteIn = seg(p, ...Q.note);
      w.style(els.note, 'opacity', noteIn.toFixed(3));
      w.style(els.note, 'transform', `translate3d(0, ${lerp(6, 0, ease.out2(noteIn)).toFixed(1)}px, 0)`);

      // con dấu: bóng hạ xuống, chạm giấy thì mực hiện ra kèm vài nét rung
      const near = seg(p, ...Q.sealNear);
      const hit = seg(p, ...Q.sealHit);
      const settle = seg(p, ...Q.sealSettle);
      w.style(els.sealShadow, 'opacity', (0.34 * ease.in1(near) * (1 - hit)).toFixed(3));
      w.style(els.sealShadow, 'transform', `scale(${lerp(1.5, 1.02, ease.in1(near)).toFixed(3)})`);
      w.style(els.sealInk, 'opacity', (0.9 * ease.out1(hit)).toFixed(3));
      w.style(els.sealInk, 'transform', `rotate(-8deg) scale(${lerp(1.05, 1, ease.out2(settle)).toFixed(3)})`);
      const thud = seg(p, Q.sealHit[0], Q.sealHit[0] + 0.008) * (1 - seg(p, Q.sealHit[0] + 0.012, Q.sealHit[0] + 0.035));
      w.style(els.sealThud, 'opacity', thud.toFixed(3));
      w.style(els.sealThud, 'transform', `scale(${lerp(0.94, 1.06, settle).toFixed(3)})`);

      w.style(els.mark, 'opacity', lerp(0.2, 0.85, seg(p, ...Q.mark)).toFixed(3));
      w.style(els.source, 'opacity', lerp(0.3, 1, seg(p, ...Q.source)).toFixed(3));
    };

    // Giảm chuyển động: vệt chân mờ sẵn dưới các dòng, đôi guốc nằm chờ, con dấu đã đóng.
    const renderStatic = () => {
      if (!geo) return;
      els.pair.setAttribute('transform', pairTransform(0, 1));
      els.clogL.setAttribute('transform', clogTransform(0, 0, 0, 0));
      els.clogR.setAttribute('transform', clogTransform(PAIR.rx, PAIR.ry, 0, 0));
    };

    const measure = () => {
      raf = 0;
      if (!alive) return;
      const W = body.clientWidth;
      if (!W) return;
      const bodyRect = body.getBoundingClientRect();
      const cs = getComputedStyle(els.text);
      const fs = parseFloat(cs.fontSize) || 32;
      const pitch = parseFloat(cs.lineHeight) || fs * 1.8;
      const desktop = mqDesktop.matches;
      const rel = (r) => ({
        left: r.left - bodyRect.left,
        right: r.right - bodyRect.left,
        top: r.top - bodyRect.top,
        bottom: r.bottom - bodyRect.top,
      });

      // gom chữ thành từng dòng theo vị trí thật trên màn hình
      const lines = [];
      els.words.forEach((el) => {
        const b = { el, ...rel(el.getBoundingClientRect()) };
        const ln = lines[lines.length - 1];
        if (!ln || b.top > ln.top + fs * 0.5) {
          lines.push({ left: b.left, right: b.right, top: b.top, bottom: b.bottom, words: [b] });
        } else {
          ln.left = Math.min(ln.left, b.left);
          ln.right = Math.max(ln.right, b.right);
          ln.top = Math.min(ln.top, b.top);
          ln.bottom = Math.max(ln.bottom, b.bottom);
          ln.words.push(b);
        }
      });
      if (!lines.length) return;

      // đường đi nằm giữa khe hở giữa hai dòng
      const gap = Math.max(4, pitch - median(lines.map((ln) => ln.bottom - ln.top)));
      lines.forEach((ln) => {
        ln.y = ln.bottom + gap / 2;
      });

      // bàn chân đi ngang nên chỉ bề ngang (~0.44L) cộng độ lệch trái/phải phải lọt khe giữa hai dòng
      const L = Math.min(30, Math.max(10, Math.min(fs * 0.62, gap * 1.15)));
      const fsc = L / FOOT_LEN;
      const step = L * 1.45;
      const lat = L * 0.17;
      const lineGap = step * 1.2; // quãng "xuống dòng": người đi khựng lại một nhịp

      // ô của đôi guốc và con dấu: cùng dòng cuối, hoặc một dòng riêng ngay dưới
      const slot = rel(els.slot.getBoundingClientRect());
      const last = lines[lines.length - 1];
      const slotOnLast = slot.top < last.bottom;
      const slotY = slotOnLast ? last.y : last.y + pitch;

      const k = Math.min(34, Math.max(20, fs * 0.72)) / 60;
      const clogLen = 140 * k;
      const pairLen = PAIR.len * k;
      const sealD = els.seal.offsetWidth || 120;
      const slotW = Math.max(0, slot.right - slot.left);
      const leadIn = Math.min(fs * 1.3, Math.max(0, slotW - sealD - pairLen) * 0.3);
      const pairLeft = slot.left + leadIn;
      const pcx = pairLeft + pairLen / 2;
      const pcy = slotY;
      const sealLeft = slot.right - sealD;
      const adv = clogLen * 0.8; // mỗi lần nhấc, chiếc guốc vượt lên 1.6 lần chiều dài: dấu guốc không dính nhau
      const nSteps = Math.max(1, Math.floor((sealLeft + sealD * 0.08 - pcx - 74 * k - 0.3 * adv) / adv));

      // dấu chân trần dọc từng dòng; quãng đường quy về một trục khoảng cách chung
      const prints = [];
      const wordRanges = [];
      let S = 0;
      let foot = 0;
      const addPath = (x0, x1, y, lineWords) => {
        const len = Math.max(0, x1 - x0);
        const n = len < step * 0.6 ? 0 : Math.max(1, Math.round(len / step));
        const sp = n ? len / n : 0;
        for (let j = 0; j < n; j++) {
          const left = foot % 2 === 0;
          foot += 1;
          prints.push({ x: x0 + (j + 0.5) * sp, y: y + (left ? -lat : lat), left, d: S + (j + 0.5) * sp });
        }
        if (lineWords) {
          lineWords.forEach((b) => wordRanges.push({ el: b.el, s0: S + b.left - x0, s1: S + b.right - x0 }));
        }
        S += len;
      };
      lines.forEach((ln, i) => {
        const final = i === lines.length - 1 && slotOnLast;
        addPath(ln.left - step * 0.15, final ? pairLeft - step * 0.2 : ln.right + step * 0.2, ln.y, ln.words);
        if (!final) S += lineGap;
      });
      if (!slotOnLast) addPath(slot.left - step * 0.15, pairLeft - step * 0.2, slotY, null);

      els.prints.replaceChildren();
      const printEls = prints.map((pr) => {
        const el = document.createElementNS(SVG_NS, 'use');
        el.setAttribute('href', '#crQuoteFoot');
        const base = `translate(${pr.x.toFixed(1)} ${pr.y.toFixed(1)}) rotate(${pr.left ? 83 : 97})`;
        const sx = pr.left ? fsc : -fsc;
        const rest = `${base} scale(${sx.toFixed(3)} ${fsc.toFixed(3)})`;
        el.setAttribute('transform', rest);
        el.style.opacity = reduceMotion ? String(PRINT_STATIC) : '0';
        els.prints.appendChild(el);
        return { el, d: pr.d, base, rest, sx, sy: fsc };
      });

      // dấu guốc: chỗ chiếc guốc vừa nhấc lên, và hai chỗ dừng cuối đường
      els.clogPrints.replaceChildren();
      const spList = [];
      const before = [0, 0];
      for (let j = 0; j < nSteps; j++) {
        const f = j % 2;
        spList.push({ j, f, a: before[f] });
        before[f] = stepTarget(j, adv);
      }
      spList.push({ j: -1, f: 0, a: before[0] }, { j: -1, f: 1, a: before[1] });
      const clogPrintEls = spList.map((sp) => {
        const el = document.createElementNS(SVG_NS, 'use');
        el.setAttribute('href', '#crQuoteClogPrint');
        // khi đôi guốc đã quay ngang: chiếc trái ở trên, chiếc phải ở dưới đường đi
        const x = pcx + (sp.f === 0 ? 4 * k : -4 * k) + sp.a;
        const y = pcy + (sp.f === 0 ? -33 * k : 33 * k);
        el.setAttribute(
          'transform',
          `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(90) scale(${(sp.f === 0 ? -k : k).toFixed(4)} ${k.toFixed(4)})`
        );
        el.style.opacity = '0';
        els.clogPrints.appendChild(el);
        return { el, j: sp.j };
      });

      els.seal.style.left = `${sealLeft.toFixed(1)}px`;
      els.seal.style.top = `${(pcy - sealD / 2).toFixed(1)}px`;

      if (els.note) {
        const noteH = els.note.offsetHeight;
        const pairRight = pairLeft + pairLen;
        const clogEdge = 63 * k; // mép ngoài đôi guốc, tính từ đường đi
        // desktop: viết tay ngay trên quãng đường về, như chữ nối tiếp câu, canh giữa khoảng trống
        // từ vệt chân của dòng trên (nửa vệt rộng ~0.4L) tới đôi guốc;
        // mobile (dòng hẹp): đặt dưới đường đi để không đè lên dòng chữ phía trên
        const nx = desktop ? pairRight + step * 0.3 : pairLeft + pairLen * 0.15;
        const ny = desktop ? pcy - (pitch - 0.4 * L + clogEdge + noteH) / 2 : pcy + clogEdge + 6;
        els.note.style.left = `${nx.toFixed(1)}px`;
        els.note.style.top = `${ny.toFixed(1)}px`;
      }

      geo = {
        D: S,
        step,
        k,
        pcx,
        pcy,
        nSteps,
        advLocal: adv / k,
        words: wordRanges,
        prints: printEls,
        clogPrints: clogPrintEls,
      };
      root.classList.add('is-ready');

      if (reduceMotion) renderStatic();
      else render(binding ? binding.getProgress() : 0);
    };

    const schedule = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };

    measure();
    const ro = new ResizeObserver(schedule);
    ro.observe(body);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (alive) schedule();
      });
    }

    if (!reduceMotion) binding = bindScrubbedProgress(root, render);

    return () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      if (binding) binding.kill();
    };
  }, [words]);

  return (
    <section ref={rootRef} className="cr-quote" aria-label={label}>
      <div className="cr-quote__stage">
        <figure ref={bodyRef} className="cr-quote__body">
          <svg className="cr-quote__trail" aria-hidden="true" focusable="false">
            <defs>
              <g id="crQuoteFoot">
                <path d={BAREFOOT_SOLE_D} />
                {BAREFOOT_TOES.map((toe, i) => (
                  <ellipse
                    key={i}
                    cx={toe.cx}
                    cy={toe.cy}
                    rx={toe.rx * 1.18}
                    ry={toe.ry * 1.12}
                    transform={`rotate(${toe.deg} ${toe.cx} ${toe.cy})`}
                  />
                ))}
              </g>
              <path id="crQuoteClogPrint" d={CLOG_PRINT_D} transform="translate(-30 -70)" />
            </defs>
            <g className="cr-quote__prints" />
            <g className="cr-quote__clog-prints" />
            <g className="cr-quote__pair">
              <g className="cr-quote__clog cr-quote__clog--left">
                <ClogArt side="left" />
              </g>
              <g className="cr-quote__clog cr-quote__clog--right" transform={`translate(${PAIR.rx} ${PAIR.ry})`}>
                <ClogArt side="right" />
              </g>
            </g>
          </svg>

          <blockquote className="cr-quote__quote">
            <span className="cr-quote__mark" aria-hidden="true">“</span>
            <p className="cr-quote__text">
              {words.map((word, idx) => (
                <Fragment key={idx}>
                  <span className="cr-quote__word">{word}</span>{' '}
                </Fragment>
              ))}
              <span className="cr-quote__slot" aria-hidden="true" />
            </p>
          </blockquote>

          {farewell?.note && (
            <span className="cr-quote__note" aria-hidden="true">
              {farewell.note}
            </span>
          )}

          <div className="cr-quote__seal" aria-hidden="true">
            <span className="cr-quote__seal-shadow" />
            <svg className="cr-quote__seal-ink" viewBox="0 0 160 160" focusable="false">
              <defs>
                <filter id="crSealInk" x="-8%" y="-8%" width="116%" height="116%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="grain" />
                  <feColorMatrix
                    in="grain"
                    type="matrix"
                    values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -6 0 0 0 4.4"
                    result="mask"
                  />
                  <feComposite in="SourceGraphic" in2="mask" operator="in" result="inked" />
                  <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="3" result="warp" />
                  <feDisplacementMap in="inked" in2="warp" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
                </filter>
                <path id="crSealRing" d="M80 21 A59 59 0 1 1 79.99 21" />
              </defs>
              <g filter="url(#crSealInk)">
                <circle className="cr-seal__rim" cx="80" cy="80" r="74" />
                <circle className="cr-seal__rim-thin" cx="80" cy="80" r="69" />
                <circle className="cr-seal__rim-thin" cx="80" cy="80" r="49" />
                {seal?.ringText && (
                  <text className="cr-seal__ring">
                    <textPath href="#crSealRing" textLength="366" lengthAdjust="spacing">
                      {seal.ringText}
                    </textPath>
                  </text>
                )}
                <path className="cr-seal__line" d="M57 70 C66 67 73 61 80 56 C87 61 94 67 103 70" />
                <path className="cr-seal__line" d="M57 70 l-3.5 -2.5 M103 70 l3.5 -2.5" />
                <circle className="cr-seal__dot" cx="80" cy="52.5" r="1.8" />
                {seal?.centerTitle && (
                  <text className="cr-seal__title" x="80" y="88" textAnchor="middle">
                    {seal.centerTitle}
                  </text>
                )}
                <path className="cr-seal__line" d="M60 95 H100" />
                {seal?.centerSub && (
                  <text className="cr-seal__sub" x="80" y="106" textAnchor="middle">
                    {seal.centerSub}
                  </text>
                )}
              </g>
            </svg>
            <svg className="cr-quote__seal-thud" viewBox="0 0 160 160" focusable="false">
              {THUD_ANGLES.map((deg) => {
                const r = (deg * Math.PI) / 180;
                const c = Math.cos(r);
                const s = Math.sin(r);
                return (
                  <path
                    key={deg}
                    d={`M${(80 + 82 * c).toFixed(1)} ${(80 + 82 * s).toFixed(1)} L${(80 + 92 * c).toFixed(1)} ${(80 + 92 * s).toFixed(1)}`}
                  />
                );
              })}
            </svg>
          </div>

          {source && <figcaption className="cr-quote__source">{source}</figcaption>}
        </figure>
      </div>
    </section>
  );
});

export default CustomsQuoteWalk;
