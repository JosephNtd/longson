import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BAREFOOT_SOLE_D,
  BAREFOOT_PRESSURE_PADS,
  BAREFOOT_TOES,
} from '../shared/barefootGeometry.js';

gsap.registerPlugin(ScrollTrigger);

function evalCubic(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;

  return [
    uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
    uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1],
  ];
}

function sampleFootstepsByStride(segments, stridePx = 64, hipOffset = 13.5) {
  if (!segments.length) return [];

  const dense = [];
  const samplesPerSeg = 140;

  segments.forEach((seg, sIdx) => {
    const [p0, p1, p2, p3] = seg;
    const startK = sIdx === 0 ? 0 : 1;
    for (let k = startK; k <= samplesPerSeg; k += 1) {
      dense.push(evalCubic(p0, p1, p2, p3, k / samplesPerSeg));
    }
  });

  const cumLen = [0];
  for (let i = 1; i < dense.length; i += 1) {
    const dx = dense[i][0] - dense[i - 1][0];
    const dy = dense[i][1] - dense[i - 1][1];
    cumLen.push(cumLen[i - 1] + Math.hypot(dx, dy));
  }

  const totalLength = cumLen[cumLen.length - 1];
  const stepCount = Math.max(8, Math.round(totalLength / stridePx));
  const steps = [];

  for (let i = 0; i < stepCount; i += 1) {
    const targetDist = ((i + 0.45) / stepCount) * totalLength;

    let idx = 1;
    while (idx < cumLen.length - 1 && cumLen[idx] < targetDist) {
      idx += 1;
    }

    const prevDist = cumLen[idx - 1];
    const segLen = Math.max(0.0001, cumLen[idx] - prevDist);
    const ratio = (targetDist - prevDist) / segLen;

    const cx = dense[idx - 1][0] + (dense[idx][0] - dense[idx - 1][0]) * ratio;
    const cy = dense[idx - 1][1] + (dense[idx][1] - dense[idx - 1][1]) * ratio;

    const backIdx = Math.max(0, idx - 4);
    const fwdIdx = Math.min(dense.length - 1, idx + 4);
    const vx = dense[fwdIdx][0] - dense[backIdx][0];
    const vy = dense[fwdIdx][1] - dense[backIdx][1];
    const vNorm = Math.hypot(vx, vy) || 1;
    const tx = vx / vNorm;
    const ty = vy / vNorm;

    const leftPerpX = ty;
    const leftPerpY = -tx;

    const isLeft = i % 2 === 0;
    const sign = isLeft ? 1 : -1;

    const microJitter = (((i * 17) % 5) - 2) * 1.0;
    const splayDeg = (isLeft ? -6 : 6) + microJitter;
    const centerAngleDeg = (Math.atan2(ty, tx) * 180) / Math.PI + 90;

    steps.push({
      id: i,
      x: cx + sign * hipOffset * leftPerpX,
      y: cy + sign * hipOffset * leftPerpY,
      centerY: cy,
      downAngle: centerAngleDeg + splayDeg,
      upAngle: centerAngleDeg + 180 - splayDeg,
      isLeft,
    });
  }

  return steps;
}

// Mobile (<960px): lề chỉ rộng 20px nên dấu chân đi sát lề, chỉ băng ngang ở những khe trống:
// xuống lề trái dọc cổng ảnh → băng qua khe trước dải số liệu → xuống lề phải → băng về trái
// ở hành lang trước phần lịch sử (cùng tinh thần đường men lề của desktop).
function buildJourneySegmentsMobile(W, H, relRect) {
  const portal = relRect('.ch1-portal-stage');
  const ledger = relRect('.ch1-ledger-band') || relRect('.essay-inner');
  const statsRow = relRect('.general-stats-row');
  const historyShell = relRect('.ch1-history-shell');
  if (!ledger) return [];

  const gl = 10;
  const gr = W - 10;
  const yStart = portal ? portal.top + 24 : 24;
  const yGap = portal ? (portal.bottom + ledger.top) / 2 : Math.max(yStart + 80, ledger.top - 18);
  const yStatsBottom = statsRow ? statsRow.bottom : ledger.bottom - 20;
  const yCorridor = historyShell
    ? Math.min(historyShell.top - 14, yStatsBottom + Math.max(18, (historyShell.top - yStatsBottom) * 0.5))
    : Math.min(H - 20, yStatsBottom + 28);
  const yRightEnd = Math.max(yGap + 90, yCorridor - 26);

  const aLen = Math.max(60, yGap - yStart);
  const cLen = yRightEnd - (yGap + 14);

  return [
    [[gl, yStart], [gl + 5, yStart + aLen * 0.35], [gl - 3, yStart + aLen * 0.7], [gl, yGap]],
    [[gl, yGap], [gl + 46, yGap + 10], [gr - 46, yGap], [gr, yGap + 14]],
    [[gr, yGap + 14], [gr - 4, yGap + 14 + cLen * 0.35], [gr + 3, yGap + 14 + cLen * 0.7], [gr, yRightEnd]],
    [[gr, yRightEnd], [W * 0.72, yCorridor + 8], [W * 0.34, yCorridor - 8], [Math.max(28, W * 0.1), yCorridor + 2]],
  ];
}

function buildJourneySegments(stageEl) {
  const stageRect = stageEl.getBoundingClientRect();
  const W = stageRect.width;
  const H = stageRect.height;
  if (H < 300) return [];

  const relRect = (selector) => {
    const el = stageEl.querySelector(selector);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      top: r.top - stageRect.top,
      bottom: r.bottom - stageRect.top,
      left: r.left - stageRect.left,
      right: r.right - stageRect.left,
    };
  };

  if (W < 960) return buildJourneySegmentsMobile(W, H, relRect);

  const portal = relRect('.ch1-portal-stage');
  const ledger = relRect('.ch1-ledger-band') || relRect('.essay-inner');
  const contextNote = relRect('.ch1-context-note');
  const statsRow = relRect('.general-stats-row');
  const historyShell = relRect('.ch1-history-shell');
  if (!ledger) return [];

  const rightMargin = Math.min(W - 36, Math.max(ledger.right + 36, W * 0.93));
  const noteOpenX = contextNote
    ? Math.min(rightMargin - 20, Math.max(contextNote.right + 76, W * 0.74))
    : W * 0.82;
  const leftEndX = Math.max(84, ledger.left + 48);

  const yStart = 20;
  const yPortalMid = portal ? portal.top + (portal.bottom - portal.top) * 0.55 : ledger.top * 0.5;
  const yNoteMid = contextNote
    ? contextNote.top + (contextNote.bottom - contextNote.top) * 0.52
    : ledger.top + 60;
  const yStatsBottom = statsRow ? statsRow.bottom : ledger.bottom - 20;
  const yCorridor = historyShell
    ? Math.min(historyShell.top - 22, yStatsBottom + Math.max(24, (historyShell.top - yStatsBottom) * 0.45))
    : Math.min(H - 28, yStatsBottom + 34);

  const segs = [];

  segs.push([
    [W * 0.84, yStart],
    [W * 0.91, yStart + 70],
    [rightMargin + 8, yPortalMid - 80],
    [rightMargin - 4, Math.max(yStart + 140, yNoteMid - 70)],
  ]);

  segs.push([
    [rightMargin - 4, Math.max(yStart + 140, yNoteMid - 70)],
    [noteOpenX, yNoteMid - 10],
    [noteOpenX + 26, yNoteMid + 75],
    [rightMargin - 10, Math.max(yNoteMid + 95, yCorridor - 28)],
  ]);

  segs.push([
    [rightMargin - 10, Math.max(yNoteMid + 95, yCorridor - 28)],
    [W * 0.68, yCorridor + 14],
    [W * 0.36, yCorridor - 12],
    [leftEndX, Math.min(H - 22, yCorridor + 6)],
  ]);

  return segs;
}

export default function BarefootTrail({
  variant = 'journey',
  stageSelector,
}) {
  const svgRef = useRef(null);
  const stepRefs = useRef([]);
  const [layout, setLayout] = useState({ width: 1400, height: 1000, steps: [], size: 1 });

  useEffect(() => {
    const stageEl = stageSelector
      ? document.querySelector(stageSelector)
      : svgRef.current?.parentElement;
    if (!stageEl) return undefined;

    let rafId = null;
    const measure = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const rect = stageEl.getBoundingClientRect();
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        if (h < 200) {
          setLayout((prev) =>
            prev.steps.length === 0 ? prev : { width: w, height: h, steps: [], size: 1 }
          );
          return;
        }
        // Mobile: bàn chân nhỏ lại cho vừa lề 20px, sải chân và độ lệch hông thu theo.
        const isNarrow = w < 960;
        const segs = buildJourneySegments(stageEl);
        const sampled = isNarrow
          ? sampleFootstepsByStride(segs, 44, 6.5)
          : sampleFootstepsByStride(segs, 64, 13.5);
        setLayout({ width: w, height: h, steps: sampled, size: isNarrow ? 0.62 : 1 });
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stageEl);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measure);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [stageSelector, variant]);

  useEffect(() => {
    const { steps } = layout;
    const size = layout.size || 1;
    if (!steps.length) return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const stageEl = stageSelector
      ? document.querySelector(stageSelector)
      : svgRef.current?.parentElement;
    if (!stageEl) return undefined;

    const N = steps.length;
    const PRINT_PRESS_TIME = 0.13;
    const PRINT_HOLD_TIME = 0.42;
    const PRINT_FADE_TIME = 1.15;
    const PRINT_LIFE = PRINT_PRESS_TIME + PRINT_HOLD_TIME + PRINT_FADE_TIME;

    const prints = steps.map(() => ({
      active: false,
      age: 0,
      dir: 1,
      opacity: 0,
    }));

    const findNearestIndexAtY = (targetY) => {
      if (targetY <= steps[0].centerY - 50) return -1;
      if (targetY >= steps[N - 1].centerY + 60) return N;

      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < N; i += 1) {
        const d = Math.abs(steps[i].centerY - targetY);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      return bestIdx;
    };

    let targetIndex = -1;
    let walkerIndex = -1;
    let walkerInitialized = false;
    let stepCooldown = 0;
    let stageInView = false;

    const stampPrint = (idx, dir) => {
      if (idx < 0 || idx >= N) return;
      const p = prints[idx];
      p.active = true;
      p.age = 0;
      p.dir = dir;
      p.opacity = 0.12;
    };

    const updateTargetFromViewport = () => {
      const rect = stageEl.getBoundingClientRect();
      const inView = rect.bottom >= -120 && rect.top <= window.innerHeight + 120;
      stageInView = inView;
      if (!inView) return;

      const readingY = window.innerHeight * 0.54 - rect.top;
      const nextTarget = findNearestIndexAtY(readingY);

      if (!walkerInitialized) {
        walkerInitialized = true;
        targetIndex = nextTarget;
        walkerIndex = nextTarget;
        return;
      }

      targetIndex = nextTarget;

      if (walkerIndex >= 0 && targetIndex >= 0 && Math.abs(targetIndex - walkerIndex) > 10) {
        const dir = targetIndex > walkerIndex ? 1 : -1;
        walkerIndex = Math.max(-1, Math.min(N, targetIndex - dir * 3));
        stepCooldown = 0;
      }
    };

    const renderPrints = () => {
      for (let i = 0; i < N; i += 1) {
        const el = stepRefs.current[i];
        if (!el) continue;
        const p = prints[i];

        if (!p.active || p.opacity < 0.01) {
          if (el.style.opacity !== '0') el.style.opacity = '0';
          continue;
        }

        let scale = 1;
        if (p.age < PRINT_PRESS_TIME) {
          const t = p.age / PRINT_PRESS_TIME;
          scale = 0.88 + t * 0.12;
        }

        el.style.opacity = p.opacity.toFixed(3);
        const step = steps[i];
        const angle = p.dir === 1 ? step.downAngle : step.upAngle;
        const flip = p.dir === 1 ? step.isLeft : !step.isLeft;
        const mirrorX = flip ? scale : -scale;

        el.setAttribute(
          'transform',
          `translate(${step.x.toFixed(1)}, ${step.y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${(mirrorX * size).toFixed(3)}, ${(scale * size).toFixed(3)})`
        );
      }
    };

    const onTick = (_time, deltaMs) => {
      const dt = Math.min(0.05, (deltaMs || 16.6) / 1000);
      let needsRender = false;

      for (let i = 0; i < N; i += 1) {
        const p = prints[i];
        if (!p.active) continue;

        p.age += dt;
        if (p.age < PRINT_PRESS_TIME) {
          const t = p.age / PRINT_PRESS_TIME;
          p.opacity = 0.15 + t * 0.71;
        } else if (p.age < PRINT_PRESS_TIME + PRINT_HOLD_TIME) {
          p.opacity = 0.86;
        } else if (p.age < PRINT_LIFE) {
          const fadeT = (p.age - PRINT_PRESS_TIME - PRINT_HOLD_TIME) / PRINT_FADE_TIME;
          p.opacity = 0.86 * Math.pow(1 - fadeT, 1.35);
        } else {
          p.active = false;
          p.opacity = 0;
        }
        needsRender = true;
      }

      if (stageInView && walkerInitialized && walkerIndex !== targetIndex) {
        stepCooldown -= dt;
        if (stepCooldown <= 0) {
          const diff = targetIndex - walkerIndex;
          const dir = diff > 0 ? 1 : -1;
          walkerIndex += dir;

          if (walkerIndex >= 0 && walkerIndex < N) {
            stampPrint(walkerIndex, dir);
            needsRender = true;
          }

          const remaining = Math.abs(targetIndex - walkerIndex);
          stepCooldown = remaining > 4 ? 0.115 : remaining > 1 ? 0.15 : 0.185;
        }
      }

      if (needsRender) {
        renderPrints();
      }
    };

    updateTargetFromViewport();

    const st = ScrollTrigger.create({
      trigger: stageEl,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: updateTargetFromViewport,
    });

    gsap.ticker.add(onTick);
    window.addEventListener('resize', updateTargetFromViewport);

    return () => {
      gsap.ticker.remove(onTick);
      window.removeEventListener('resize', updateTargetFromViewport);
      st.kill();
    };
  }, [layout, stageSelector]);

  if (!layout.steps.length) return null;

  const filterId = `siltPrint-${variant}`;
  const symbolId = `barefootLeft-${variant}`;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      className={`barefoot-trail barefoot-trail--${variant}`}
      aria-hidden="true"
    >
      <defs>
        <filter id={filterId} x="-25%" y="-25%" width="150%" height="150%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.15"
            numOctaves="2"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="1.15"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>

        <g id={symbolId}>
          <path d={BAREFOOT_SOLE_D} />
          {BAREFOOT_PRESSURE_PADS.map((pad, i) => (
            <ellipse
              key={`pad-${i}`}
              cx={pad.cx}
              cy={pad.cy}
              rx={pad.rx}
              ry={pad.ry}
              opacity={pad.opacity}
            />
          ))}
          {BAREFOOT_TOES.map((toe, i) => (
            <ellipse
              key={`toe-${i}`}
              cx={toe.cx}
              cy={toe.cy}
              rx={toe.rx}
              ry={toe.ry}
              transform={`rotate(${toe.deg} ${toe.cx} ${toe.cy})`}
            />
          ))}
        </g>
      </defs>

      <g filter={`url(#${filterId})`} className="barefoot-steps-group">
        {layout.steps.map((step, idx) => (
          <g
            key={step.id}
            ref={(el) => {
              stepRefs.current[idx] = el;
            }}
            transform={`translate(${step.x.toFixed(1)}, ${step.y.toFixed(1)}) rotate(${step.downAngle.toFixed(1)}) scale(${step.isLeft ? layout.size : -layout.size}, ${layout.size})`}
            style={{ opacity: 0 }}
          >
            <use href={`#${symbolId}`} />
          </g>
        ))}
      </g>
    </svg>
  );
}
