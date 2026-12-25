import {
  MAP_W, MAP_H,
  CLOUDS, BIRDS, SWIM_FISH, JUMP_FISH, SUN_MOTES,
  PARALLAX_MIST, INTRO_CLOUD_PART
} from '../config/mapConfig.js';
import { drawBarefootOnCanvas } from '../../../shared/barefootGeometry.js';

function makeRadialSprite(size, innerRgba, midRgba, outerRgba) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const half = size * 0.5;
  const g = ctx.createRadialGradient(half, half, size * 0.04, half, half, half);
  g.addColorStop(0, innerRgba);
  g.addColorStop(0.45, midRgba);
  g.addColorStop(1, outerRgba);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

export function createAtmosphereEngine(atmoCanvas, screenMarkers, projectToScreen, reducedMotion, tilesBase = './tiles') {
  let disposed = false;
  const ctx = atmoCanvas.getContext('2d');

  // Clone mutable entity states per instance so module-level config arrays stay immutable
  const clouds = CLOUDS.map((c) => ({ ...c, pushX: 0, pushY: 0 }));
  const birds = BIRDS.map((b) => ({ ...b }));
  const sunMotes = SUN_MOTES.map((m) => ({ ...m }));
  const parallaxMist = PARALLAX_MIST.map((m) => ({ ...m }));

  const CLOUD_SPRITES = Array.from({ length: 10 }, (_, idx) => {
    const im = new Image();
    im.src = `${tilesBase}/cloud-${idx + 1}.webp`;
    return im;
  });

  const CLOUD_SHADOW_SPRITE = makeRadialSprite(64, 'rgba(42, 38, 32, 0.06)', 'rgba(42, 38, 32, 0.025)', 'rgba(42, 38, 32, 0)');
  const MIST_PUFF_SPRITE = makeRadialSprite(128, 'rgba(252, 249, 242, 0.24)', 'rgba(248, 244, 234, 0.10)', 'rgba(248, 244, 234, 0)');
  const INTRO_MIST_SPRITE = makeRadialSprite(128, 'rgba(252, 249, 242, 0.94)', 'rgba(246, 242, 232, 0.68)', 'rgba(246, 242, 232, 0)');

  let waterMaskData = null;
  const WM_W = 256, WM_H = 164;
  const wmImg = new Image();
  wmImg.onload = () => {
    if (disposed) return;
    const c = document.createElement('canvas');
    c.width = WM_W; c.height = WM_H;
    const wctx = c.getContext('2d');
    wctx.drawImage(wmImg, 0, 0, WM_W, WM_H);
    const raw = wctx.getImageData(0, 0, WM_W, WM_H).data;
    waterMaskData = new Uint8Array(WM_W * WM_H);
    for (let i = 0; i < waterMaskData.length; i++) waterMaskData[i] = raw[i * 4];
    c.width = 0;
    c.height = 0;
  };
  wmImg.src = `${tilesBase}/water_mask.png`;

  function isWater(wx, wy) {
    if (!waterMaskData) return true;
    const ix = Math.floor((wx / MAP_W) * WM_W);
    const iy = Math.floor((wy / MAP_H) * WM_H);
    if (ix < 0 || ix >= WM_W || iy < 0 || iy >= WM_H) return false;
    return waterMaskData[iy * WM_W + ix] > 180;
  }

  const state = {
    flightTrail: null,
    activeRipple: null,
    introParting: null,
    lastAtmoTime: performance.now()
  };

  const pointer = { sx: -9999, sy: -9999 };
  const waterWakes = [];

  function setPointerScreen(sx, sy) {
    pointer.sx = sx;
    pointer.sy = sy;
  }

  function addWaterWake(wx, wy, angle = 0) {
    if (!isWater(wx, wy)) return false;
    const now = performance.now();
    waterWakes.push({ x: wx, y: wy, angle, t0: now });
    if (waterWakes.length > 26) waterWakes.shift();
    return true;
  }

  function resetClock() {
    state.lastAtmoTime = performance.now();
  }

  function hasTransientEffects() {
    return !!(state.flightTrail || state.activeRipple || state.introParting || waterWakes.length > 0);
  }

  function draw(basis, cam, w, h, atmoDpr, now, light = null) {
    if (disposed || !ctx) return;
    const night = light?.night ?? 0;
    const dt = Math.min(0.05, (now - state.lastAtmoTime) / 1000);
    state.lastAtmoTime = now;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, atmoCanvas.width, atmoCanvas.height);
    if (reducedMotion) return;

    ctx.save();
    try {
    ctx.scale(atmoDpr, atmoDpr);

    const cosTilt = Math.max(0.35, Math.cos((cam.tilt * Math.PI) / 180));
    for (let i = 0; i < parallaxMist.length; i++) {
      const m = parallaxMist[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x > MAP_W + 420) m.x = -420;
      if (m.y < -320) m.y = MAP_H + 320;
      const mp = projectToScreen(m.x, m.z, m.y, basis, w, h);
      if (!mp.visible || mp.sx < -420 || mp.sx > w + 420 || mp.sy < -260 || mp.sy > h + 260) continue;
      const closeFade = mp.depth < 720 ? Math.max(0.12, (mp.depth - 280) / 440) : 1.0;
      const dw = m.rx * mp.scale * 1.15;
      const dh = m.ry * mp.scale * (0.75 + 0.25 * cosTilt) * 1.15;
      ctx.globalAlpha = m.alpha * closeFade;
      ctx.drawImage(MIST_PUFF_SPRITE, mp.sx - dw * 0.5, mp.sy - dh * 0.5, dw, dh);
    }
    ctx.globalAlpha = 1;

    const perspY = 0.80 + 0.20 * Math.sin((cam.tilt * Math.PI) / 180);
    clouds.forEach((cl) => {
      cl.x += cl.vx * dt;
      cl.y += cl.vy * dt;
      if (cl.x > MAP_W + 420) cl.x = -420;
      if (cl.y < -320) cl.y = MAP_H + 320;

      const spr = CLOUD_SPRITES[cl.sprite];
      if (!spr || !spr.complete || !spr.naturalWidth) return;

      const sh = projectToScreen(cl.x + 65, 0.0, cl.y + 80, basis, w, h);
      const skyP = projectToScreen(cl.x, cl.z * 1.15, cl.y, basis, w, h);
      if (!skyP.visible || skyP.sx < -420 || skyP.sx > w + 420 || skyP.sy < -260 || skyP.sy > h + 260) return;

      let targetPushX = 0;
      let targetPushY = 0;
      const pdx = skyP.sx - pointer.sx;
      const pdy = skyP.sy - pointer.sy;
      const pDist = Math.hypot(pdx, pdy);
      if (pDist > 1 && pDist < 175) {
        const force = (1 - pDist / 175);
        const pushMag = force * force * 54;
        targetPushX = (pdx / pDist) * pushMag;
        targetPushY = (pdy / pDist) * pushMag * 0.65;
      }
      cl.pushX = (cl.pushX || 0) + (targetPushX - (cl.pushX || 0)) * Math.min(1, dt * 5.5);
      cl.pushY = (cl.pushY || 0) + (targetPushY - (cl.pushY || 0)) * Math.min(1, dt * 5.5);

      const drawW = spr.naturalWidth * cl.scale * skyP.scale * 0.72;
      const drawH = spr.naturalHeight * cl.scale * skyP.scale * 0.72 * perspY;
      const closeFade = skyP.depth < 700 ? Math.max(0.18, (skyP.depth - 300) / 400) : 1.0;

      if (sh.visible) {
        const sW = Math.max(64, drawW * 0.82);
        const sH = Math.max(24, drawW * 0.30 * cosTilt);
        ctx.globalAlpha = closeFade;
        ctx.drawImage(CLOUD_SHADOW_SPRITE, sh.sx + cl.pushX * 0.55 - sW * 0.5, sh.sy + cl.pushY * 0.55 - sH * 0.5, sW, sH);
      }

      ctx.save();
      ctx.globalAlpha = cl.alpha * closeFade * (1 - night * 0.42);
      ctx.translate(skyP.sx + cl.pushX, skyP.sy + cl.pushY);
      if (cl.flipX) ctx.scale(-1, 1);
      ctx.drawImage(spr, -drawW * 0.5, -drawH * 0.55, drawW, drawH);
      ctx.restore();
    });
    ctx.globalAlpha = 1;

    for (let i = waterWakes.length - 1; i >= 0; i--) {
      const wk = waterWakes[i];
      const age = Math.max(0, (now - wk.t0) / 920);
      if (age >= 1) {
        waterWakes.splice(i, 1);
        continue;
      }
      const wp = projectToScreen(wk.x, 0.005, wk.y, basis, w, h);
      if (!wp.visible) continue;
      const sc = Math.max(0.55, Math.min(1.45, wp.scale * 0.82));
      const fade = (1 - age) * (1 - age);
      const rad = Math.max(1, (5 + age * 22) * sc);
      const ry = Math.max(1, rad * 0.54 * Math.max(0.45, cosTilt));

      ctx.save();
      ctx.translate(wp.sx, wp.sy);
      ctx.strokeStyle = `rgba(255, 252, 244, ${(fade * 0.58).toFixed(3)})`;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.ellipse(0, 0, rad, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(62, 108, 122, ${(fade * 0.34).toFixed(3)})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(0.5, rad * 0.62), Math.max(0.5, ry * 0.62), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const tSec = now * 0.0042;
    birds.forEach((b) => {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x > MAP_W + 150) b.x = -150;
      if (b.x < -150) b.x = MAP_W + 150;
      if (b.y > MAP_H + 150) b.y = -150;
      if (b.y < -150) b.y = MAP_H + 150;

      const sh = projectToScreen(b.x + 14, 0.0, b.y + 18, basis, w, h);
      const bird = projectToScreen(b.x, 0.18, b.y, basis, w, h);
      if (!bird.visible || bird.sx < -40 || bird.sx > w + 40 || bird.sy < -40 || bird.sy > h + 40) return;

      const wing = Math.sin(tSec + b.phase) * 0.55 + 0.25;
      const sz = Math.max(3.2, Math.min(8.5, b.span * bird.scale * 0.52));

      if (sh.visible) {
        ctx.fillStyle = 'rgba(40, 36, 30, 0.14)';
        ctx.beginPath();
        ctx.ellipse(sh.sx, sh.sy, sz * 0.6, sz * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = 'rgba(53, 50, 45, 0.72)';
      ctx.lineWidth = 1.15;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bird.sx - sz, bird.sy + sz * wing * 0.55);
      ctx.quadraticCurveTo(bird.sx - sz * 0.45, bird.sy - sz * (0.45 - wing * 0.3), bird.sx, bird.sy);
      ctx.quadraticCurveTo(bird.sx + sz * 0.45, bird.sy - sz * (0.45 - wing * 0.3), bird.sx + sz, bird.sy + sz * wing * 0.55);
      ctx.stroke();
    });

    const tSwim = now * 0.001;
    if (cam.zoom > 1.85) {
      ctx.globalAlpha = Math.min(1.0, (cam.zoom - 1.85) / 0.75);

      SWIM_FISH.forEach((f, idx) => {
        const ang = tSwim * f.speed * f.dir + f.phase;
        // Stagger nhẹ bán kính & độ lệch để đàn cá bơi tự nhiên thành cụm thay vì xếp hàng thẳng tắp
        const radJitter = 1 + ((idx % 3) - 1) * 0.14;
        const latOff = Math.sin(tSwim * 0.9 + idx * 2.1) * 3.2;
        const fx = f.cx + Math.cos(ang) * f.rx * radJitter + latOff;
        const fy = f.cy + Math.sin(ang) * f.ry * radJitter - latOff * 0.6;
        if (!isWater(fx, fy)) return;
        const tx = -Math.sin(ang) * f.rx * f.dir;
        const ty = Math.cos(ang) * f.ry * f.dir;

        const p0 = projectToScreen(fx, 0.0, fy, basis, w, h);
        if (!p0.visible || p0.sx < -40 || p0.sx > w + 40 || p0.sy < -40 || p0.sy > h + 40) return;
        const pAhead = projectToScreen(fx + tx * 0.08, 0.0, fy + ty * 0.08, basis, w, h);
        const heading = Math.atan2(pAhead.sy - p0.sy, pAhead.sx - p0.sx);
        // Tỷ lệ nhỏ tinh tế so với ghe thuyền 3D (không còn cá khổng lồ)
        const len = Math.max(3.6, Math.min(9.5, f.size * p0.scale * 0.56));
        const phase = tSwim * 7.2 + f.phase * 4.5;
        const midWag = Math.sin(phase) * len * 0.07;
        const tailWag = Math.sin(phase - 1.35) * len * 0.24;
        const finBeat = Math.sin(phase * 0.5) * 0.09;
        const isWarmSpecies = (idx % 3 === 1);

        // 1. Bóng cá chìm dưới đáy theo hướng nắng cố định (không xoay ngược theo thân cá)
        ctx.save();
        ctx.translate(p0.sx + len * 0.22, p0.sy + len * 0.34);
        ctx.rotate(heading);
        ctx.fillStyle = `rgba(22, 54, 68, ${(0.15 * (1 - night * 0.4)).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(len * 0.56, 0);
        ctx.quadraticCurveTo(len * 0.12, -len * 0.21 + midWag, -len * 0.36, midWag * 0.8);
        ctx.lineTo(-len * 0.84, tailWag + len * 0.20);
        ctx.quadraticCurveTo(-len * 0.62, tailWag, -len * 0.84, tailWag - len * 0.20);
        ctx.lineTo(-len * 0.36, midWag * 0.8);
        ctx.quadraticCurveTo(len * 0.12, len * 0.21 + midWag, len * 0.56, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // 2. Thân cá chính + vệt nước + vây nhỏ gọn tinh tế
        ctx.save();
        ctx.translate(p0.sx, p0.sy);
        ctx.rotate(heading);

        // Vệt sóng rẽ nước mảnh phía sau
        ctx.strokeStyle = `rgba(255, 252, 244, ${(0.22 * (1 - night * 0.5)).toFixed(3)})`;
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(-len * 0.25, -len * 0.15);
        ctx.quadraticCurveTo(-len * 0.82, -len * 0.30, -len * 1.45, -len * 0.46);
        ctx.moveTo(-len * 0.25, len * 0.15);
        ctx.quadraticCurveTo(-len * 0.82, len * 0.30, -len * 1.45, len * 0.46);
        ctx.stroke();

        // Hai vây ngực nhỏ gọn (không xòe to như cánh máy bay)
        ctx.fillStyle = isWarmSpecies ? 'rgba(148, 114, 72, 0.38)' : 'rgba(68, 122, 138, 0.38)';
        ctx.beginPath();
        ctx.moveTo(len * 0.20, -len * 0.12);
        ctx.quadraticCurveTo(len * 0.06, -len * (0.28 + finBeat), -len * 0.10, -len * (0.20 + finBeat * 0.5));
        ctx.quadraticCurveTo(len * 0.04, -len * 0.12, len * 0.20, -len * 0.12);
        ctx.moveTo(len * 0.20, len * 0.12);
        ctx.quadraticCurveTo(len * 0.06, len * (0.28 - finBeat), -len * 0.10, len * (0.20 - finBeat * 0.5));
        ctx.quadraticCurveTo(len * 0.04, len * 0.12, len * 0.20, len * 0.12);
        ctx.fill();

        // Đuôi cá chẻ quạt mềm
        ctx.fillStyle = isWarmSpecies ? 'rgba(138, 102, 62, 0.54)' : 'rgba(58, 106, 122, 0.54)';
        ctx.beginPath();
        ctx.moveTo(-len * 0.34, midWag * 0.9);
        ctx.quadraticCurveTo(-len * 0.60, tailWag * 0.6 - len * 0.13, -len * 0.88, tailWag - len * 0.23);
        ctx.quadraticCurveTo(-len * 0.66, tailWag, -len * 0.88, tailWag + len * 0.23);
        ctx.quadraticCurveTo(-len * 0.60, tailWag * 0.6 + len * 0.13, -len * 0.34, midWag * 0.9);
        ctx.closePath();
        ctx.fill();

        // Thân cá chuyển sắc màu nước dịu (cảm giác chìm dưới mặt nước trong)
        const bodyGrad = ctx.createLinearGradient(len * 0.58, 0, -len * 0.40, 0);
        if (isWarmSpecies) {
          bodyGrad.addColorStop(0, 'rgba(150, 114, 72, 0.68)');
          bodyGrad.addColorStop(0.5, 'rgba(182, 148, 104, 0.64)');
          bodyGrad.addColorStop(1, 'rgba(116, 86, 54, 0.58)');
        } else {
          bodyGrad.addColorStop(0, 'rgba(46, 94, 110, 0.66)');
          bodyGrad.addColorStop(0.5, 'rgba(82, 134, 148, 0.62)');
          bodyGrad.addColorStop(1, 'rgba(42, 82, 98, 0.56)');
        }
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(len * 0.60, 0);
        ctx.quadraticCurveTo(len * 0.20, -len * 0.22 + midWag, -len * 0.38, midWag * 0.9);
        ctx.quadraticCurveTo(len * 0.20, len * 0.22 + midWag, len * 0.60, 0);
        ctx.closePath();
        ctx.fill();

        // Vệt sống lưng bắt sáng nhẹ
        ctx.strokeStyle = isWarmSpecies
          ? `rgba(248, 232, 196, ${(0.40 * (1 - night * 0.5)).toFixed(3)})`
          : `rgba(222, 244, 246, ${(0.42 * (1 - night * 0.5)).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.55, len * 0.07);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(len * 0.36, -len * 0.01);
        ctx.quadraticCurveTo(len * 0.06, -len * 0.04 + midWag * 0.5, -len * 0.20, midWag * 0.7);
        ctx.stroke();
        ctx.restore();
      });

      JUMP_FISH.forEach((jf) => {
        const cycle = (tSwim + jf.offset) % jf.period;
        const jumpDur = 1.05;
        if (cycle < jumpDur) {
          const u = cycle / jumpDur;
          const arcElev = 4.0 * u * (1.0 - u) * 0.075;
          const fx = jf.x + jf.dx * u;
          const fy = jf.y + jf.dy * u;
          if (!isWater(fx, fy)) return;
          const p = projectToScreen(fx, arcElev, fy, basis, w, h);
          const pGround = projectToScreen(fx, 0.0, fy, basis, w, h);
          if (p.visible && p.sx > -40 && p.sx < w + 40 && p.sy > -40 && p.sy < h + 40) {
            const u2 = u + 0.04;
            const pNext = projectToScreen(jf.x + jf.dx * u2, 4.0 * u2 * (1.0 - u2) * 0.075, jf.y + jf.dy * u2, basis, w, h);
            const ang = Math.atan2(pNext.sy - p.sy, pNext.sx - p.sx);
            const len = Math.max(4.8, Math.min(11.0, 6.2 * p.scale * 0.72));

            // 1. Vòng sóng & giọt nước bắn lúc cá phóng lên khỏi mặt sông
            if (u < 0.72) {
              const sp = projectToScreen(jf.x, 0.0, jf.y, basis, w, h);
              if (sp.visible) {
                const ru = u / 0.72;
                const rr = (3.5 + ru * 18) * Math.min(1.5, sp.scale);
                ctx.strokeStyle = `rgba(255, 252, 245, ${(0.52 * (1 - ru)).toFixed(2)})`;
                ctx.lineWidth = 1.05;
                ctx.beginPath();
                ctx.ellipse(sp.sx, sp.sy, rr, rr * 0.44, 0, 0, Math.PI * 2);
                ctx.stroke();

                if (u < 0.36) {
                  const du = u / 0.36;
                  ctx.fillStyle = `rgba(248, 252, 252, ${(0.82 * (1 - du)).toFixed(2)})`;
                  for (let d = 0; d < 5; d++) {
                    const da = -Math.PI * 0.85 + (d / 4) * Math.PI * 0.70;
                    const dist = (4 + du * 14) * Math.min(1.4, sp.scale);
                    const dropX = sp.sx + Math.cos(da) * dist;
                    const dropY = sp.sy + Math.sin(da) * dist * 0.75 - Math.sin(du * Math.PI) * 5;
                    ctx.beginPath();
                    ctx.arc(dropX, dropY, Math.max(0.8, (1.5 - du * 0.8) * Math.min(1.3, sp.scale)), 0, Math.PI * 2);
                    ctx.fill();
                  }
                }
              }
            }

            // 2. Bóng cá trên mặt nước ngay dưới cung nhảy (tạo cảm giác bay cao thật)
            if (pGround.visible) {
              const heightFactor = 1.0 - 4.0 * u * (1.0 - u) * 0.45;
              ctx.fillStyle = `rgba(26, 56, 70, ${(0.24 * heightFactor).toFixed(3)})`;
              ctx.beginPath();
              ctx.ellipse(pGround.sx, pGround.sy, len * 0.48 * heightFactor, len * 0.16 * heightFactor, ang * 0.25, 0, Math.PI * 2);
              ctx.fill();
            }

            // 3. Thân cá phóng vọt ánh bạc uốn cong theo cung nhảy
            ctx.save();
            ctx.translate(p.sx, p.sy);
            ctx.rotate(ang);
            const archBend = Math.sin(u * Math.PI) * len * 0.14;
            const gJump = ctx.createLinearGradient(0, -len * 0.28, 0, len * 0.28);
            gJump.addColorStop(0, '#2e5868');
            gJump.addColorStop(0.55, '#8db9c4');
            gJump.addColorStop(1, '#f4f7f5');

            ctx.fillStyle = gJump;
            ctx.strokeStyle = 'rgba(34, 54, 62, 0.88)';
            ctx.lineWidth = 0.85;
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(len * 0.62, archBend * 0.4);
            ctx.quadraticCurveTo(len * 0.14, -len * 0.28 - archBend * 0.35, -len * 0.40, archBend * 0.5);
            ctx.lineTo(-len * 0.90, archBend + len * 0.30);
            ctx.quadraticCurveTo(-len * 0.64, archBend + 0.2, -len * 0.90, archBend - len * 0.26);
            ctx.lineTo(-len * 0.40, archBend * 0.5);
            ctx.quadraticCurveTo(len * 0.14, len * 0.24 - archBend * 0.2, len * 0.62, archBend * 0.4);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Tia lóe ánh bạc trên thân cá ở đỉnh vòng cung
            if (u > 0.25 && u < 0.75) {
              const gleam = Math.sin(((u - 0.25) / 0.5) * Math.PI);
              ctx.strokeStyle = `rgba(255, 253, 244, ${(0.88 * gleam).toFixed(2)})`;
              ctx.lineWidth = Math.max(0.9, len * 0.10);
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(len * 0.30, -len * 0.04);
              ctx.lineTo(-len * 0.14, 0.02);
              ctx.stroke();
            }
            ctx.restore();
          }
        } else if (cycle < jumpDur + 1.25) {
          // 4. Vòng sóng đồng tâm 2 lớp + tia nước bắn lúc cá rơi tõm xuống sông
          const ru = (cycle - jumpDur) / 1.25;
          const lp = projectToScreen(jf.x + jf.dx, 0.0, jf.y + jf.dy, basis, w, h);
          if (lp.visible && lp.sx > -40 && lp.sx < w + 40) {
            const sc = Math.min(1.5, lp.scale);
            const rOuter = (4 + ru * 22) * sc;
            const rInner = (2 + ru * 13) * sc;
            ctx.strokeStyle = `rgba(62, 110, 126, ${(0.44 * (1 - ru)).toFixed(2)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.ellipse(lp.sx, lp.sy, rOuter, rOuter * 0.44, 0, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = `rgba(255, 252, 244, ${(0.62 * (1 - ru)).toFixed(2)})`;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.ellipse(lp.sx, lp.sy, rInner, rInner * 0.44, 0, 0, Math.PI * 2);
            ctx.stroke();

            if (ru < 0.38) {
              const du = ru / 0.38;
              ctx.fillStyle = `rgba(250, 253, 252, ${(0.86 * (1 - du)).toFixed(2)})`;
              for (let d = 0; d < 6; d++) {
                const da = -Math.PI * 0.92 + (d / 5) * Math.PI * 0.84;
                const dist = (3 + du * 16) * sc;
                const dropX = lp.sx + Math.cos(da) * dist;
                const dropY = lp.sy + Math.sin(da) * dist * 0.72 - Math.sin(du * Math.PI) * 6;
                ctx.beginPath();
                ctx.arc(dropX, dropY, Math.max(0.8, (1.6 - du * 0.9) * sc), 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }
      });
      ctx.globalAlpha = 1;
    }

    // Ghe thuyền trên sông đã chuyển sang lớp 3D WebGL đồng bộ ánh sáng & chiều sâu (riverBoats.js)

    // Làn khói nhang mảnh từ mái Nhà Lớn Long Sơn (chỉ hiện khi phóng to đủ gần Nhà Lớn)
    if (cam.zoom > 1.8 && cam.tilt > 28 && Math.hypot(cam.x - 1182, cam.y - 657) < 480) {
      const nlZoomA = Math.min(1, (cam.zoom - 1.8) / 1.4);
      const nlTiltA = Math.min(1, (cam.tilt - 28) / 16);
      const nlAlpha = nlZoomA * nlTiltA * (0.48 + night * 0.14);
      const wispCount = 7;
      for (let i = 0; i < wispCount; i++) {
        const u = ((tSwim * 0.22 + i / wispCount) % 1);
        const driftX = 1181.5 + Math.sin(u * 4.2 + tSwim * 0.9 + i) * (1.2 + u * 3.8) + u * 4.5;
        const driftZ = 656.5 + Math.cos(u * 3.1 + tSwim * 0.7) * (0.8 + u * 1.8) - u * 1.6;
        const riseY = 9.5 + u * 16.5;
        const ps = projectToScreen(driftX, 0.0, driftZ, basis, w, h, riseY);
        if (!ps.visible || ps.sx < -40 || ps.sx > w + 40 || ps.sy < -40 || ps.sy > h + 40) continue;
        const fade = Math.sin(u * Math.PI) * (1 - u * 0.35);
        const sz = (7.5 + u * 19.0) * Math.min(1.5, Math.max(0.55, ps.scale * 0.72));
        ctx.globalAlpha = nlAlpha * fade;
        ctx.drawImage(MIST_PUFF_SPRITE, ps.sx - sz * 0.5, ps.sy - sz * 0.5, sz, sz);
      }
      ctx.globalAlpha = 1;
    }

    if (cam.zoom > 2.4 || (cam.tilt > 30 && cam.zoom > 1.5)) {
      const zAlpha = Math.max((cam.zoom - 2.4) / 1.6, (cam.tilt - 30) / 16);
      const moteAlpha = Math.min(1.0, zAlpha) * 0.52;
      const halfSpanX = 240, halfSpanY = 180;
      sunMotes.forEach((m, mi) => {
        m.x += (m.vx + 4.5) * dt;
        m.y += m.vy * dt;
        const rx = (((m.x - cam.x + halfSpanX) % (halfSpanX * 2)) + halfSpanX * 2) % (halfSpanX * 2) - halfSpanX;
        const ry = (((m.y - cam.y + halfSpanY) % (halfSpanY * 2)) + halfSpanY * 2) % (halfSpanY * 2) - halfSpanY;
        const pm = projectToScreen(cam.x + rx, m.z, cam.y + ry, basis, w, h);
        if (!pm.visible || pm.sx < -10 || pm.sx > w + 10 || pm.sy < -10 || pm.sy > h + 10) return;
        const pulse = 0.5 + 0.5 * Math.sin(tSwim * 2.2 + m.phase);
        const isLeaf = mi % 5 < 2;
        const colRgb = isLeaf ? '144, 184, 96' : '218, 198, 138';
        ctx.fillStyle = `rgba(${colRgb}, ${(moteAlpha * (0.45 + 0.55 * pulse)).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(pm.sx, pm.sy, m.r * (isLeaf ? 1.8 : 1.4), m.r * 0.8, tSwim + m.phase, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    if (state.flightTrail) {
      const elapsed = now - state.flightTrail.t0;
      const dur = Math.max(1, state.flightTrail.duration);
      const totalLife = dur + 1050;
      if (elapsed > totalLife) {
        state.flightTrail = null;
      } else {
        const flyP = Math.min(1.25, elapsed / dur);
        const endFade = elapsed > dur ? Math.max(0, 1 - (elapsed - dur) / 1050) : 1;
        const dx = state.flightTrail.ex - state.flightTrail.sx;
        const dy = state.flightTrail.ey - state.flightTrail.sy;
        const dist = Math.hypot(dx, dy);
        if (dist > 45 && endFade > 0.02) {
          const nx = -dy / dist;
          const ny = dx / dist;
          const bow = Math.min(110, dist * 0.16);
          const steps = Math.max(8, Math.min(34, Math.round(dist / 24)));

          for (let s = 1; s < steps; s++) {
            const u = s / steps;
            const appearP = u * 0.88;
            if (flyP < appearP) break;

            const age = flyP - appearP;
            const popIn = Math.min(1, age / 0.06);
            const behindFade = Math.max(0, 1 - Math.max(0, age - 0.14) / 0.56);
            const alpha = popIn * behindFade * endFade * 0.72;
            if (alpha <= 0.02) continue;

            const sinU = Math.sin(u * Math.PI);
            const cosU = Math.cos(u * Math.PI);
            const cx = state.flightTrail.sx + dx * u + nx * sinU * bow;
            const cy = state.flightTrail.sy + dy * u + ny * sinU * bow;

            const txRaw = dx + nx * cosU * Math.PI * bow;
            const tyRaw = dy + ny * cosU * Math.PI * bow;
            const tLen = Math.hypot(txRaw, tyRaw) || 1;
            const tx = txRaw / tLen;
            const ty = tyRaw / tLen;
            const pxNorm = -ty;
            const pyNorm = tx;

            const side = (s % 2 === 0) ? 1 : -1;
            const footWorldX = cx + pxNorm * side * 5.4;
            const footWorldY = cy + pyNorm * side * 5.4;

            const pFoot = projectToScreen(footWorldX, 0.01, footWorldY, basis, w, h);
            if (!pFoot.visible || pFoot.sx < -40 || pFoot.sx > w + 40 || pFoot.sy < -40 || pFoot.sy > h + 40) continue;

            const pAhead = projectToScreen(footWorldX + tx * 8, 0.01, footWorldY + ty * 8, basis, w, h);
            if (!pAhead.visible) continue;

            const angle = Math.atan2(pAhead.sy - pFoot.sy, pAhead.sx - pFoot.sx);
            const sc = Math.max(0.58, Math.min(1.55, pFoot.scale * 0.78));

            ctx.save();
            ctx.translate(pFoot.sx, pFoot.sy);
            ctx.rotate(angle);
            ctx.scale(sc, sc * 0.78); // foreshortened ground projection

            if (isWater(cx, cy)) {
              ctx.strokeStyle = `rgba(68, 98, 108, ${(alpha * 0.85).toFixed(3)})`;
              ctx.lineWidth = 1.15;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(-4.5, -2.8);
              ctx.lineTo(1.5, 0);
              ctx.lineTo(-4.5, 2.8);
              ctx.stroke();
            } else {
              drawBarefootOnCanvas(ctx, { alpha, side, scale: 0.44 });
            }
            ctx.restore();
          }
        }
      }
    }

    if (state.activeRipple) {
      const ru = (now - state.activeRipple.t0) / 1050;
      if (ru >= 1) {
        state.activeRipple = null;
      } else {
        const rp = projectToScreen(state.activeRipple.x, 0.0, state.activeRipple.y, basis, w, h);
        if (rp.visible) {
          const baseR = (10 + ru * 34) * Math.min(1.6, Math.max(0.7, rp.scale * 0.8));
          ctx.strokeStyle = `rgba(92, 68, 48, ${(0.36 * (1 - ru)).toFixed(3)})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.ellipse(rp.sx, rp.sy, baseR, baseR * 0.58, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    if (state.introParting) {
      const elapsed = now - state.introParting.t0;
      if (elapsed >= state.introParting.duration) {
        state.introParting = null;
        screenMarkers.style.opacity = '';
      } else {
        const ip = Math.max(0, elapsed / state.introParting.duration);
        const moveP = Math.max(0, (ip - 0.08) / 0.92);
        const ease = 0.5 - 0.5 * Math.cos(moveP * Math.PI);
        const fade = Math.max(0, 1 - Math.pow(moveP, 1.45));
        screenMarkers.style.opacity = Math.max(0, Math.min(1, (ip - 0.22) / 0.42)).toFixed(3);
        for (let i = 0; i < INTRO_CLOUD_PART.length; i++) {
          const c = INTRO_CLOUD_PART[i];
          const cx = (c.x0 + c.side * 0.56 * ease * c.mul) * w;
          const cy = (c.y0 - 0.03 * ease) * h;
          const cw = c.w * w;
          const ch = c.h * h;
          ctx.globalAlpha = fade * 0.96;
          ctx.drawImage(INTRO_MIST_SPRITE, cx - cw * 0.5, cy - ch * 0.5, cw, ch);
        }
        ctx.globalAlpha = 1;
      }
    }

    } finally {
      ctx.restore();
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    wmImg.onload = null;
    wmImg.onerror = null;
    wmImg.src = '';
    CLOUD_SPRITES.forEach((im) => {
      im.onload = null;
      im.onerror = null;
      im.src = '';
    });
    CLOUD_SHADOW_SPRITE.width = 0;
    CLOUD_SHADOW_SPRITE.height = 0;
    MIST_PUFF_SPRITE.width = 0;
    MIST_PUFF_SPRITE.height = 0;
    INTRO_MIST_SPRITE.width = 0;
    INTRO_MIST_SPRITE.height = 0;
    if (atmoCanvas) {
      atmoCanvas.width = 0;
      atmoCanvas.height = 0;
    }
    waterMaskData = null;
    waterWakes.length = 0;
    state.flightTrail = null;
    state.activeRipple = null;
    state.introParting = null;
  }

  return { state, draw, resetClock, hasTransientEffects, isWater, setPointerScreen, addWaterWake, dispose };
}
