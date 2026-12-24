// Điều khiển tranh "Long Sơn lúc này": tô màu theo giờ, đặt mặt trời và trăng, chạy con tàu, cho chữ
// nổi chìm, dịch khung nhìn. Mọi thứ ghi thẳng vào DOM, không qua React.
// Tàu và khung nhìn là animation do GPU chạy (Element.animate), nên trang có bận thì chúng vẫn mượt. Ở
// đây chỉ có một nhịp 10 lần mỗi giây để bật tắt chữ và vệt sóng theo tàu; vòng lặp từng khung hình chỉ
// chạy lúc người xem kéo tranh hoặc rê chuột. Chuyển động lặp đều nằm trong nowMotion.js.
import { moonPhase, moonPosition, sunPosition, vnParts } from '../../shared/skyClock.js';
import { createLoops } from './nowMotion.js';
import {
  DEPTH,
  MOON_R,
  VIEW,
  homeLightAt,
  mixRgb,
  moonLitPath,
  paletteAt,
  rgbCss,
  riseLineAt,
  smoothstep,
} from './nowScene.js';
import { SHIP_BOX } from './nowShip.js';
import {
  CAMERA_EASE,
  HOME,
  LOOP,
  PORT_L,
  PORT_R,
  SHIP_Y,
  WAKE,
  cameraAt,
  cameraLeg,
  cameraStops,
  letterShown,
  shipAt,
  timeAt,
  wakeShown,
} from './nowVoyage.js';

const CENTER = VIEW.w / 2;
const SHEETS = [
  ['distant', DEPTH.distant],
  ['nuiNua', DEPTH.nuiNua],
  ['hill', DEPTH.hill],
  ['ground', DEPTH.land],
  ['fore', DEPTH.fore],
];
const BEAT = 100; // ms giữa hai lần xem tàu đang ở đâu để bật tắt chữ
const LOOK = 26; // desktop: tranh nghiêng theo chuột tối đa bấy nhiêu đơn vị
const REST = 5; // người xem thả tay bấy nhiêu giây thì khung nhìn lại tự lia theo tàu
const STILL_SHIP = { x: 985, dir: 1 }; // giảm chuyển động: tàu neo ở đây

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const clamp01 = (v) => clamp(v, 0, 1);

// letters: các nhóm chữ [{ el, line, at }] theo thứ tự đọc; lines: chữ của từng dòng.
export function createStage({ root, win, refs, letters, lines, reduced }) {
  const still = reduced || !win.animate; // giảm chuyển động (hoặc trình duyệt quá cũ): tranh đứng yên
  const loops = still ? null : createLoops(win);

  // Phần tranh đang hiện, tính theo đơn vị viewBox (preserveAspectRatio slice cắt hai bên hoặc phía trên).
  // scale: 1 đơn vị là mấy px; left, top: gốc toạ độ của tranh nằm ở đâu trong khung, tính bằng px.
  const box = { x0: 0, w: VIEW.w, yTop: 0, h: VIEW.h, scale: 1, left: 0, top: 0 };
  // Tâm khung nhìn. pan: tranh rộng hơn khung nhiều (màn hẹp) nên cần lia; lo, hi: giới hạn của tâm;
  // home: chỗ đứng ngắm Nhà Lớn; stops: đường lia trong một vòng tàu chạy.
  const cam = { c: CENTER, lo: CENTER, hi: CENTER, home: CENTER, pan: false, stops: null };

  let sailing = false; // ô tranh đang trong màn hình
  let lit = { stars: false, lamps: false, birds: false };

  const written = {};
  const setVar = (name, value) => {
    if (written[name] === value) return;
    written[name] = value;
    root.style.setProperty(name, value);
  };
  const setMove = (el, value) => {
    if (el.getAttribute('transform') !== value) el.setAttribute('transform', value);
  };

  // ---------- trời ----------

  let sky = null;

  // Thiên thể lên tranh: góc giờ → chiều ngang (mọc bên trái, lặn bên phải), độ cao → chiều dọc,
  // tính từ sống núi ở chỗ đó (riseLineAt) lên tới gần mép trên vùng đang hiện.
  const project = (ha, alt) => {
    const x = box.x0 + box.w * (0.5 + 0.4 * (ha / 100));
    const base = riseLineAt(x, CENTER - cam.c) + 4;
    // Màn rất rộng chỉ còn một dải trời hẹp: vẫn phải nằm trọn dưới mép giấy xé (28px, cộng 20 đơn vị
    // cho nửa trên của mặt trời, mặt trăng).
    const ceiling = box.yTop + 28 / box.scale + 20;
    const top = Math.max(ceiling, Math.min(base - 40, box.yTop + box.h * 0.17));
    const y = base - (base - top) * clamp(alt / 72, -0.4, 1.05);
    return [x, y];
  };

  const placeSky = () => {
    if (!sky) return;
    const { sun, moon, phase, sunVis, moonVis, dark } = sky;
    const [sx, sy] = project(sun.ha, sun.alt);
    setMove(refs.sun, `translate(${sx.toFixed(1)} ${sy.toFixed(1)})`);
    setMove(refs.hglow, `translate(${clamp(sx, box.x0, box.x0 + box.w).toFixed(1)} 0)`);

    // Trăng: phía sáng quay về phía mặt trời (kể cả khi mặt trời đã lặn).
    const [mx, my] = project(moon.ha, moon.alt);
    const angle = (Math.atan2(sy - my, sx - mx) * 180) / Math.PI;
    setMove(refs.moon, `translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${angle.toFixed(1)})`);

    // Vệt sáng trên mặt nước: dưới mặt trời khi còn ngày, dưới trăng khi tối.
    let glitterX = sx;
    let glitter = 0;
    if (sun.alt > -1) {
      glitter = sunVis * clamp01(1 - sun.alt / 45) * 0.9;
    } else if (moon.alt > 0) {
      glitterX = mx;
      glitter = moonVis * phase.illum * dark * 0.85;
    }
    setMove(refs.glitter, `translate(${glitterX.toFixed(1)} 0)`);
    refs.glitter.style.opacity = glitter.toFixed(3);
  };

  const paint = (ms) => {
    const sun = sunPosition(ms);
    const moon = moonPosition(ms);
    const phase = moonPhase(ms);
    // Trăng càng tròn, càng cao, trời càng tối thì cảnh càng ngả bạc.
    const moonlight = clamp01((-sun.alt - 6) / 8) * clamp01(moon.alt / 24) * phase.illum;
    const pal = paletteAt(sun.alt, sun.ha < 0, moonlight);
    for (const name of Object.keys(pal.colors)) setVar(`--now-${name}`, rgbCss(pal.colors[name]));
    setVar('--now-glow', pal.glow.toFixed(3));
    setVar('--now-lit', clamp01((pal.glow - 0.3) / 0.35).toFixed(3));
    setVar('--now-home', homeLightAt(vnParts(ms).minute).toFixed(3));
    setVar('--now-birds', pal.birds.toFixed(3));
    setVar('--now-hglow', pal.hglow.toFixed(3));

    // những thứ đang tắt hẳn thì cất đi, khỏi chạy animation không ai thấy
    lit = { stars: pal.stars > 0.01, lamps: pal.glow > 0.01, birds: pal.birds > 0.01 };
    for (const name of Object.keys(lit)) root.classList.toggle(`has-${name}`, lit[name]);
    loops?.sync(sailing, lit);

    const dark = clamp01((6 - sun.alt) / 14);
    const sunVis = clamp01((sun.alt + 2) / 3);
    const moonVis = clamp01((moon.alt + 1.5) / 3) * (0.55 + 0.45 * dark);
    refs.sun.style.opacity = sunVis.toFixed(3);
    refs.moon.style.opacity = moonVis.toFixed(3);
    refs.moonLit.setAttribute('d', moonLitPath(MOON_R, phase.elong));
    refs.moonHalo.style.opacity = (dark * phase.illum).toFixed(3);
    refs.moonDark.style.opacity = (0.2 * dark).toFixed(3);
    setVar('--now-moon', rgbCss(mixRgb([245, 238, 219], pal.colors.sky1, 0.45 * (1 - dark))));
    setVar('--now-stars', (pal.stars * (1 - 0.35 * phase.illum * clamp01(moon.alt / 20))).toFixed(3));

    sky = { sun, moon, phase, sunVis, moonVis, dark };
    placeSky();
  };

  // ---------- lời hẹn trên mặt nước ----------

  const layoutMessage = () => {
    if (!lines.length) return;
    const probe = refs.probe;
    // Màn hẹp xếp hai dòng, màn rộng nối thành một dòng.
    const rows = cam.pan ? lines : [lines.join(' ')];
    const measureRow = (text, size) => {
      probe.style.fontSize = `${size}px`;
      probe.textContent = text;
      return probe.getComputedTextLength();
    };
    const base = cam.pan ? 30 : 33;
    const widest = Math.max(...rows.map((text) => measureRow(text, base)));
    const size = Math.min(base, (base * (box.w - (cam.pan ? 44 : 260))) / widest);
    refs.message.style.fontSize = `${size.toFixed(2)}px`;

    const offsets = [];
    let sum = 0;
    for (const text of lines) {
      offsets.push(cam.pan ? 0 : sum);
      sum += text.length + 1;
    }
    const baselines = cam.pan ? [388, 388 + size * 1.17] : [407];
    let row = -1;
    let left = 0;
    for (const letter of letters) {
      const r = cam.pan ? letter.line : 0;
      if (r !== row) {
        row = r;
        left = (cam.pan ? cam.home : HOME) - measureRow(rows[r], size) / 2;
      }
      letter.x = left + probe.getStartPositionOfChar(offsets[letter.line] + letter.at).x;
      letter.el.firstChild.setAttribute('x', letter.x.toFixed(1));
      letter.el.firstChild.setAttribute('y', baselines[r].toFixed(1));
    }
    probe.textContent = '';
  };

  const drawMessage = (at) => {
    for (const letter of letters) {
      const on = still || letterShown(at, letter.x);
      if (on === letter.on) continue;
      letter.on = on;
      letter.el.classList.toggle('is-on', on);
    }
  };

  const wakes = WAKE.map((w, i) => ({ x: w.x, el: refs[`wake${i}`], on: false }));
  const drawWake = (at, reach) => {
    for (const w of wakes) {
      const on = wakeShown(at, w.x, reach);
      if (on === w.on) continue;
      w.on = on;
      w.el.classList.toggle('is-on', on);
    }
  };

  // ---------- lịch trình: con tàu và khung nhìn chạy cùng một vòng ----------

  let ship = null; // animation của con tàu, currentTime của nó là đồng hồ của cả lịch trình
  let follow = false; // khung nhìn đang tự đi theo tàu; false: do cam.c quyết định
  let leg = 0; // chặng khung nhìn đang đi, xem cameraLeg
  let pans = []; // animation của các lớp cảnh trong chặng đó

  const clock = () => (ship ? Number(ship.currentTime) / 1000 : 0);
  const viewCenter = () => (follow ? cameraAt(clock(), cam.stops) : cam.c);

  const shipPose = ({ x, dir }) => {
    const px = box.left + (x + SHIP_BOX.x) * box.scale;
    const py = box.top + (SHIP_Y + SHIP_BOX.y) * box.scale;
    return `translate(${px.toFixed(2)}px, ${py.toFixed(2)}px) scaleX(${dir})`;
  };
  const launch = () => {
    // Lần đầu: tàu vừa vào khung, người xem không phải chờ.
    const at = ship ? clock() : timeAt(cam.pan ? cam.home - 270 : 130);
    ship?.cancel();
    const pose = (offset, x, dir) => ({ offset, transform: shipPose({ x, dir }) });
    ship = refs.ship.animate(
      [pose(0, PORT_L, 1), pose(0.5, PORT_R, 1), pose(0.5, PORT_R, -1), pose(1, PORT_L, -1)],
      { duration: LOOP * 1000, iterations: Infinity }
    );
    if (!sailing) ship.pause();
    ship.currentTime = at * 1000;
  };

  const sheetPose = (c, depth) => `translate(${((CENTER - c) * box.scale * depth).toFixed(2)}px, 0px)`;
  // Đặt các lớp cảnh đứng yên với tâm khung nhìn ở c.
  const placeSheets = (c) => {
    const key = `${c.toFixed(2)}/${box.scale}`;
    if (written.sheets === key) return;
    written.sheets = key;
    for (const [name, depth] of SHEETS) refs[name].style.transform = sheetPose(c, depth);
  };

  const dropPans = () => {
    pans.forEach((run) => run.cancel());
    pans = [];
  };
  // Sang chặng mới: đặt sẵn các lớp ở cuối chặng rồi cho chúng lia tới đó. Chặng đứng yên thì không có
  // animation nào, máy yếu được nghỉ (hơn nửa vòng là đứng yên).
  const followLeg = () => {
    const t = clock();
    const { i, t0, t1, c0, c1 } = cameraLeg(t, cam.stops);
    if (i === leg) return;
    leg = i;
    dropPans();
    placeSheets(c1);
    if (c0 === c1) return;
    pans = SHEETS.map(([name, depth]) => {
      const run = refs[name].animate([{ transform: sheetPose(c0, depth) }, { transform: sheetPose(c1, depth) }], {
        duration: (t1 - t0) * 1000,
        easing: CAMERA_EASE,
      });
      if (!sailing) run.pause();
      run.currentTime = ((t % LOOP) - t0) * 1000;
      return run;
    });
  };
  const startFollow = () => {
    follow = true;
    leg = 0;
    followLeg();
  };
  const stopFollow = () => {
    follow = false;
    dropPans();
  };

  // Sống núi trôi dưới mặt trời, trăng nên độ cao của chúng đổi theo, nhưng rất ít.
  let skyShift = null;
  const skyFollow = () => {
    if (skyShift !== null && Math.abs(cam.c - skyShift) < 1.5) return;
    skyShift = cam.c;
    placeSky();
  };
  const setCamera = (c) => {
    cam.c = c;
    placeSheets(c);
    skyFollow();
  };

  const beat = () => {
    const at = still ? STILL_SHIP : shipAt(clock());
    drawWake(at, still ? 330 : undefined);
    drawMessage(at);
    refs.ship.classList.toggle('is-port', at.dir < 0); // chạy sang trái: thấy mạn trái, đèn đỏ
    if (follow) {
      followLeg();
      cam.c = viewCenter();
      skyFollow();
    }
  };

  // ---------- kéo ngang (màn hẹp) và nghiêng theo chuột (màn rộng) ----------

  let drag = null;
  let manual = 0; // 1: người xem đang tự ngắm; về 0 thì khung nhìn lại lia theo tàu
  let manualC = CENTER;
  let velocity = 0;
  let idle = 0;
  let look = 0;
  let lookTo = 0;

  // Một bước của vòng khung hình; trả về true nếu còn phải chạy tiếp. dt: số giây từ khung hình trước.
  const steer = (dt) => {
    if (!cam.pan) {
      look += (lookTo - look) * (1 - Math.exp(-dt * 3.5));
      if (Math.abs(lookTo - look) < 0.002) look = lookTo;
      setCamera(CENTER + look * LOOK);
      return look !== lookTo;
    }
    if (!drag) {
      manualC = clamp(manualC + velocity * dt, cam.lo, cam.hi);
      velocity *= Math.exp(-dt * 3.6);
      idle += dt;
      if (idle > REST) manual = Math.max(0, manual - dt / 2.2);
    }
    const auto = cameraAt(clock(), cam.stops);
    setCamera(auto + (manualC - auto) * smoothstep(manual));
    if (manual > 0) return true;
    startFollow();
    return false;
  };

  let raf = 0;
  let last = 0;
  const frame = (now) => {
    const dt = last ? clamp((now - last) / 1000, 0, 0.05) : 0;
    last = now;
    raf = steer(dt) ? window.requestAnimationFrame(frame) : 0;
  };
  const wakeUp = () => {
    if (!sailing || raf) return;
    last = 0;
    raf = window.requestAnimationFrame(frame);
  };

  const onDown = (e) => {
    if (!cam.pan || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { id: e.pointerId, x: e.clientX, c: cam.c, moved: false, lastX: e.clientX, lastT: e.timeStamp };
    velocity = 0;
    // đang ngắm dở mà chạm lại: giữ tranh đứng yên ngay chỗ đó
    if (manual > 0) {
      manual = 1;
      manualC = cam.c;
    }
    win.setPointerCapture?.(e.pointerId);
    root.classList.add('is-grabbing');
  };
  const onMove = (e) => {
    if (drag && e.pointerId === drag.id) {
      if (!drag.moved) {
        if (Math.abs(e.clientX - drag.x) < 6) return;
        // Quá 6px mới tính là kéo. Lấy mốc từ đây, vì khung nhìn có thể đã tự lia trong lúc giữ tay.
        drag.moved = true;
        drag.x = e.clientX;
        drag.c = viewCenter();
        manual = 1;
        setCamera(drag.c);
        stopFollow();
        root.classList.add('has-panned');
      }
      manualC = clamp(drag.c - (e.clientX - drag.x) / box.scale, cam.lo, cam.hi);
      const dt = (e.timeStamp - drag.lastT) / 1000;
      if (dt > 0.004) {
        velocity = 0.6 * velocity + 0.4 * (-(e.clientX - drag.lastX) / box.scale / dt);
        drag.lastX = e.clientX;
        drag.lastT = e.timeStamp;
      }
      if (still) setCamera(manualC);
      else wakeUp();
    } else if (!cam.pan && !still && e.pointerType === 'mouse') {
      const r = win.getBoundingClientRect();
      lookTo = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5) * 2;
      wakeUp();
    }
  };
  const onUp = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.timeStamp - drag.lastT > 90) velocity = 0;
    drag = null;
    idle = 0;
    root.classList.remove('is-grabbing');
  };
  const onLeave = () => {
    if (!lookTo) return;
    lookTo = 0;
    wakeUp();
  };
  win.addEventListener('pointerdown', onDown);
  win.addEventListener('pointermove', onMove);
  win.addEventListener('pointerup', onUp);
  win.addEventListener('pointercancel', onUp);
  win.addEventListener('pointerleave', onLeave);

  // ---------- chạy, dừng, đo lại ----------

  let timer = 0;
  const run = (on) => {
    if (still || on === sailing) return;
    sailing = on;
    root.classList.toggle('is-sailing', on);
    loops.sync(on, lit);
    if (on) ship?.play();
    else ship?.pause();
    if (follow) startFollow(); // dựng lại chặng đang đi theo đồng hồ của tàu
    window.clearInterval(timer);
    if (on) {
      timer = window.setInterval(beat, BEAT);
      if (manual > 0 || look !== lookTo) wakeUp();
    } else if (raf) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  let size = '';
  const resize = () => {
    const r = win.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || size === `${r.width}×${r.height}`) return;
    size = `${r.width}×${r.height}`;
    box.scale = Math.max(r.width / VIEW.w, r.height / VIEW.h);
    box.w = r.width / box.scale;
    box.h = r.height / box.scale;
    box.x0 = (VIEW.w - box.w) / 2;
    box.yTop = VIEW.h - box.h;
    box.left = -box.x0 * box.scale;
    box.top = -box.yTop * box.scale;
    cam.pan = VIEW.w - box.w > 220;
    cam.lo = box.w / 2;
    cam.hi = VIEW.w - box.w / 2;
    cam.home = clamp(HOME, cam.lo, cam.hi);
    cam.stops = cameraStops(cam.lo, cam.home, cam.hi);
    manualC = clamp(manualC, cam.lo, cam.hi);
    root.classList.toggle('is-pan', cam.pan);
    refs.ship.style.width = `${(SHIP_BOX.w * box.scale).toFixed(2)}px`;
    refs.ship.style.height = `${(SHIP_BOX.h * box.scale).toFixed(2)}px`;

    if (still) refs.ship.style.transform = shipPose(STILL_SHIP);
    else launch();
    if (!cam.pan) {
      manual = 0;
      stopFollow();
      setCamera(CENTER + look * LOOK);
    } else if (still || manual > 0) {
      setCamera(manual > 0 ? manualC : cam.home);
    } else {
      startFollow();
    }
    layoutMessage();
    beat();
    placeSky();
  };

  resize();
  // Đo lại khi phông chữ viết tay tải xong: bề rộng từng chữ thay đổi.
  let alive = true;
  document.fonts?.load?.('32px Charm', lines.join('')).then(() => {
    if (!alive) return;
    layoutMessage();
    beat();
  }, () => {});

  const destroy = () => {
    alive = false;
    run(false);
    loops?.destroy();
    stopFollow();
    ship?.cancel();
    win.removeEventListener('pointerdown', onDown);
    win.removeEventListener('pointermove', onMove);
    win.removeEventListener('pointerup', onUp);
    win.removeEventListener('pointercancel', onUp);
    win.removeEventListener('pointerleave', onLeave);
  };

  return { paint, resize, run, destroy };
}
