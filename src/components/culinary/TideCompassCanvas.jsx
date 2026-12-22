import { memo, useEffect, useRef } from 'react';

const TideCompassCanvas = memo(function TideCompassCanvas({ angleRef, progressRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const isDesktop = window.matchMedia('(min-width: 960px)').matches;
    const canvas = canvasRef.current;
    if (!isDesktop || !canvas) return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    let size = 240;
    let dpr = 1;
    let rafId = 0;
    let isVisible = false;
    let prevAngle = 0;
    let smoothVel = 0;
    let time = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      size = Math.max(160, Math.floor(rect.width || 240));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(size * dpr);
      canvas.height = Math.floor(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = () => {
      const cx = size / 2;
      const cy = size / 2;
      const maxR = size * 0.46;

      const angleDeg = angleRef.current || 0;
      const progress = Math.max(0, Math.min(1, progressRef.current || 0));
      const rawVel = Math.abs(angleDeg - prevAngle);
      prevAngle = angleDeg;
      smoothVel += (rawVel - smoothVel) * 0.1;
      time += 0.015 + Math.min(0.06, smoothVel * 0.012);

      ctx.clearRect(0, 0, size, size);

      for (let rIdx = 0; rIdx < 3; rIdx += 1) {
        const phase = (time * 0.35 + rIdx * 0.333) % 1;
        const radius = maxR * (0.48 + phase * 0.5);
        const alpha = Math.sin(phase * Math.PI) * (0.14 + Math.min(0.14, smoothVel * 0.03));

        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(62, 99, 89, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      const counterRad = (-angleDeg * 0.45 * Math.PI) / 180;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(counterRad);

      const outerR = maxR * 0.94;
      for (let i = 0; i < 72; i += 1) {
        const a = (i * 5 * Math.PI) / 180;
        const isMajor = i % 18 === 0;
        const isMid = i % 6 === 0;
        const innerR = isMajor ? outerR - 9 : isMid ? outerR - 5.5 : outerR - 3;

        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
        ctx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
        ctx.strokeStyle = isMajor
          ? 'rgba(156, 66, 43, 0.55)'
          : isMid
            ? 'rgba(25, 27, 25, 0.28)'
            : 'rgba(25, 27, 25, 0.14)';
        ctx.lineWidth = isMajor ? 1.3 : 0.85;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.setLineDash([2.5, 4.5]);
      ctx.arc(0, 0, maxR * 0.78, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(25, 27, 25, 0.16)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const arcR = maxR * 0.67;
      ctx.beginPath();
      ctx.arc(cx, cy, arcR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(25, 27, 25, 0.1)';
      ctx.lineWidth = 1;
      ctx.stroke();

      const startRad = -Math.PI / 2;
      const endRad = startRad + (0.08 + progress * 0.92) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, arcR, startRad, endRad);
      ctx.strokeStyle = 'rgba(156, 66, 43, 0.62)';
      ctx.lineWidth = 1.65;
      ctx.lineCap = 'round';
      ctx.stroke();

      const bx = cx + Math.cos(endRad) * arcR;
      const by = cy + Math.sin(endRad) * arcR;
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#9C422B';
      ctx.fill();

      const cardR = maxR * 0.98;
      [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((rad) => {
        const px = cx + Math.cos(rad) * cardR;
        const py = cy + Math.sin(rad) * cardR;
        ctx.beginPath();
        ctx.arc(px, py, 1.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(156, 66, 43, 0.45)';
        ctx.fill();
      });

      ctx.beginPath();
      ctx.arc(cx, cy, maxR * 0.24, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(25, 27, 25, 0.14)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy - maxR * 0.24);
      ctx.lineTo(cx, cy - maxR * 0.56);
      ctx.strokeStyle = 'rgba(156, 66, 43, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#9C422B';
      ctx.fill();
    };

    const loop = () => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      drawFrame();
      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    resize();
    drawFrame();

    const ro = new ResizeObserver(() => {
      resize();
      drawFrame();
    });
    ro.observe(canvas);

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !rafId && !prefersReducedMotion) {
          rafId = window.requestAnimationFrame(loop);
        }
      },
      { rootMargin: '120px 0px' }
    );
    io.observe(canvas);

    return () => {
      isVisible = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
    };
  }, [angleRef, progressRef]);

  return <canvas ref={canvasRef} className="wheel-hub-canvas" aria-hidden="true" />;
});

export default TideCompassCanvas;
