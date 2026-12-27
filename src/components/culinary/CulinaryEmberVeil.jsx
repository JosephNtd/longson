import { memo, useEffect, useRef } from 'react';

const MAX_DPR = 1.75;

function createEmbers(count) {
  const arr = [];
  for (let i = 0; i < count; i += 1) {
    arr.push({
      x: 0.08 + ((i * 0.6180339887) % 1) * 0.84,
      y: ((i * 0.3819660113) + 0.11) % 1,
      r: 0.8 + (i % 4) * 0.45,
      vx: ((i % 2 === 0 ? 1 : -1) * (0.002 + (i % 5) * 0.0008)),
      vy: -(0.008 + (i % 6) * 0.0028),
      phase: i * 1.19,
      alpha: 0.18 + (i % 4) * 0.09,
    });
  }
  return arr;
}

function createHeatWisps(count) {
  const arr = [];
  for (let i = 0; i < count; i += 1) {
    arr.push({
      x: 0.15 + (i / Math.max(1, count - 1)) * 0.7,
      y: 0.18 + ((i * 0.37) % 0.68),
      rx: 0.14 + (i % 3) * 0.05,
      ry: 0.08 + (i % 2) * 0.035,
      phase: i * 1.7,
      speed: 0.18 + (i % 4) * 0.06,
      alpha: 0.045 + (i % 3) * 0.015,
    });
  }
  return arr;
}

// Lớp hơi ấm và tàn lửa than hồng mảnh đặt làm nền trong vùng 3 món nướng trên sông.
// Tự dừng hoàn toàn khi ra khỏi khung nhìn, ẩn tab hoặc bật prefers-reduced-motion.
const CulinaryEmberVeil = memo(function CulinaryEmberVeil() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let rafId = 0;
    let lastTs = 0;
    let elapsed = 0;
    let inView = false;
    let docVisible = !document.hidden;
    let embers = [];
    let wisps = [];

    const resize = () => {
      const rect = host.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) return;
      w = rect.width;
      h = rect.height;
      const isCompact = w < 768;
      const maxDpr = isCompact ? 1.5 : MAX_DPR;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const emberCount = isCompact ? 10 : 26;
      const wispCount = isCompact ? 3 : 7;
      if (embers.length !== emberCount) embers = createEmbers(emberCount);
      if (wisps.length !== wispCount) wisps = createHeatWisps(wispCount);
    };

    const draw = (dt) => {
      if (w < 4 || h < 4) return;
      ctx.clearRect(0, 0, w, h);

      // Làn hơi ấm rất mờ lượn chậm dọc không gian bếp than
      for (let i = 0; i < wisps.length; i += 1) {
        const wp = wisps[i];
        const cx = (wp.x + Math.sin(elapsed * wp.speed + wp.phase) * 0.045) * w;
        const cy = (wp.y + Math.cos(elapsed * wp.speed * 0.7 + wp.phase) * 0.025) * h;
        const rx = wp.rx * w;
        const ry = wp.ry * h;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / Math.max(1, rx));
        const grad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
        grad.addColorStop(0, `rgba(196, 98, 52, ${wp.alpha})`);
        grad.addColorStop(0.55, `rgba(218, 152, 92, ${(wp.alpha * 0.4).toFixed(4)})`);
        grad.addColorStop(1, 'rgba(218, 152, 92, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Ít tàn lửa & tro ấm mảnh bay chậm lên trên
      for (let i = 0; i < embers.length; i += 1) {
        const em = embers[i];
        em.x += em.vx * dt + Math.sin(elapsed * 0.9 + em.phase) * 0.00025;
        em.y += em.vy * dt;
        if (em.y < -0.02) {
          em.y = 1.02;
          em.x = 0.1 + ((em.x + 0.37) % 0.8);
        }
        if (em.x < 0.02) em.x = 0.98;
        if (em.x > 0.98) em.x = 0.02;

        const flicker = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(elapsed * 2.1 + em.phase));
        const a = em.alpha * flicker;
        const ex = em.x * w;
        const ey = em.y * h;
        const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, em.r * 3.4);
        g.addColorStop(0, `rgba(214, 102, 46, ${a.toFixed(4)})`);
        g.addColorStop(0.5, `rgba(182, 74, 34, ${(a * 0.38).toFixed(4)})`);
        g.addColorStop(1, 'rgba(182, 74, 34, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ex, ey, em.r * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const stop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now) => {
      rafId = 0;
      if (!inView || !docVisible) return;
      const dt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 1 / 60;
      lastTs = now;
      elapsed += dt;
      draw(dt);
      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (rafId || !inView || !docVisible) return;
      lastTs = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) start();
        else stop();
      },
      { threshold: 0.01, rootMargin: '120px 0px' }
    );
    io.observe(host);

    const onVisibility = () => {
      docVisible = !document.hidden;
      if (docVisible && inView) start();
      else stop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(resize);
      ro.observe(host);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }

    resize();

    return () => {
      stop();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="culinary-ember-veil" aria-hidden="true" />;
});

export default CulinaryEmberVeil;
