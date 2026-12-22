import { memo, useEffect, useRef } from 'react';

const EstuaryTidePreloaderRing = memo(function EstuaryTidePreloaderRing({
  isDone,
  onRingComplete,
  children,
}) {
  const canvasRef = useRef(null);
  const pctRef = useRef(null);
  const isDoneRef = useRef(isDone);
  const onCompleteRef = useRef(onRingComplete);
  const notifiedRef = useRef(false);

  useEffect(() => {
    isDoneRef.current = isDone;
  }, [isDone]);

  useEffect(() => {
    onCompleteRef.current = onRingComplete;
  }, [onRingComplete]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    let size = 360;
    let dpr = 1;
    let cx = 180;
    let cy = 180;
    let mainArcR = 180;
    let innerArcR = 146;
    let cachedTicks = [];

    const startRad = -Math.PI / 2;
    const buildGeometry = () => {
      const rect = canvas.getBoundingClientRect();
      const nextSize = Math.max(240, Math.floor(rect.width || 360));
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.floor(nextSize * nextDpr);
      const nextH = Math.floor(nextSize * nextDpr);

      if (nextW === canvas.width && nextH === canvas.height && cachedTicks.length > 0) {
        return;
      }

      size = nextSize;
      dpr = nextDpr;
      canvas.width = nextW;
      canvas.height = nextH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cx = size / 2;
      cy = size / 2;
      const tickOuter = size * 0.47;
      mainArcR = size * 0.43;
      innerArcR = size * 0.405;

      cachedTicks = Array.from({ length: 72 }, (_, i) => {
        const frac = i / 72;
        const a = startRad + frac * Math.PI * 2;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        const isCardinal = i % 18 === 0;
        const isMajor = i % 6 === 0;
        const tickLen = isCardinal ? 9 : isMajor ? 5.5 : 3;
        const rIn = tickOuter - tickLen;
        return {
          frac,
          isCardinal,
          isMajor,
          x1: cx + cos * rIn,
          y1: cy + sin * rIn,
          x2: cx + cos * tickOuter,
          y2: cy + sin * tickOuter,
        };
      });
    };

    buildGeometry();
    const ro = new ResizeObserver(buildGeometry);
    ro.observe(canvas);

    let p = 0;
    let t = 0;
    let lastTs = 0;
    let completeAt = 0;
    let rafId = 0;
    let lastShownPct = -1;

    const step = (now) => {
      if (!lastTs) {
        lastTs = now;
        rafId = window.requestAnimationFrame(step);
        return;
      }
      const dt = Math.min(0.033, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      t += dt;

      const activeT = Math.max(0, t - 0.09);
      const target = isDoneRef.current ? 1 : 0.92;
      const baseDur = 1.32;
      if (!isDoneRef.current) {
        const u = Math.min(1, activeT / baseDur);
        const eased = -(Math.cos(Math.PI * u) - 1) / 2;
        p = Math.max(p, eased * target);
      } else {
        const remaining = 1 - p;
        const stepRate = Math.max(0.45, remaining * 4.5);
        p = Math.min(1, p + stepRate * dt);
      }

      const pct = Math.min(100, Math.round(p * 100));
      if (pct !== lastShownPct && pctRef.current) {
        lastShownPct = pct;
        pctRef.current.textContent = `LONG SƠN · ${pct}%`;
      }

      if (p >= 0.995 && !completeAt) {
        completeAt = t;
      }

      const sweepRad = p * Math.PI * 2;
      ctx.clearRect(0, 0, size, size);

      const drawTickBatch = (filterFn, strokeStyle, lineWidth) => {
        ctx.beginPath();
        for (let i = 0; i < cachedTicks.length; i += 1) {
          const tk = cachedTicks[i];
          if (filterFn(tk)) {
            ctx.moveTo(tk.x1, tk.y1);
            ctx.lineTo(tk.x2, tk.y2);
          }
        }
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      };

      drawTickBatch((tk) => !tk.isCardinal && tk.frac > p, 'rgba(25, 27, 25, 0.12)', 0.75);
      drawTickBatch((tk) => !tk.isCardinal && !tk.isMajor && tk.frac <= p, 'rgba(67, 133, 138, 0.42)', 0.8);
      drawTickBatch((tk) => !tk.isCardinal && tk.isMajor && tk.frac <= p, 'rgba(23, 79, 64, 0.62)', 1.1);
      drawTickBatch((tk) => tk.isCardinal && tk.frac > p, 'rgba(195, 75, 50, 0.25)', 1.4);
      drawTickBatch((tk) => tk.isCardinal && tk.frac <= p, 'rgba(195, 75, 50, 0.85)', 1.4);

      ctx.beginPath();
      ctx.arc(cx, cy, mainArcR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(25, 27, 25, 0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (p > 0.005) {
        const endRad = startRad + sweepRad;
        ctx.beginPath();
        ctx.arc(cx, cy, mainArcR, startRad, endRad);
        ctx.strokeStyle = '#C34B32';
        ctx.lineWidth = 1.9;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx + Math.cos(endRad) * mainArcR, cy + Math.sin(endRad) * mainArcR, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#C34B32';
        ctx.fill();
      }

      if (p > 0.01) {
        const counterStart = Math.PI / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, innerArcR, counterStart, counterStart - sweepRad * 0.85, true);
        ctx.strokeStyle = 'rgba(67, 133, 138, 0.58)';
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      if (completeAt) {
        const age = t - completeAt;
        if (age >= 0.16 && !notifiedRef.current) {
          notifiedRef.current = true;
          onCompleteRef.current?.();
        }
        if (age < 0.5) {
          const k = age / 0.5;
          ctx.beginPath();
          ctx.arc(cx, cy, mainArcR + k * (size * 0.055), 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(67, 133, 138, ${(0.45 * (1 - k)).toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        } else {
          rafId = 0;
          return;
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="tide-preloader-stage">
      <div className="tide-preloader-ring-wrap">
        <canvas ref={canvasRef} className="tide-preloader-canvas" aria-hidden="true" />
        <div className="tide-preloader-emblem-slot">{children}</div>
      </div>
      <span ref={pctRef} className="tide-preloader-pct" aria-hidden="true">
        LONG SƠN · 0%
      </span>
    </div>
  );
});

export default EstuaryTidePreloaderRing;
