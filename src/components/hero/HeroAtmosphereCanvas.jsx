import { memo, useEffect, useRef } from 'react';

const MAX_DPR = 1.75;

function createMotes(count) {
  const motes = [];
  for (let i = 0; i < count; i += 1) {
    // Concentrate motes gently in the sunlit mid-to-right estuary air
    const rx = 0.16 + ((i * 0.6180339887) % 1) * 0.82;
    const ry = 0.12 + (((i * 0.3819660113) + 0.17) % 1) * 0.78;
    motes.push({
      x: rx,
      y: ry,
      r: 0.9 + (i % 5) * 0.34,
      vx: 0.0022 + (i % 7) * 0.00055,
      vy: -(0.003 + (i % 4) * 0.0009),
      phase: i * 1.37,
      twinkleSpeed: 0.55 + (i % 6) * 0.16,
      alpha: 0.22 + (i % 4) * 0.11,
      depth: 0.4 + (i % 3) * 0.32,
    });
  }
  return motes;
}

function createCaustics(count) {
  const bands = [];
  for (let i = 0; i < count; i += 1) {
    bands.push({
      x: 0.28 + ((i * 0.47) % 0.66),
      y: 0.58 + (i / count) * 0.28,
      w: 0.065 + (i % 4) * 0.026,
      h: 0.0045 + (i % 3) * 0.002,
      phase: i * 0.92,
      speed: 0.62 + (i % 5) * 0.14,
      alpha: 0.085 + (i % 3) * 0.032,
    });
  }
  return bands;
}

function drawPalmFrond(ctx, originX, originY, length, baseAngle, curve, sway, leafCount, scale) {
  ctx.save();
  ctx.translate(originX, originY);
  ctx.rotate(baseAngle + sway);

  // Delicate curved rachis (midrib)
  const tipX = length;
  const tipY = curve * length;
  const cpX = length * 0.52;
  const cpY = curve * length * 0.28;

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(cpX, cpY, tipX, tipY);
  ctx.strokeStyle = 'rgba(34, 44, 36, 0.13)';
  ctx.lineWidth = 1.6 * scale;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Whisper-thin mangrove / nipa leaflets along both sides of the spine
  for (let i = 2; i <= leafCount; i += 1) {
    const t = i / (leafCount + 1);
    const inv = 1 - t;
    const bx = 2 * inv * t * cpX + t * t * tipX;
    const by = 2 * inv * t * cpY + t * t * tipY;
    const tx = 2 * inv * (cpX - 0) + 2 * t * (tipX - cpX);
    const ty = 2 * inv * (cpY - 0) + 2 * t * (tipY - cpY);
    const tangent = Math.atan2(ty, tx);

    const envelope = Math.sin(t * Math.PI);
    const leafLen = (26 + envelope * 58) * scale;
    const leafWidth = (2.1 + envelope * 2.8) * scale;
    const leafFlutter = sway * (0.4 + t * 0.85);

    for (let side = -1; side <= 1; side += 2) {
      const a = tangent + side * (0.72 - t * 0.22) + leafFlutter * 0.35;
      const lx = bx + Math.cos(a) * leafLen;
      const ly = by + Math.sin(a) * leafLen + 4 * scale;
      const mx = bx + Math.cos(a - side * 0.14) * leafLen * 0.52;
      const my = by + Math.sin(a - side * 0.14) * leafLen * 0.52;

      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(
        mx - Math.sin(a) * leafWidth,
        my + Math.cos(a) * leafWidth,
        lx,
        ly
      );
      ctx.quadraticCurveTo(
        mx + Math.sin(a) * leafWidth * 0.5,
        my - Math.cos(a) * leafWidth * 0.5,
        bx,
        by
      );
      ctx.fillStyle = `rgba(30, 44, 33, ${(0.082 + envelope * 0.038).toFixed(4)})`;
      ctx.fill();
    }
  }

  ctx.restore();
}

const HeroAtmosphereCanvas = memo(function HeroAtmosphereCanvas({ containerRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = containerRef?.current || canvas?.parentElement;
    if (!canvas || !host) return undefined;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let inView = true;
    let pageVisible = !document.hidden;
    let lastTs = 0;
    let elapsed = 0;

    // Smooth pointer parallax (-1..1)
    let targetPx = 0;
    let targetPy = 0;
    let curPx = 0;
    let curPy = 0;

    let motes = [];
    let caustics = [];

    const resize = () => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      width = rect.width;
      height = rect.height;
      const maxDpr = width < 768 ? 1.5 : MAX_DPR;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isCompact = width < 768;
      const moteCount = isCompact ? 16 : 32;
      const causticCount = isCompact ? 10 : 18;
      if (motes.length !== moteCount) {
        motes = createMotes(moteCount);
      }
      if (caustics.length !== causticCount) {
        caustics = createCaustics(causticCount);
      }

      if (reducedMotion) {
        renderFrame(0, 0);
      }
    };

    const renderFrame = (t, dt) => {
      if (width <= 0 || height <= 0) return;

      const lerpK = dt > 0 ? Math.min(1, dt * 3.8) : 1;
      curPx += (targetPx - curPx) * lerpK;
      curPy += (targetPy - curPy) * lerpK;

      ctx.clearRect(0, 0, width, height);

      const pxShift = curPx * 18;
      const pyShift = curPy * 10;

      // 1. Warm dawn sunlight shafts descending softly from upper-right
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const sunOriginX = width * 0.78 + pxShift * 0.7;
      const sunOriginY = -height * 0.08 + pyShift * 0.4;

      const beams = [
        { spread: -0.52, widthRatio: 0.15, alpha: 0.145, speed: 0.32, phase: 0.2 },
        { spread: -0.34, widthRatio: 0.19, alpha: 0.165, speed: 0.25, phase: 1.5 },
        { spread: -0.15, widthRatio: 0.13, alpha: 0.13, speed: 0.38, phase: 2.8 },
        { spread: 0.04, widthRatio: 0.16, alpha: 0.115, speed: 0.29, phase: 4.1 },
      ];

      for (let i = 0; i < beams.length; i += 1) {
        const b = beams[i];
        const breathe = 0.72 + 0.28 * Math.sin(t * b.speed + b.phase);
        const driftX = Math.sin(t * 0.18 + b.phase) * width * 0.015;
        const targetX = sunOriginX + b.spread * width + driftX - pxShift * 0.45;
        const targetY = height * 0.96;
        const halfTop = width * b.widthRatio * 0.18;
        const halfBot = width * b.widthRatio * 0.62;

        const grad = ctx.createLinearGradient(sunOriginX, sunOriginY, targetX, targetY);
        grad.addColorStop(0, `rgba(255, 238, 194, ${(b.alpha * breathe).toFixed(4)})`);
        grad.addColorStop(0.45, `rgba(255, 222, 158, ${(b.alpha * 0.56 * breathe).toFixed(4)})`);
        grad.addColorStop(1, 'rgba(255, 214, 148, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(sunOriginX - halfTop, sunOriginY);
        ctx.lineTo(sunOriginX + halfTop, sunOriginY);
        ctx.lineTo(targetX + halfBot, targetY);
        ctx.lineTo(targetX - halfBot, targetY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 2. Estuary morning mist ribbons hovering softly over the water horizon
      ctx.save();
      const mistLayers = [
        { y: 0.48, h: 0.13, speed: 0.09, alpha: 0.09, phase: 0.0 },
        { y: 0.56, h: 0.15, speed: -0.07, alpha: 0.075, phase: 2.1 },
        { y: 0.64, h: 0.12, speed: 0.055, alpha: 0.06, phase: 4.0 },
      ];

      for (let i = 0; i < mistLayers.length; i += 1) {
        const m = mistLayers[i];
        const cx = width * (0.52 + Math.sin(t * m.speed + m.phase) * 0.14) - pxShift * (0.35 + i * 0.15);
        const cy = height * m.y + pyShift * 0.25;
        const rx = width * (0.44 + i * 0.06);
        const ry = height * m.h;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        const mistGrad = ctx.createRadialGradient(0, 0, rx * 0.06, 0, 0, rx);
        mistGrad.addColorStop(0, `rgba(248, 243, 232, ${m.alpha})`);
        mistGrad.addColorStop(0.55, `rgba(245, 240, 228, ${(m.alpha * 0.42).toFixed(4)})`);
        mistGrad.addColorStop(1, 'rgba(245, 240, 228, 0)');
        ctx.fillStyle = mistGrad;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // 3. Soft warm water caustics in the sunlit estuary zone
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < caustics.length; i += 1) {
        const c = caustics[i];
        const shimmer = 0.45 + 0.55 * Math.sin(t * c.speed + c.phase);
        const cx = c.x * width + Math.sin(t * 0.42 + c.phase) * 14 - pxShift * 0.35;
        const cy = c.y * height + Math.cos(t * 0.31 + c.phase) * 2.5 - pyShift * 0.2;
        const rx = c.w * width * (0.88 + shimmer * 0.22);
        const ry = Math.max(2, c.h * height);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        cg.addColorStop(0, `rgba(255, 236, 184, ${(c.alpha * shimmer).toFixed(4)})`);
        cg.addColorStop(0.6, `rgba(255, 218, 146, ${(c.alpha * 0.32 * shimmer).toFixed(4)})`);
        cg.addColorStop(1, 'rgba(255, 218, 146, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // 4. Floating sunlit dust motes & estuary dew sparkles
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < motes.length; i += 1) {
        const m = motes[i];
        if (dt > 0) {
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          if (m.x > 1.04) m.x = 0.14;
          if (m.y < 0.04) {
            m.y = 0.92;
            m.x = 0.18 + ((m.x + 0.37) % 0.8);
          }
        }
        const swayX = Math.sin(t * 0.72 + m.phase) * 9;
        const swayY = Math.cos(t * 0.56 + m.phase) * 5;
        const mx = m.x * width + swayX + pxShift * m.depth * 0.65;
        const my = m.y * height + swayY + pyShift * m.depth * 0.45;
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * m.twinkleSpeed + m.phase));
        const a = m.alpha * twinkle;

        const r = m.r * (1 + twinkle * 0.25);
        const mg = ctx.createRadialGradient(mx, my, 0, mx, my, r * 2.6);
        mg.addColorStop(0, `rgba(255, 248, 224, ${a.toFixed(4)})`);
        mg.addColorStop(0.45, `rgba(255, 228, 168, ${(a * 0.45).toFixed(4)})`);
        mg.addColorStop(1, 'rgba(255, 228, 168, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, r * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 5. Whisper-thin mangrove / nipa palm frond shadows swaying at the outer-right rim
      if (width >= 640) {
        const frondScale = Math.min(1.12, Math.max(0.7, width / 1360));
        const windA = Math.sin(t * 0.48) * 0.032 + Math.sin(t * 1.12) * 0.008;
        const windB = Math.sin(t * 0.41 + 1.4) * 0.028 + Math.cos(t * 0.95) * 0.007;

        drawPalmFrond(
          ctx,
          width + 18 + pxShift * 0.45,
          height * 0.04 + pyShift * 0.3,
          260 * frondScale,
          2.68,
          0.18,
          windA,
          13,
          frondScale
        );
        drawPalmFrond(
          ctx,
          width + 12 + pxShift * 0.55,
          height * 0.16 + pyShift * 0.35,
          205 * frondScale,
          2.92,
          0.14,
          windB,
          10,
          frondScale * 0.88
        );
      }
    };

    const tick = (now) => {
      rafId = 0;
      if (!inView || !pageVisible || reducedMotion) return;
      const dt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 1 / 60;
      lastTs = now;
      elapsed += dt;
      renderFrame(elapsed, dt);
      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (rafId || !inView || !pageVisible || reducedMotion) return;
      lastTs = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    const stop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onPointerMove = (e) => {
      if (!inView || host.classList.contains('is-offscreen')) return;
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetPx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
      targetPy = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
    };

    const onPointerLeave = () => {
      targetPx = 0;
      targetPy = 0;
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) start();
        else stop();
      },
      { threshold: 0.01 }
    );
    io.observe(host);

    const onVisibility = () => {
      pageVisible = !document.hidden;
      if (pageVisible) start();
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

    if (isFinePointer && !reducedMotion) {
      host.addEventListener('pointermove', onPointerMove, { passive: true });
      host.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    resize();
    start();

    return () => {
      stop();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', resize);
      if (isFinePointer && !reducedMotion) {
        host.removeEventListener('pointermove', onPointerMove);
        host.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  }, [containerRef]);

  return (
    <canvas
      ref={canvasRef}
      className="hj-atmosphere-canvas"
      aria-hidden="true"
    />
  );
});

export default HeroAtmosphereCanvas;
