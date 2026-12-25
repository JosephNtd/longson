import {
  MAP_W,
  MAP_H,
  OVERVIEW_CAM,
  REGION_LABELS,
  LIGHTING_PRESETS,
  computeLightingForHour,
  CATEGORY_ICONS,
  FOV_Y,
  BASE_DIST,
  latLngToMapXY,
  mapXYToLatLng,
  formatDMS
} from './config/mapConfig.js';
import { fetchWaypoints, createVisitedStore } from './services/waypointService.js';
import { createAmbientAudio } from './services/ambientAudio.js';
import { createWebglMap } from './engine/webglMap.js';
import { createAtmosphereEngine } from './engine/atmosphere.js';
import { createChronicleView } from './ui/chronicleView.js';
import { createMapMarkup } from './ui/mapTemplate.js';
import { esc } from './ui/escapeHtml.js';
import { createMapTranslator, ALL_CATEGORIES } from './config/mapI18n.js';
import { vnParts, fmtClock } from '../../shared/skyClock.js';

export async function mountLongSonMap(container, userConfig = {}) {
  if (!container) throw new Error('mountLongSonMap: container element is required');
  if (userConfig.signal?.aborted) return { destroy: () => {} };

  const rootEl = container;
  rootEl.classList.add('ls-map-root');
  if (userConfig.fullscreen) rootEl.classList.add('is-fullscreen');
  // Ngôn ngữ giao diện bản đồ. Đặt tên `tr` (không phải `t`) vì file này có nhiều biến cục bộ tên `t`.
  const { lang: MAP_LANG, t: tr, catLabel, regionLabel } = createMapTranslator(userConfig.lang);
  rootEl.setAttribute('lang', MAP_LANG);
  rootEl.innerHTML = createMapMarkup(tr);

  const $ = (sel) => rootEl.querySelector(sel);
  const $$ = (sel) => rootEl.querySelectorAll(sel);
  const ac = new AbortController();
  const { signal } = ac;
  const externalSignal = userConfig.signal || null;
  let isDestroyed = Boolean(externalSignal?.aborted);
  const cleanupTimers = new Set();

  function scheduleCleanupTimer(fn, ms) {
    const id = setTimeout(() => {
      cleanupTimers.delete(id);
      if (!isDestroyed) fn();
    }, ms);
    cleanupTimers.add(id);
    return id;
  }

  function clearCleanupTimer(id) {
    if (!id) return;
    clearTimeout(id);
    cleanupTimers.delete(id);
  }

  function abortableSleep(ms) {
    if (isDestroyed || signal.aborted) return Promise.resolve(false);
    return new Promise((resolve) => {
      const onAbort = () => {
        clearTimeout(id);
        cleanupTimers.delete(id);
        resolve(false);
      };
      const id = setTimeout(() => {
        cleanupTimers.delete(id);
        signal.removeEventListener('abort', onAbort);
        resolve(!isDestroyed && !signal.aborted);
      }, ms);
      cleanupTimers.add(id);
      signal.addEventListener('abort', onAbort, { once: true });
    });
  }

  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IS_MOBILE = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth < 768;
  const IS_LOW_END_DEVICE = IS_MOBILE && (
    (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4) ||
    (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4)
  );
  let quadsRequested = false;
  const URL_PARAMS = new URLSearchParams(location.search);

  const HOST_CFG = Object.assign({
    waypointsUrl: '../be/data/waypoints.json',
    tilesBase: './tiles',
    assetsBase: '',
    syncHash: false,
    showIntro: true,
    alwaysShowIntro: false,
    devMode: URL_PARAMS.get('dev') === '1',
    title: null,
    kickerPrefix: tr('floatingKicker')
  }, userConfig, { lang: MAP_LANG });

  const mapFrame = $('#mapFrame');
  const glCanvas = $('#glCanvas');
  const atmoCanvas = $('#atmoCanvas');
  const bootCurtain = $('#bootCurtain');
  const onboardingHint = $('#onboardingHint');
  const floatingHeader = $('#floatingHeader');
  const floatingKicker = $('#floatingKicker');
  const floatingTitle = $('.floating-title');
  const categoryBar = $('#categoryBar');
  const mobileCategoryBar = $('#mobileCategoryBar');
  const mapControls = $('#mapControls');
  const btnMapMenu = $('#btnMapMenu');
  const btnTouchOrbit = $('#btnTouchOrbit');
  const screenMarkers = $('#screenMarkers');
  const compassDial = $('#compassDial');
  const btnExplorer = $('#btnExplorer');
  const btnTour = $('#btnTour');
  const btnAudio = $('#btnAudio');
  const skyTimeControl = $('#skyTimeControl');
  const btnSkyTime = $('#btnSkyTime');
  const skyTimeDrawer = $('#skyTimeDrawer');
  const skyTimeClock = $('#skyTimeClock');
  const skyTimePeriod = $('#skyTimePeriod');
  const btnSkyTimeAuto = $('#btnSkyTimeAuto');
  const skyTimeSlider = $('#skyTimeSlider');
  const tourBtnLabel = $('#tourBtnLabel');
  const mapStoryCard = $('#mapStoryCard');
  const storyMeta = $('#storyMeta');
  const storyTourTag = $('#storyTourTag');
  const storyTitle = $('#storyTitle');
  const storyDesc = $('#storyDesc');
  const storyTip = $('#storyTip');
  const btnStoryRead = $('#btnStoryRead');
  const btnStoryClose = $('#btnStoryClose');
  const btnStoryNext = $('#btnStoryNext');
  const btnStoryStop = $('#btnStoryStop');
  const storyTourFill = $('#storyTourFill');
  const tourOutroBanner = $('#tourOutroBanner');
  const zoomBadge = $('#zoomBadge');
  const timelineDock = $('#timelineDock');
  const dockToggle = $('#dockToggle');
  const dockToggleLabel = $('#dockToggleLabel');
  const waypointBar = $('#waypointBar');
  let zoomBadgeTimer = null;
  let tourTimer = null;
  let tourOutroTimer = null;
  let tourActive = false;
  let storyShownId = null;
  let storyDismissedId = null;
  let storySwapTimer = null;
  let resizeObserver = null;
  let intersectionObserver = null;

  const visitedStore = createVisitedStore('ls_visited');
  const cam = { ...OVERVIEW_CAM };
  const targetCam = { ...OVERVIEW_CAM };
  const currentLight = {
    sky: [...LIGHTING_PRESETS.noon.sky],
    sun: [...LIGHTING_PRESETS.noon.sun],
    dir: [...LIGHTING_PRESETS.noon.dir],
    night: LIGHTING_PRESETS.noon.night ?? 0
  };
  let targetLight = LIGHTING_PRESETS.noon;
  let manualSkyMinute = null; // null = tự động theo điểm dừng; 0..1435 = giờ người dùng gạt

  function periodLabelForMinute(min) {
    const h = min / 60;
    const periods = tr('timePeriods');
    if (h < 5.0 || h >= 19.2) return periods.night;
    if (h < 7.2) return periods.dawn;
    if (h < 11.2) return periods.morning;
    if (h < 16.3) return periods.noon;
    return periods.sunset;
  }

  function applyManualSkyMinute(min) {
    const clamped = Math.max(0, Math.min(1435, Math.round(min / 5) * 5));
    manualSkyMinute = clamped;
    targetLight = computeLightingForHour(clamped / 60);
    if (skyTimeSlider) skyTimeSlider.value = String(clamped);
    if (skyTimeClock) skyTimeClock.textContent = fmtClock(clamped);
    if (skyTimePeriod) skyTimePeriod.textContent = periodLabelForMinute(clamped);
    skyTimeControl?.classList.add('is-manual');
    wakeRender();
  }

  function setAutoSkyLighting(presetKey = null) {
    manualSkyMinute = null;
    skyTimeControl?.classList.remove('is-manual');
    const wp = activeId ? WAYPOINTS.find((w) => w.id === activeId) : null;
    const key = presetKey || wp?.lighting || 'noon';
    targetLight = LIGHTING_PRESETS[key] || LIGHTING_PRESETS.noon;
    const nowMin = vnParts(Date.now()).minute;
    if (skyTimeClock) skyTimeClock.textContent = fmtClock(nowMin);
    if (skyTimePeriod) skyTimePeriod.textContent = tr('timeAuto');
    if (skyTimeSlider) skyTimeSlider.value = String(Math.min(1435, Math.round(nowMin / 5) * 5));
    wakeRender();
  }

  let WAYPOINTS = [];
  let flightAnim = null;
  let pendingArrivalTimer = null;
  let activeId = null;
  let activeCategory = ALL_CATEGORIES;
  let forceDomUpdate = true;

  const markers = new Map();
  const regionEls = [];

  const webgl = createWebglMap(glCanvas, IS_MOBILE, HOST_CFG.tilesBase);
  const IS_SW_RENDERER = webgl.isSoftwareRenderer;
  const IDLE_FRAME_MS = (IS_LOW_END_DEVICE || IS_SW_RENDERER) ? 50 : 32;
  if (IS_SW_RENDERER) rootEl.classList.add('is-low-perf');
  if (HOST_CFG.devMode) rootEl.classList.add('is-dev-mode');
  const atmo = createAtmosphereEngine(atmoCanvas, screenMarkers, webgl.projectToScreen, REDUCED_MOTION, HOST_CFG.tilesBase);
  const ambientAudio = createAmbientAudio();

  let viewW = mapFrame.clientWidth || window.innerWidth;
  let viewH = mapFrame.clientHeight || window.innerHeight;
  let atmoDpr = IS_SW_RENDERER ? 0.85 : (IS_MOBILE ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.25));

  function resizeGl() {
    if (isDestroyed) return;
    viewW = mapFrame.clientWidth || window.innerWidth;
    viewH = mapFrame.clientHeight || window.innerHeight;
    const maxGlDpr = IS_SW_RENDERER ? 1 : (IS_MOBILE ? 1.5 : 2);
    const dpr = Math.min(window.devicePixelRatio || 1, maxGlDpr);
    atmoDpr = IS_SW_RENDERER ? 0.85 : (IS_MOBILE ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.25));

    const w = Math.round(viewW * dpr);
    const h = Math.round(viewH * dpr);
    if (glCanvas.width !== w || glCanvas.height !== h) {
      glCanvas.width = w;
      glCanvas.height = h;
      webgl.gl.viewport(0, 0, w, h);
    }
    const aw = Math.round(viewW * atmoDpr);
    const ah = Math.round(viewH * atmoDpr);
    if (atmoCanvas.width !== aw || atmoCanvas.height !== ah) {
      atmoCanvas.width = aw;
      atmoCanvas.height = ah;
    }
    forceDomUpdate = true;
  }

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => { resizeGl(); wakeRender(); });
    resizeObserver.observe(mapFrame);
  } else {
    window.addEventListener('resize', () => { resizeGl(); wakeRender(); }, { signal });
  }
  resizeGl();

  function shortestAngleDelta(fromDeg, toDeg) {
    return ((toDeg - fromDeg + 540) % 360) - 180;
  }

  function headingLabel(yawDeg) {
    const norm = ((yawDeg % 360) + 360) % 360;
    const dirs = tr('dirs');
    return dirs[Math.round(norm / 45) % 8];
  }

  function computeAutoTilt(z) {
    const t = Math.max(0, Math.min(1, (z - 1.35) / 3.2));
    return 12 + t * t * (3 - 2 * t) * 56;
  }

  const MIN_ZOOM = 0.88;
  const LANDING_ZOOM_MIN = 6.8;
  const LANDING_TILT_MIN = 67;

  function clampTarget() {
    targetCam.zoom = Math.max(MIN_ZOOM, Math.min(9.0, targetCam.zoom));
    const panFreedom = Math.max(0, Math.min(1, (targetCam.zoom - MIN_ZOOM) / 0.9));
    const minX = MAP_W * (0.44 - panFreedom * 0.365);
    const maxX = MAP_W * (0.56 + panFreedom * 0.375);
    const minY = MAP_H * (0.45 - panFreedom * 0.36);
    const maxY = MAP_H * (0.55 + panFreedom * 0.37);
    targetCam.x = Math.max(minX, Math.min(maxX, targetCam.x));
    targetCam.y = Math.max(minY, Math.min(maxY, targetCam.y));
    targetCam.tilt = Math.max(0, Math.min(72, targetCam.tilt));
  }

  function syncHash(hash) {
    if (!HOST_CFG.syncHash) return;
    if (location.hash !== hash) {
      try { history.replaceState(null, '', hash || location.pathname + location.search); } catch (_) { }
    }
  }

  function markVisited(id) {
    if (!id) return;
    visitedStore.mark(id);
    const m = markers.get(id);
    if (m) m.anchor.classList.add('is-visited');
    $$(`.waypoint-btn[data-id="${id}"]`).forEach(b => b.classList.add('is-visited'));
  }

  let rafId = null;
  let lastIdleDraw = 0;
  let lastFrameTime = performance.now();
  let isHostVisible = !document.hidden;

  function wakeRender() {
    if (!isDestroyed && !rafId && isHostVisible) {
      lastFrameTime = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (isDestroyed) return;
    isHostVisible = !document.hidden;
    if (isHostVisible) {
      lastFrameTime = performance.now();
      atmo.resetClock();
      wakeRender();
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }, { signal });

  if (typeof IntersectionObserver !== 'undefined') {
    intersectionObserver = new IntersectionObserver((entries) => {
      if (isDestroyed) return;
      const visible = entries[0]?.isIntersecting ?? true;
      isHostVisible = visible && !document.hidden;
      if (isHostVisible) {
        lastFrameTime = performance.now();
        atmo.resetClock();
        wakeRender();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }, { threshold: 0.05 });
    intersectionObserver.observe(mapFrame);
  }

  function renderFrame(now) {
    if (isDestroyed || !isHostVisible) {
      rafId = null;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    let justFinishedFlight = false;
    if (flightAnim) {
      const p = Math.min(1, (now - flightAnim.t0) / flightAnim.duration);
      const ease = 0.5 - 0.5 * Math.cos(p * Math.PI);
      const s = Math.sin(p * Math.PI);
      const arcBell = REDUCED_MOTION ? 0 : s * s;

      targetCam.x = flightAnim.sx + (flightAnim.ex - flightAnim.sx) * ease + flightAnim.sweepX * arcBell;
      targetCam.y = flightAnim.sy + (flightAnim.ey - flightAnim.sy) * ease + flightAnim.sweepY * arcBell;
      targetCam.zoom = (flightAnim.sz + (flightAnim.ez - flightAnim.sz) * ease) * (1 - arcBell * flightAnim.arcPullback);
      targetCam.tilt = Math.max(0, flightAnim.st + (flightAnim.et - flightAnim.st) * ease - arcBell * flightAnim.tiltDip);
      targetCam.yaw = flightAnim.syaw + flightAnim.dyaw * ease;

      if (p >= 1) {
        Object.assign(targetCam, {
          x: flightAnim.ex,
          y: flightAnim.ey,
          zoom: flightAnim.ez,
          tilt: flightAnim.et,
          yaw: flightAnim.syaw + flightAnim.dyaw
        });
        if (atmo.state.flightTrail) atmo.state.activeRipple = { x: flightAnim.ex, y: flightAnim.ey, t0: now };
        const cb = flightAnim.onArrival;
        flightAnim = null;
        justFinishedFlight = true;
        if (cb) {
          pendingArrivalTimer = setTimeout(() => {
            pendingArrivalTimer = null;
            cb();
          }, REDUCED_MOTION ? 0 : 220);
        }
      }
    }

    const followRate = REDUCED_MOTION ? 14.0 : 6.0;
    const k = 1 - Math.exp(-followRate * dt);
    cam.x += (targetCam.x - cam.x) * k;
    cam.y += (targetCam.y - cam.y) * k;
    cam.zoom += (targetCam.zoom - cam.zoom) * k;
    cam.tilt += (targetCam.tilt - cam.tilt) * k;
    cam.yaw += shortestAngleDelta(cam.yaw, targetCam.yaw) * k;

    for (let i = 0; i < 3; i++) {
      currentLight.sky[i] += (targetLight.sky[i] - currentLight.sky[i]) * 0.08;
      currentLight.sun[i] += (targetLight.sun[i] - currentLight.sun[i]) * 0.08;
      currentLight.dir[i] += (targetLight.dir[i] - currentLight.dir[i]) * 0.08;
    }
    const targetNight = targetLight.night ?? 0;
    currentLight.night += (targetNight - currentLight.night) * 0.08;
    rootEl.classList.toggle('is-night-sky', currentLight.night > 0.55);

    const lightSettling = Math.abs(targetNight - currentLight.night) > 0.004 ||
      Math.abs(targetLight.sky[0] - currentLight.sky[0]) > 0.004 ||
      Math.abs(targetLight.sun[0] - currentLight.sun[0]) > 0.004;

    const camMoving = flightAnim !== null || justFinishedFlight ||
      Math.abs(targetCam.x - cam.x) > 0.08 ||
      Math.abs(targetCam.y - cam.y) > 0.08 ||
      Math.abs(targetCam.zoom - cam.zoom) > 0.002 ||
      Math.abs(targetCam.tilt - cam.tilt) > 0.03 ||
      Math.abs(shortestAngleDelta(cam.yaw, targetCam.yaw)) > 0.03;

    let heroSettling = false;
    if (!forceDomUpdate && !camMoving) {
      markers.forEach((m) => {
        if (m.heroWeight !== undefined && m.heroWeight > 0.005 && m.heroWeight < 0.995) {
          heroSettling = true;
        }
      });
    }

    if (!IS_SW_RENDERER && !quadsRequested && (cam.zoom > 1.5 || targetCam.zoom > 1.5)) {
      quadsRequested = true;
      webgl.loadQuadTexturesLazy(wakeRender);
    }

    const isIdle = !forceDomUpdate && !camMoving && !heroSettling && !lightSettling && activePointers.size === 0 && !atmo.hasTransientEffects();
    if (isIdle && (now - lastIdleDraw) < IDLE_FRAME_MS) {
      const atmoActive = !REDUCED_MOTION && !chronicle.isOpen();
      rafId = atmoActive ? requestAnimationFrame(renderFrame) : null;
      return;
    }
    lastIdleDraw = now;

    const w = viewW;
    const h = viewH;
    const activeWp = WAYPOINTS.find(x => x.id === activeId) || null;
    const basis = webgl.computeCameraBasis(cam.x, cam.y, cam.zoom, cam.tilt, cam.yaw, w / h, activeWp);
    const fogTilt = Math.max(0, (cam.tilt - 10) / 50);

    webgl.drawTerrain(basis, cam, currentLight, fogTilt, now);
    ambientAudio.updateSpatial(cam);

    if (!chronicle.isOpen()) {
      atmo.draw(basis, cam, w, h, atmoDpr, now, currentLight);
    }

    if (forceDomUpdate || camMoving || heroSettling) {
      forceDomUpdate = false;
      updateScreenMarkers(basis, w, h, fogTilt);
    }

    const atmoActive = !REDUCED_MOTION && !chronicle.isOpen();
    if (atmoActive || camMoving || heroSettling || lightSettling || activePointers.size > 0) {
      rafId = requestAnimationFrame(renderFrame);
    } else {
      rafId = null;
    }
  }

  function updateScreenMarkers(basis, w, h, fogTilt) {
    compassDial.style.transform = `rotate(${(-cam.yaw).toFixed(1)}deg)`;
    floatingHeader.style.opacity = Math.max(0.86, 1 - fogTilt * 0.14).toFixed(2);

    const zoomRegionFade = 1 - Math.max(0, Math.min(1, (cam.zoom - 1.32) / 0.46));
    const regionAlpha = Math.max(0, 1 - fogTilt * 1.45) * zoomRegionFade;
    regionEls.forEach(({ cfg, el }) => {
      if (regionAlpha <= 0.02) { el.style.opacity = '0'; return; }
      const p = webgl.projectToScreen(cfg.x, 0.02, cfg.y, basis, w, h);
      if (!p.visible) { el.style.opacity = '0'; return; }
      el.style.opacity = regionAlpha.toFixed(3);
      el.style.transform = `translate3d(${p.sx.toFixed(1)}px, ${p.sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
    });

    let heroId = activeId;
    if (!flightAnim) {
      let bestId = null, bestDist = Infinity;
      WAYPOINTS.forEach((wp) => {
        const d = Math.hypot(wp.x - cam.x, wp.y - cam.y);
        if (d < bestDist) { bestDist = d; bestId = wp.id; }
      });
      if (!heroId && bestDist < 170) heroId = bestId;
      else if (heroId) {
        const actWp = WAYPOINTS.find(x => x.id === heroId);
        if (actWp && Math.hypot(actWp.x - cam.x, actWp.y - cam.y) > 220 && bestDist < 160) {
          heroId = bestId;
        }
      }
    }

    const monumentBlend = Math.max(0, Math.min(1, (cam.tilt - 24) / 22));
    const isTouchScreen = IS_MOBILE || (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches);
    const isCompactView = isTouchScreen || w <= 640 || h <= 500;
    if (!flightAnim && !chronicle.isOpen()) {
      if (heroId && monumentBlend > 0.35) {
        if (storyDismissedId && storyDismissedId !== heroId) storyDismissedId = null;
        if (!isCompactView && heroId !== storyShownId && heroId !== storyDismissedId) {
          const heroWp = WAYPOINTS.find(w => w.id === heroId);
          if (heroWp) {
            activeId = heroWp.id;
            showStoryCard(heroWp);
          }
        }
      } else if (!tourActive && storyShownId) {
        hideStoryCard();
      }
    }
    const showMidLabel = cam.zoom >= 1.35 && cam.zoom <= 3.6 && monumentBlend < 0.45;
    const nlPop = !IS_SW_RENDERER ? (() => {
      const tf = Math.max(0, Math.min(1, (cam.tilt - 31) / 14));
      const zf = Math.max(0, Math.min(1, (cam.zoom - 1.45) / 0.8));
      const rp = tf * zf;
      return rp * rp * (3 - 2 * rp);
    })() : 0;

    const projectedList = [];
    let heroProj = null;

    markers.forEach((m) => {
      const wantHero = (m.wp.id === heroId) ? 1 : 0;
      const curW = m.heroWeight ?? wantHero;
      m.heroWeight = Math.abs(wantHero - curW) < 0.005 ? wantHero : curW + (wantHero - curW) * 0.12;

      const yOff = m.wp.id === '03' ? 18.5 * nlPop : 0;
      const proj = webgl.projectToScreen(m.wp.x, 0.0, m.wp.y, basis, w, h, yOff);
      if (!proj.visible || proj.sx < -220 || proj.sx > w + 220 || proj.sy < -120 || proj.sy > h + 220) {
        m.anchor.style.opacity = '0';
        m.anchor.style.pointerEvents = 'none';
        return;
      }
      if (m.wp.id === heroId) heroProj = proj;
      const worldDist = Math.hypot(m.wp.x - cam.x, m.wp.y - cam.y);
      projectedList.push({ m, proj, ox: proj.sx, oy: proj.sy, worldDist });
    });

    const minPinGap = showMidLabel ? 56 : 36;
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < projectedList.length; i++) {
        for (let j = i + 1; j < projectedList.length; j++) {
          const a = projectedList[i], b = projectedList[j];
          if (a.m.heroWeight > 0.5 || b.m.heroWeight > 0.5) continue;
          const dx = b.ox - a.ox, dy = b.oy - a.oy;
          const dist = Math.hypot(dx, dy) || 0.01;
          if (dist < minPinGap) {
            const push = (minPinGap - dist) * 0.5;
            const nx = dx / dist, ny = dy / dist;
            a.ox -= nx * push; a.oy -= ny * push;
            b.ox += nx * push; b.oy += ny * push;
          }
        }
      }
    }

    projectedList.forEach(({ m, proj, ox, oy, worldDist }) => {
      m.anchor.style.opacity = '1';
      m.anchor.style.transform = `translate3d(${proj.sx.toFixed(2)}px, ${proj.sy.toFixed(2)}px, 0)`;
      m.anchor.style.zIndex = String(Math.round(5000 - proj.depth + m.heroWeight * 2000));

      const cardVis = monumentBlend * m.heroWeight;
      let lodPinAlpha = 1.0;
      if (monumentBlend > 0.05 && m.heroWeight < 0.5) {
        const distFade = Math.max(0, Math.min(1, 1 - (worldDist - 280) / 360));
        let shieldMask = 1.0;
        if (heroProj && monumentBlend > 0.3) {
          if (Math.abs(ox - heroProj.sx) < 125 && oy < heroProj.sy + 18 && oy > heroProj.sy - 260) {
            shieldMask = 0;
          }
        }
        lodPinAlpha = (1 - monumentBlend) + monumentBlend * distFade * shieldMask * 0.88;
      }

      const is3dLandmark = m.wp.id === '03' && nlPop > 0.05;
      let pinVis = Math.max(0, 1 - cardVis * 1.2) * lodPinAlpha;
      let pinScale = Math.max(0.86, Math.min(1.06, proj.scale * 0.78));
      if (is3dLandmark && cardVis < 0.15) {
        pinVis *= (1 - nlPop * 0.35);
        pinScale *= (1 - nlPop * 0.16);
      }
      m.pin.style.opacity = pinVis.toFixed(3);
      m.pin.style.pointerEvents = pinVis > 0.25 ? 'auto' : 'none';
      m.pin.style.transform = `translate(${(ox - proj.sx).toFixed(1)}px, ${(oy - proj.sy).toFixed(1)}px) scale(${pinScale.toFixed(3)})`;
      m.pin.classList.toggle('is-mid-label', showMidLabel && pinVis > 0.45 && cardVis < 0.15 && !m.anchor.classList.contains('dimmed'));

      const spotFade = is3dLandmark ? (1 - nlPop) : 1;
      m.shadow.style.opacity = (cardVis * 0.95 * spotFade).toFixed(3);
      m.ring.style.opacity = (cardVis * spotFade).toFixed(3);

      const depthScale = Math.max(0.72, Math.min(1.06, proj.scale * 0.62));
      const liftY = (1 - cardVis) * 18;
      m.card.style.opacity = cardVis.toFixed(3);
      m.card.style.pointerEvents = cardVis > 0.45 ? 'auto' : 'none';
      m.card.style.transform = `translateX(-50%) translateY(${liftY.toFixed(1)}px) scale(${depthScale.toFixed(3)})`;
      m.card.classList.toggle('is-ready', cardVis > 0.85 && !flightAnim);
    });

    const tsVal = Math.max(0, Math.min(1, (cam.tilt - 20) / 36));
    mapFrame.style.setProperty('--tilt-shift', tsVal.toFixed(2));
    if (mapStoryCard) {
      mapStoryCard.classList.toggle('has-center-title', monumentBlend > 0.55 && heroId === storyShownId);
    }

    if (HOST_CFG.devMode) {
      zoomBadge.textContent = `${cam.zoom.toFixed(2)}× · ${Math.round(cam.tilt)}° · ${headingLabel(cam.yaw)}`;
      zoomBadge.classList.add('is-active');
      clearTimeout(zoomBadgeTimer);
      zoomBadgeTimer = setTimeout(() => zoomBadge.classList.remove('is-active'), 1800);
    }
    if (btnExplorer) {
      btnExplorer.classList.toggle('is-hidden', cam.zoom <= 1.32 && cam.tilt < 16);
    }
    if (mapStoryCard && !flightAnim && !tourActive && cam.zoom <= 1.25 && cam.tilt < 15) {
      hideStoryCard();
    }
  }

  function computeTourDwellMs(wp) {
    const textLen = (wp.name?.length || 0) + (wp.desc?.length || 0) + (wp.time?.length || 0) + (wp.tip?.length || 0);
    return Math.max(1500, Math.min(3400, Math.round(650 + textLen * 13)));
  }

  function hideTourOutro() {
    if (tourOutroTimer) { clearTimeout(tourOutroTimer); tourOutroTimer = null; }
    if (!tourOutroBanner) return;
    tourOutroBanner.classList.remove('is-visible');
    tourOutroBanner.setAttribute('aria-hidden', 'true');
  }

  function showTourOutro() {
    if (!tourOutroBanner) return;
    if (tourOutroTimer) clearTimeout(tourOutroTimer);
    tourOutroBanner.classList.add('is-visible');
    tourOutroBanner.setAttribute('aria-hidden', 'false');
    tourOutroTimer = setTimeout(hideTourOutro, 4600);
  }

  function hideStoryCard() {
    if (storySwapTimer) { clearTimeout(storySwapTimer); storySwapTimer = null; }
    storyShownId = null;
    if (!mapStoryCard) return;
    mapStoryCard.classList.remove('is-visible', 'is-touring', 'is-swapping');
    mapStoryCard.setAttribute('aria-hidden', 'true');
  }

  function showStoryCard(wp) {
    if (!mapStoryCard || !wp) return;
    const wasVisible = mapStoryCard.classList.contains('is-visible') && storyShownId && storyShownId !== wp.id;
    storyShownId = wp.id;
    if (storyDismissedId === wp.id) storyDismissedId = null;
    if (storySwapTimer) { clearTimeout(storySwapTimer); storySwapTimer = null; }

    const applyContent = () => {
      if (storyMeta) storyMeta.textContent = `${wp.num} · ${catLabel(wp.category) || tr('places')}`;
      if (storyTitle) storyTitle.textContent = wp.name;
      if (storyDesc) storyDesc.textContent = wp.desc || '';
      if (storyTip) {
        storyTip.textContent = [wp.time, wp.tip || wp.access].filter(Boolean).join(' · ');
      }
      mapStoryCard.classList.remove('is-swapping');
      mapStoryCard.classList.add('is-visible');
      mapStoryCard.setAttribute('aria-hidden', 'false');
    };

    if (wasVisible) {
      mapStoryCard.classList.add('is-swapping');
      storySwapTimer = setTimeout(applyContent, 145);
    } else {
      applyContent();
    }
  }

  function resetTourProgressBar() {
    if (!storyTourFill) return;
    storyTourFill.style.transition = 'none';
    storyTourFill.style.transform = 'scaleX(0)';
  }

  function stopTour() {
    if (tourTimer) {
      clearTimeout(tourTimer);
      tourTimer = null;
    }
    if (!tourActive) return;
    tourActive = false;
    btnTour?.classList.remove('is-running');
    if (tourBtnLabel) tourBtnLabel.textContent = tr('tourLabel');
    mapStoryCard?.classList.remove('is-touring');
    resetTourProgressBar();
  }

  function runTourStep(index) {
    if (!tourActive) return;
    const list = getVisibleWaypoints();
    if (!list.length || index < 0 || index >= list.length) {
      stopTour();
      resetOverview();
      return;
    }
    const wp = list[index];
    if (storyTourTag) storyTourTag.textContent = tr('tourTag', { i: String(index + 1).padStart(2, '0'), n: String(list.length).padStart(2, '0') });
    mapStoryCard?.classList.add('is-touring');
    resetTourProgressBar();

    const dwellMs = computeTourDwellMs(wp);
    flyToWaypoint(wp, () => {
      if (!tourActive) return;
      if (storyTourFill) {
        void storyTourFill.offsetWidth;
        storyTourFill.style.transition = `transform ${dwellMs}ms linear`;
        storyTourFill.style.transform = 'scaleX(1)';
      }
      tourTimer = setTimeout(() => {
        tourTimer = null;
        if (!tourActive) return;
        if (index + 1 < list.length) {
          runTourStep(index + 1);
        } else {
          stopTour();
          resetOverview();
          showTourOutro();
        }
      }, dwellMs);
    }, true);
  }

  function startTour() {
    const list = getVisibleWaypoints();
    if (!list.length) return;
    hideTourOutro();
    if (tourTimer) { clearTimeout(tourTimer); tourTimer = null; }
    tourActive = true;
    btnTour?.classList.add('is-running');
    if (tourBtnLabel) tourBtnLabel.textContent = tr('tourPause');
    chronicle.close(false);
    const curIdx = activeId ? list.findIndex(w => w.id === activeId) : -1;
    const startIdx = (curIdx > 0 && curIdx < list.length - 1) ? curIdx : 0;
    runTourStep(startIdx);
  }

  function toggleTour() {
    if (tourActive) stopTour();
    else startTour();
  }

  function clearFlightIntent() {
    flightAnim = null;
    if (pendingArrivalTimer) {
      clearTimeout(pendingArrivalTimer);
      pendingArrivalTimer = null;
    }
  }

  function startCinematicFlight(goal, duration, showTrail = true, onArrival = null) {
    clearFlightIntent();
    const dx = goal.x - cam.x;
    const dy = goal.y - cam.y;
    const dist = Math.hypot(dx, dy);
    const dyaw = shortestAngleDelta(cam.yaw, goal.yaw);
    const autoDuration = REDUCED_MOTION ? 450 : (duration ?? Math.round(Math.min(2300, Math.max(1300, 950 + dist * 1.1))));

    const isCloseHop = cam.zoom > 1.8 && goal.zoom > 1.8 && dist > 90;
    const arcPullback = REDUCED_MOTION ? 0 : Math.min(0.14, (isCloseHop ? 0.05 : 0.03) + (dist / 1600) * 0.09);
    const tiltDip = (REDUCED_MOTION || !isCloseHop) ? 0 : Math.min(5, 1.5 + (dist / 1200) * 3.5);

    const canSweep = !REDUCED_MOTION && showTrail && dist > 80;
    const turnSign = dyaw === 0 ? 1 : -Math.sign(dyaw);
    const bow = canSweep ? Math.min(85, dist * 0.13) * turnSign : 0;
    const nx = dist > 1 ? -dy / dist : 0;
    const ny = dist > 1 ? dx / dist : 0;

    flightAnim = {
      t0: performance.now(),
      duration: autoDuration,
      sx: cam.x, sy: cam.y, sz: cam.zoom, st: cam.tilt, syaw: cam.yaw,
      ex: goal.x, ey: goal.y, ez: goal.zoom, et: goal.tilt, dyaw,
      arcPullback, tiltDip, sweepX: nx * bow, sweepY: ny * bow,
      onArrival
    };
    atmo.state.flightTrail = showTrail ? {
      sx: cam.x, sy: cam.y, ex: goal.x, ey: goal.y,
      t0: flightAnim.t0, duration: autoDuration
    } : null;
    forceDomUpdate = true;
    wakeRender();
  }

  function getVisibleWaypoints() {
    return activeCategory === ALL_CATEGORIES ? WAYPOINTS : WAYPOINTS.filter(w => w.category === activeCategory);
  }

  function computeSmartFlightYaw(wp) {
    const dx = wp.x - cam.x;
    const dy = wp.y - cam.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30) return cam.yaw;

    const rad = (cam.yaw * Math.PI) / 180;
    let sideDot = (dx / dist) * Math.cos(rad) + (dy / dist) * Math.sin(rad);
    if (Math.abs(sideDot) < 0.78) {
      const dirSign = sideDot === 0 ? ((wp.x + wp.y) % 2 === 0 ? 1 : -1) : Math.sign(sideDot);
      sideDot = dirSign * 0.82;
    }
    const bankDeg = (0.68 + 0.32 * Math.min(1, dist / 480)) * 64;
    return cam.yaw + sideDot * bankDeg;
  }

  function flyToWaypoint(wp, onArrival = null, fromTour = false) {
    hideTourOutro();
    ambientAudio.playPinClick();
    if (!fromTour && tourActive) stopTour();
    activeId = wp.id;
    markVisited(wp.id);
    syncHash(`#fly=${wp.id}`);
    if (manualSkyMinute === null) {
      targetLight = LIGHTING_PRESETS[wp.lighting] || LIGHTING_PRESETS.noon;
    }
    if (dockToggleLabel) dockToggleLabel.textContent = `${tr('places')} · ${wp.num} ${wp.name}`;
    if (IS_MOBILE && timelineDock) timelineDock.classList.remove('is-open');

    chronicle.close(false);
    showStoryCard(wp);
    markers.forEach((m, id) => m.anchor.classList.toggle('is-active', id === wp.id));
    $$('.waypoint-btn').forEach((b) => {
      const isAct = b.dataset.id === wp.id;
      b.classList.toggle('active', isAct);
      if (isAct && waypointBar) {
        const targetLeft = b.offsetLeft - (waypointBar.clientWidth - b.offsetWidth) * 0.5;
        waypointBar.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      }
    });
    startCinematicFlight(
      {
        x: wp.x,
        y: wp.y,
        zoom: Math.max(LANDING_ZOOM_MIN, wp.zoom ?? LANDING_ZOOM_MIN),
        tilt: Math.max(LANDING_TILT_MIN, wp.tilt ?? LANDING_TILT_MIN),
        yaw: computeSmartFlightYaw(wp)
      },
      undefined,
      true,
      onArrival
    );
  }

  function resetOverview() {
    stopTour();
    hideStoryCard();
    activeId = null;
    if (manualSkyMinute === null) {
      targetLight = LIGHTING_PRESETS.noon;
    }
    if (dockToggleLabel) dockToggleLabel.textContent = `${tr('places')} · ${WAYPOINTS.length}`;
    chronicle.close(false);
    syncHash('#overview');
    $$('.landmark-anchor, .waypoint-btn').forEach(el => el.classList.remove('is-active', 'active'));
    startCinematicFlight({ ...OVERVIEW_CAM }, 1850);
  }

  function stepWaypoint(dir) {
    const list = getVisibleWaypoints();
    if (!list.length) return;
    const curIdx = list.findIndex(w => w.id === activeId);
    const nextIdx = curIdx === -1 ? 0 : (curIdx + dir + list.length) % list.length;
    flyToWaypoint(list[nextIdx]);
  }

  function applyCategoryFilter(cat) {
    activeCategory = cat;
    $$('.cat-btn').forEach(b => b.classList.toggle('active', b.dataset.cat === cat));
    $$('.cat-slot').forEach(s => s.classList.toggle('is-active', s.dataset.cat === cat));
    const helmLabel = categoryBar?.querySelector('.cat-helm-label');
    if (helmLabel) {
      helmLabel.textContent = cat === ALL_CATEGORIES ? tr('filter') : catLabel(cat);
      categoryBar.classList.toggle('has-filter', cat !== ALL_CATEGORIES);
    }
    markers.forEach((m) => m.anchor.classList.toggle('dimmed', !(cat === ALL_CATEGORIES || m.wp.category === cat)));
    $$('.waypoint-btn').forEach((b) => {
      const wp = WAYPOINTS.find(w => w.id === b.dataset.id);
      b.classList.toggle('dimmed', !(cat === ALL_CATEGORIES || (wp && wp.category === cat)));
    });
    forceDomUpdate = true;
    wakeRender();
  }

  const chronicle = createChronicleView({
    rootEl,
    isMobile: IS_MOBILE,
    reducedMotion: REDUCED_MOTION,
    isDevMode: HOST_CFG.devMode,
    tilesBase: HOST_CFG.tilesBase,
    t: tr,
    catLabel,
    visitedStore,
    getViewSize: () => ({ w: viewW, h: viewH }),
    getWaypoints: () => WAYPOINTS,
    getVisibleWaypoints,
    getMarker: (id) => markers.get(id),
    onJumpWaypoint: (targetWp) => {
      chronicle.close(false);
      flyToWaypoint(targetWp, () => chronicle.open(targetWp));
    },
    onDiveCamera: (wp) => {
      const baseZoom = Math.max(cam.zoom, wp.zoom ?? LANDING_ZOOM_MIN, LANDING_ZOOM_MIN);
      const baseTilt = Math.max(cam.tilt, wp.tilt ?? LANDING_TILT_MIN, LANDING_TILT_MIN);
      targetCam.zoom = Math.min(9.0, baseZoom + 1.4);
      targetCam.tilt = Math.min(72, baseTilt + 3);
      wakeRender();
    },
    onRestoreCamera: (restoreHash) => {
      const cur = WAYPOINTS.find(w => w.id === activeId);
      if (cur) {
        targetCam.zoom = Math.max(LANDING_ZOOM_MIN, cur.zoom ?? LANDING_ZOOM_MIN);
        targetCam.tilt = Math.max(LANDING_TILT_MIN, cur.tilt ?? LANDING_TILT_MIN);
        wakeRender();
        if (restoreHash) syncHash(`#fly=${cur.id}`);
      }
    },
    onSyncHash: syncHash,
    onMarkVisited: markVisited
  });

  function stepChronicle(dir) {
    const list = getVisibleWaypoints();
    if (!list.length) return;
    const curIdx = list.findIndex(w => w.id === activeId);
    const nextWp = list[(curIdx + dir + list.length) % list.length];
    chronicle.close(false);
    flyToWaypoint(nextWp, () => chronicle.open(nextWp));
  }

  mapFrame.addEventListener('wheel', (e) => {
    e.preventDefault();
    stopTour();
    clearFlightIntent();
    const rect = mapFrame.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    const beforeBasis = webgl.computeCameraBasis(targetCam.x, targetCam.y, targetCam.zoom, targetCam.tilt, targetCam.yaw, viewW / viewH);
    const anchor = webgl.screenToWorldXZ(sx, sy, beforeBasis, viewW, viewH);

    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(9.0, targetCam.zoom * factor));
    const nextTilt = computeAutoTilt(nextZoom);
    let nextYaw = targetCam.yaw;
    if (nextZoom < 1.35) {
      nextYaw = targetCam.yaw + shortestAngleDelta(targetCam.yaw, 0) * 0.35;
    }

    if (anchor) {
      const afterBasis = webgl.computeCameraBasis(targetCam.x, targetCam.y, nextZoom, nextTilt, nextYaw, viewW / viewH);
      const afterPt = webgl.screenToWorldXZ(sx, sy, afterBasis, viewW, viewH);
      if (afterPt) {
        targetCam.x += (anchor.x - afterPt.x) * 0.85;
        targetCam.y += (anchor.z - afterPt.z) * 0.85;
      }
    }

    targetCam.zoom = nextZoom;
    targetCam.tilt = nextTilt;
    targetCam.yaw = nextYaw;
    clampTarget();
    wakeRender();
  }, { passive: false });

  mapFrame.addEventListener('contextmenu', (e) => e.preventDefault());

  const activePointers = new Map();
  let gestureMode = null;
  let touchOrbitMode = false;
  let orbitHintTimer = null;
  let dragStart = { x: 0, y: 0, camX: 0, camY: 0, yaw: 0, tilt: 0 };
  let pinchStart = { dist: 0, angle: 0, cy: 0, zoom: 1, yaw: 0, tilt: 0, twistUnlocked: false, tiltUnlocked: false };

  function getTwoPointerMetrics() {
    const pts = Array.from(activePointers.values());
    const dx = pts[1].x - pts[0].x;
    const dy = pts[1].y - pts[0].y;
    const rect = mapFrame.getBoundingClientRect();
    return {
      dist: Math.hypot(dx, dy) || 1,
      angle: (Math.atan2(dy, dx) * 180) / Math.PI,
      cx: ((pts[0].x + pts[1].x) * 0.5) - rect.left,
      cy: ((pts[0].y + pts[1].y) * 0.5) - rect.top
    };
  }

  mapFrame.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.overview-pin, .monument-card')) return;
    if (mapControls?.classList.contains('is-menu-open')) {
      mapControls.classList.remove('is-menu-open');
      btnMapMenu?.setAttribute('aria-expanded', 'false');
    }
    hideTourOutro();
    stopTour();
    clearFlightIntent();
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    mapFrame.setPointerCapture(e.pointerId);

    if (activePointers.size === 2) {
      gestureMode = 'pinch';
      const m = getTwoPointerMetrics();
      pinchStart = {
        dist: m.dist,
        angle: m.angle,
        cy: m.cy,
        zoom: targetCam.zoom,
        yaw: targetCam.yaw,
        tilt: targetCam.tilt,
        twistUnlocked: false,
        tiltUnlocked: false
      };
      mapFrame.classList.remove('is-dragging', 'is-orbiting');
    } else if (activePointers.size === 1) {
      const isOrbit = e.button === 2 || e.shiftKey || touchOrbitMode;
      gestureMode = isOrbit ? 'orbit' : 'pan';
      dragStart = { x: e.clientX, y: e.clientY, camX: targetCam.x, camY: targetCam.y, yaw: targetCam.yaw, tilt: targetCam.tilt };
      mapFrame.classList.toggle('is-dragging', gestureMode === 'pan');
      mapFrame.classList.toggle('is-orbiting', gestureMode === 'orbit');
    }
    wakeRender();
  });

  let lastWakeAt = 0;
  let lastWakeX = 0;
  let lastWakeY = 0;

  mapFrame.addEventListener('pointerleave', () => {
    atmo.setPointerScreen(-9999, -9999);
  });

  mapFrame.addEventListener('pointermove', (e) => {
    if (!IS_MOBILE && !chronicle.isOpen()) {
      const rect = mapFrame.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      atmo.setPointerScreen(lx, ly);

      if (activePointers.size === 0) {
        const nowMs = performance.now();
        if (nowMs - lastWakeAt > 68 && Math.hypot(lx - lastWakeX, ly - lastWakeY) > 14) {
          lastWakeAt = nowMs;
          lastWakeX = lx;
          lastWakeY = ly;
          const activeWp = WAYPOINTS.find(x => x.id === activeId) || null;
          const hoverBasis = webgl.computeCameraBasis(cam.x, cam.y, cam.zoom, cam.tilt, cam.yaw, viewW / viewH, activeWp);
          const worldPt = webgl.screenToWorldXZ(lx, ly, hoverBasis, viewW, viewH);
          if (worldPt && atmo.addWaterWake(worldPt.x, worldPt.z)) {
            ambientAudio.playWaterRipple();
            wakeRender();
          }
        }
      }
    }

    if (!activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 2 && gestureMode === 'pinch') {
      const m = getTwoPointerMetrics();
      const beforeBasis = webgl.computeCameraBasis(targetCam.x, targetCam.y, targetCam.zoom, targetCam.tilt, targetCam.yaw, viewW / viewH);
      const anchor = webgl.screenToWorldXZ(m.cx, m.cy, beforeBasis, viewW, viewH);

      const nextZoom = Math.max(MIN_ZOOM, Math.min(9.0, pinchStart.zoom * (m.dist / pinchStart.dist)));
      const dyCenter = m.cy - pinchStart.cy;
      if (!pinchStart.tiltUnlocked && Math.abs(dyCenter) > 8) {
        pinchStart.tiltUnlocked = true;
        pinchStart.cy = m.cy;
        pinchStart.tilt = targetCam.tilt;
      }
      const nextTilt = pinchStart.tiltUnlocked
        ? Math.max(0, Math.min(72, pinchStart.tilt - (m.cy - pinchStart.cy) * 0.24))
        : computeAutoTilt(nextZoom);

      let nextYaw = targetCam.yaw;
      const dAngle = shortestAngleDelta(pinchStart.angle, m.angle);
      if (!pinchStart.twistUnlocked && Math.abs(dAngle) > 5) {
        pinchStart.twistUnlocked = true;
        pinchStart.angle = m.angle;
      }
      if (pinchStart.twistUnlocked) {
        nextYaw = pinchStart.yaw - shortestAngleDelta(pinchStart.angle, m.angle);
      }

      if (anchor) {
        const afterBasis = webgl.computeCameraBasis(targetCam.x, targetCam.y, nextZoom, nextTilt, nextYaw, viewW / viewH);
        const afterPt = webgl.screenToWorldXZ(m.cx, m.cy, afterBasis, viewW, viewH);
        if (afterPt) {
          targetCam.x += (anchor.x - afterPt.x) * 0.75;
          targetCam.y += (anchor.z - afterPt.z) * 0.75;
        }
      }

      targetCam.zoom = nextZoom;
      targetCam.tilt = nextTilt;
      targetCam.yaw = nextYaw;
      clampTarget();
      wakeRender();
      return;
    }

    if (activePointers.size !== 1) return;
    const dxPx = e.clientX - dragStart.x;
    const dyPx = e.clientY - dragStart.y;

    if (gestureMode === 'orbit') {
      targetCam.yaw = dragStart.yaw - dxPx * 0.28;
      targetCam.tilt = Math.max(0, Math.min(72, dragStart.tilt - dyPx * 0.22));
    } else if (gestureMode === 'pan') {
      const worldPerPx = (BASE_DIST / targetCam.zoom) * (2 * Math.tan(FOV_Y * 0.5)) / viewH;
      const cosT = Math.max(0.35, Math.cos((targetCam.tilt * Math.PI) / 180));
      const rightMove = -dxPx * worldPerPx;
      const fwdMove = (dyPx * worldPerPx) / cosT;
      const rad = (targetCam.yaw * Math.PI) / 180;
      targetCam.x = dragStart.camX + rightMove * Math.cos(rad) + fwdMove * Math.sin(rad);
      targetCam.y = dragStart.camY + rightMove * Math.sin(rad) - fwdMove * Math.cos(rad);
      clampTarget();
    }
    wakeRender();
  });

  function endDrag(e) {
    const wasTap = (gestureMode === 'pan' || gestureMode === 'orbit') && activePointers.size === 1 && e.type === 'pointerup' && e.button === 0
      && Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) < 5;
    activePointers.delete(e.pointerId);
    if (activePointers.size === 1) {
      const rem = Array.from(activePointers.values())[0];
      gestureMode = touchOrbitMode ? 'orbit' : 'pan';
      dragStart = { x: rem.x, y: rem.y, camX: targetCam.x, camY: targetCam.y, yaw: targetCam.yaw, tilt: targetCam.tilt };
    } else {
      gestureMode = null;
      mapFrame.classList.remove('is-dragging', 'is-orbiting');
      if (wasTap) {
        const rect = mapFrame.getBoundingClientRect();
        const basis = webgl.computeCameraBasis(cam.x, cam.y, cam.zoom, cam.tilt, cam.yaw, viewW / viewH);
        const pt = webgl.screenToWorldXZ(e.clientX - rect.left, e.clientY - rect.top, basis, viewW, viewH);
        if (!IS_SW_RENDERER && cam.tilt > 30 && cam.zoom > 1.5 && pt && Math.hypot(pt.x - 1182, pt.z - 657) < 22) {
          const wp03 = WAYPOINTS.find(w => w.id === '03');
          if (wp03) {
            if (activeId === '03') showStoryCard(wp03);
            else flyToWaypoint(wp03);
            wakeRender();
            return;
          }
        }
        if (storyShownId) {
          storyDismissedId = storyShownId;
          hideStoryCard();
        }
        if (pt && atmo.isWater(pt.x, pt.z)) {
          atmo.state.activeRipple = { x: pt.x, y: pt.z, t0: performance.now() };
        }
      }
    }
    wakeRender();
  }
  mapFrame.addEventListener('pointerup', endDrag);
  mapFrame.addEventListener('pointercancel', endDrag);

  mapFrame.addEventListener('dblclick', (e) => {
    if (e.target.closest('.overview-pin, .monument-card')) return;
    stopTour();
    clearFlightIntent();
    const rect = mapFrame.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const basis = webgl.computeCameraBasis(targetCam.x, targetCam.y, targetCam.zoom, targetCam.tilt, targetCam.yaw, viewW / viewH);
    const pt = webgl.screenToWorldXZ(sx, sy, basis, viewW, viewH);
    if (pt) {
      targetCam.x = pt.x;
      targetCam.y = pt.z;
    }
    targetCam.zoom = Math.min(7.5, targetCam.zoom * 1.65);
    targetCam.tilt = Math.max(targetCam.tilt, computeAutoTilt(targetCam.zoom));
    clampTarget();
    wakeRender();
  });

  let dockCloseTimer = null;
  if (timelineDock) {
    timelineDock.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (dockCloseTimer) { clearTimeout(dockCloseTimer); dockCloseTimer = null; }
      timelineDock.classList.add('is-open');
    });
    timelineDock.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      dockCloseTimer = setTimeout(() => timelineDock.classList.remove('is-open'), 320);
    });
  }
  if (dockToggle && timelineDock) {
    dockToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      timelineDock.classList.toggle('is-open');
    });
  }
  waypointBar.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      e.stopPropagation();
      waypointBar.scrollLeft += e.deltaY;
    }
  }, { passive: false });

  $("#btnCompass").addEventListener('click', () => {
    stopTour();
    clearFlightIntent();
    ambientAudio.playCompassTick();
    targetCam.yaw = cam.yaw + shortestAngleDelta(cam.yaw, 0);
    wakeRender();
  });
  $("#btnRotateLeft").addEventListener('click', () => {
    stopTour();
    clearFlightIntent();
    ambientAudio.playCompassTick();
    targetCam.yaw -= 18;
    if (targetCam.tilt < 25) { targetCam.zoom = Math.max(targetCam.zoom, 2.2); targetCam.tilt = 45; }
    wakeRender();
  });
  $("#btnRotateRight").addEventListener('click', () => {
    stopTour();
    clearFlightIntent();
    ambientAudio.playCompassTick();
    targetCam.yaw += 18;
    if (targetCam.tilt < 25) { targetCam.zoom = Math.max(targetCam.zoom, 2.2); targetCam.tilt = 45; }
    wakeRender();
  });
  $("#btnZoomIn").addEventListener('click', () => {
    stopTour();
    clearFlightIntent();
    ambientAudio.playCompassTick();
    targetCam.zoom = Math.min(7.5, targetCam.zoom * 1.32);
    targetCam.tilt = Math.max(targetCam.tilt, computeAutoTilt(targetCam.zoom));
    clampTarget();
    wakeRender();
  });
  $("#btnZoomOut").addEventListener('click', () => {
    stopTour();
    clearFlightIntent();
    ambientAudio.playCompassTick();
    targetCam.zoom = Math.max(MIN_ZOOM, targetCam.zoom / 1.32);
    targetCam.tilt = computeAutoTilt(targetCam.zoom);
    if (targetCam.zoom <= 1.25) targetCam.yaw = cam.yaw + shortestAngleDelta(targetCam.yaw, 0);
    clampTarget();
    wakeRender();
  });
  btnExplorer.addEventListener('click', resetOverview);
  btnTour?.addEventListener('click', toggleTour);
  btnAudio?.addEventListener('click', () => {
    const playing = ambientAudio.toggle();
    btnAudio.classList.toggle('is-playing', playing);
    btnAudio.setAttribute('aria-pressed', playing ? 'true' : 'false');
  });
  btnSkyTime?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = skyTimeControl?.classList.toggle('is-open');
    btnSkyTime.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    skyTimeDrawer?.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    if (isOpen && manualSkyMinute === null) {
      const nowMin = vnParts(Date.now()).minute;
      if (skyTimeClock) skyTimeClock.textContent = fmtClock(nowMin);
      if (skyTimeSlider) skyTimeSlider.value = String(Math.min(1435, Math.round(nowMin / 5) * 5));
    }
  });
  skyTimeSlider?.addEventListener('input', (e) => {
    applyManualSkyMinute(Number(e.target.value));
  });
  skyTimeSlider?.addEventListener('pointerdown', (e) => e.stopPropagation());
  btnSkyTimeAuto?.addEventListener('click', (e) => {
    e.stopPropagation();
    setAutoSkyLighting();
  });
  mapFrame.addEventListener('pointerdown', () => {
    if (skyTimeControl?.classList.contains('is-open')) {
      skyTimeControl.classList.remove('is-open');
      btnSkyTime?.setAttribute('aria-expanded', 'false');
      skyTimeDrawer?.setAttribute('aria-hidden', 'true');
    }
  });
  btnStoryRead?.addEventListener('click', () => {
    stopTour();
    const cur = WAYPOINTS.find(w => w.id === (storyShownId || activeId));
    if (cur) chronicle.open(cur);
  });
  btnStoryClose?.addEventListener('click', (e) => {
    e.stopPropagation();
    stopTour();
    storyDismissedId = storyShownId || activeId;
    hideStoryCard();
  });

  let storyTouchX = 0, storyTouchY = 0;
  mapStoryCard?.addEventListener('touchstart', (e) => {
    if (!IS_MOBILE || e.touches.length !== 1) return;
    storyTouchX = e.touches[0].clientX;
    storyTouchY = e.touches[0].clientY;
  }, { passive: true });
  mapStoryCard?.addEventListener('touchend', (e) => {
    if (!IS_MOBILE || !storyTouchX || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - storyTouchX;
    const dy = e.changedTouches[0].clientY - storyTouchY;
    storyTouchX = 0;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      stopTour();
      stepWaypoint(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
  btnStoryNext?.addEventListener('click', () => {
    if (tourActive) {
      const list = getVisibleWaypoints();
      const curIdx = list.findIndex(w => w.id === activeId);
      if (tourTimer) { clearTimeout(tourTimer); tourTimer = null; }
      runTourStep((curIdx + 1) % list.length);
    } else {
      stepWaypoint(1);
    }
  });
  btnStoryStop?.addEventListener('click', stopTour);
  $("#btnCloseChronicle").addEventListener('click', () => chronicle.close(true));
  $("#btnChroniclePrev").addEventListener('click', () => stepChronicle(-1));
  $("#btnChronicleNext").addEventListener('click', () => stepChronicle(1));
  $("#btnPrevWp").addEventListener('click', () => stepWaypoint(-1));
  $("#btnNextWp").addEventListener('click', () => stepWaypoint(1));
  btnTouchOrbit?.addEventListener('click', (e) => {
    e.stopPropagation();
    touchOrbitMode = !touchOrbitMode;
    btnTouchOrbit.classList.toggle('is-active', touchOrbitMode);
    btnTouchOrbit.setAttribute('aria-pressed', touchOrbitMode ? 'true' : 'false');
    if (onboardingHint) {
      clearCleanupTimer(orbitHintTimer);
      onboardingHint.textContent = touchOrbitMode
        ? tr('orbitModeOn')
        : tr('orbitModeOff');
      onboardingHint.classList.add('show');
      orbitHintTimer = scheduleCleanupTimer(() => onboardingHint.classList.remove('show'), 1800);
    }
  });
  btnMapMenu?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = mapControls?.classList.toggle('is-menu-open');
    btnMapMenu.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });
  let catCloseTimer = null;
  let catUnfoldTimer = null;
  let catPendingClose = false;
  function openCategoryRail() {
    if (!categoryBar) return;
    clearCleanupTimer(catCloseTimer);
    catPendingClose = false;
    categoryBar.classList.remove('is-closing');
    categoryBar.classList.add('is-open');
    categoryBar.querySelector('.cat-helm-btn')?.setAttribute('aria-expanded', 'true');
    categoryBar.classList.remove('is-unfolding');
    void categoryBar.offsetWidth;
    categoryBar.classList.add('is-unfolding');
    clearCleanupTimer(catUnfoldTimer);
    catUnfoldTimer = scheduleCleanupTimer(() => categoryBar.classList.remove('is-unfolding'), 880);
  }
  function closeCategoryRail() {
    if (!categoryBar || !categoryBar.classList.contains('is-open') || categoryBar.classList.contains('is-closing')) return;
    catPendingClose = false;
    categoryBar.classList.remove('is-unfolding');
    categoryBar.classList.add('is-closing');
    categoryBar.querySelector('.cat-helm-btn')?.setAttribute('aria-expanded', 'false');
    clearCleanupTimer(catCloseTimer);
    catCloseTimer = scheduleCleanupTimer(() => {
      categoryBar.classList.remove('is-open', 'is-closing');
    }, 480);
  }
  categoryBar?.addEventListener('click', (e) => {
    const helm = e.target.closest('.cat-helm-btn');
    if (helm) {
      e.stopPropagation();
      if (categoryBar.classList.contains('is-open') && !categoryBar.classList.contains('is-closing')) {
        closeCategoryRail();
      } else {
        openCategoryRail();
      }
      return;
    }
    const btn = e.target.closest('.cat-btn');
    if (!btn) return;
    const cat = btn.dataset.cat;
    btn.classList.remove('is-tapped');
    void btn.offsetWidth;
    btn.classList.add('is-tapped');
    applyCategoryFilter(cat);
    catPendingClose = true;
  });
  categoryBar?.addEventListener('pointerleave', () => {
    if (catPendingClose && categoryBar.classList.contains('is-open')) {
      closeCategoryRail();
    }
  });
  mobileCategoryBar?.addEventListener('click', (e) => {
    const btn = e.target.closest('.cat-btn');
    if (btn) {
      applyCategoryFilter(btn.dataset.cat);
      mapControls?.classList.remove('is-menu-open');
      btnMapMenu?.setAttribute('aria-expanded', 'false');
    }
  });

  function buildUI() {
    if (floatingKicker) {
      floatingKicker.textContent = `${HOST_CFG.kickerPrefix} · ${tr('stopsCount', { n: WAYPOINTS.length })}`;
    }
    if (dockToggleLabel && !activeId) {
      dockToggleLabel.textContent = `${tr('places')} · ${WAYPOINTS.length}`;
    }
    if (floatingTitle && HOST_CFG.title) {
      floatingTitle.textContent = HOST_CFG.title;
    }

    // data-cat giữ khoá tiếng Việt (CSS, icon và bộ lọc dựa vào nó); chữ trên nút mới được dịch.
    const cats = [ALL_CATEGORIES, ...new Set(WAYPOINTS.map(w => w.category).filter(Boolean))];
    const slotsMarkup = cats.map((cat, idx) =>
      `<div class="cat-slot ${idx === 0 ? 'is-active' : ''}" data-cat="${cat}" style="--slot-i:${idx}">
        <span class="cat-knot" aria-hidden="true"></span>
        <button class="cat-btn ${idx === 0 ? 'active' : ''}" data-cat="${cat}" type="button">${catLabel(cat)}</button>
      </div>`
    ).join('');
    const desktopCatsMarkup = `
      <button class="cat-helm-btn" type="button" aria-expanded="false" title="${tr('filterTitle')}">
        <span class="cat-helm-wheel" aria-hidden="true">
          <svg viewBox="0 0 44 44" width="32" height="32">
            <defs>
              <radialGradient id="helmWood" cx="38%" cy="34%" r="68%">
                <stop offset="0%" stop-color="#e3cba1"/>
                <stop offset="60%" stop-color="#b89362"/>
                <stop offset="100%" stop-color="#87663e"/>
              </radialGradient>
              <radialGradient id="helmBrass" cx="35%" cy="32%" r="65%">
                <stop offset="0%" stop-color="#f5df9e"/>
                <stop offset="65%" stop-color="#c99f52"/>
                <stop offset="100%" stop-color="#8b6830"/>
              </radialGradient>
              <g id="helmSpoke">
                <path d="M21.1 17 L22.9 17 L22.6 8.8 L21.4 8.8 Z" fill="url(#helmWood)" stroke="#4c3822" stroke-width="0.75" stroke-linejoin="round"/>
                <path d="M20.9 8.8 Q20.3 5.4 21.1 3.3 Q22 2.0 22.9 3.3 Q23.7 5.4 23.1 8.8 Z" fill="url(#helmWood)" stroke="#4c3822" stroke-width="0.8" stroke-linejoin="round"/>
                <circle cx="22" cy="2.6" r="1.25" fill="url(#helmBrass)" stroke="#4c3822" stroke-width="0.65"/>
              </g>
            </defs>
            <g>
              <use href="#helmSpoke"/>
              <use href="#helmSpoke" transform="rotate(45 22 22)"/>
              <use href="#helmSpoke" transform="rotate(90 22 22)"/>
              <use href="#helmSpoke" transform="rotate(135 22 22)"/>
              <use href="#helmSpoke" transform="rotate(180 22 22)"/>
              <use href="#helmSpoke" transform="rotate(225 22 22)"/>
              <use href="#helmSpoke" transform="rotate(270 22 22)"/>
              <use href="#helmSpoke" transform="rotate(315 22 22)"/>
            </g>
            <path d="M22 8.2 A13.8 13.8 0 1 1 21.99 8.2 Z M22 11.6 A10.4 10.4 0 1 0 22.01 11.6 Z" fill="url(#helmWood)" fill-rule="evenodd" stroke="#4c3822" stroke-width="0.95"/>
            <circle cx="22" cy="22" r="12.1" fill="none" stroke="#f5e6c8" stroke-width="0.55" stroke-dasharray="5 3" opacity="0.55"/>
            <circle cx="22" cy="22" r="4.6" fill="url(#helmBrass)" stroke="#4c3822" stroke-width="0.95"/>
            <circle cx="22" cy="22" r="1.7" fill="#594127"/>
          </svg>
        </span>
        <span class="cat-helm-label">${tr('filter')}</span>
      </button>
      <div class="cat-rail-drawer">
        <div class="cat-rail-inner">${slotsMarkup}</div>
      </div>`;
    const mobileCatsMarkup = cats.map((cat, idx) =>
      `<button class="cat-btn ${idx === 0 ? 'active' : ''}" data-cat="${esc(cat)}">${esc(catLabel(cat))}</button>`
    ).join('');
    if (categoryBar) categoryBar.innerHTML = desktopCatsMarkup;
    if (mobileCategoryBar) mobileCategoryBar.innerHTML = mobileCatsMarkup;

    REGION_LABELS.forEach((cfg) => {
      const el = document.createElement('div');
      el.className = `region-label ${cfg.cls}`;
      el.textContent = regionLabel(cfg.text);
      screenMarkers.appendChild(el);
      regionEls.push({ cfg, el });
    });

    WAYPOINTS.forEach((wp) => {
      const anchor = document.createElement('div');
      anchor.className = 'landmark-anchor';
      anchor.dataset.id = wp.id;
      anchor.dataset.cat = wp.category || 'Check-in';
      const catIcon = CATEGORY_ICONS[wp.category] || CATEGORY_ICONS['Check-in'];
      anchor.innerHTML = `
      <div class="ground-spot">
        <div class="ground-shadow"></div>
        <div class="ground-ring"></div>
      </div>
      <button class="overview-pin" type="button" data-cat="${esc(wp.category || 'Check-in')}" data-words="${esc(wp.name)}">
        <span class="pin-ico">${catIcon}</span>
        <span class="pin-num">${esc(wp.num)}</span>
        <span class="pin-mid-label">${esc(wp.name)}</span>
        <span class="pin-tooltip">${esc(wp.name)}</span>
      </button>
      <div class="monument-card">
        <div class="monument-shield">
          <img class="monument-photo" src="${esc(wp.img)}" alt="${esc(wp.name)}" decoding="async" />
        </div>
        <div class="monument-label-plate">
          <div class="monument-sub">${esc(wp.sub || catLabel(wp.category))}</div>
          <div class="monument-title">${esc(wp.name)}</div>
        </div>
        <div class="monument-cta">
          <span>${tr('explore')}</span>
          <span class="monument-stem"></span>
        </div>
      </div>
    `;

      const pin = anchor.querySelector('.overview-pin');
      const card = anchor.querySelector('.monument-card');
      pin.addEventListener('pointerenter', () => {
        atmo.state.activeRipple = { x: wp.x, y: wp.y, t0: performance.now() };
        wakeRender();
      });
      pin.addEventListener('click', (e) => { e.stopPropagation(); flyToWaypoint(wp); });
      card.addEventListener('click', (e) => { e.stopPropagation(); stopTour(); chronicle.open(wp); });

      screenMarkers.appendChild(anchor);
      markers.set(wp.id, {
        wp, anchor, pin, card,
        shadow: anchor.querySelector('.ground-shadow'),
        ring: anchor.querySelector('.ground-ring')
      });

      const btn = document.createElement('button');
      btn.className = 'waypoint-btn' + (visitedStore.has(wp.id) ? ' is-visited' : '');
      btn.dataset.id = wp.id;
      btn.innerHTML = `<span class="wp-id">${esc(wp.num)} · ${esc(catLabel(wp.category))}</span><span class="wp-name">${esc(wp.name)}</span>`;
      if (visitedStore.has(wp.id)) anchor.classList.add('is-visited');

      btn.addEventListener('pointerenter', () => {
        atmo.state.activeRipple = { x: wp.x, y: wp.y, t0: performance.now() };
        wakeRender();
      });
      btn.addEventListener('click', () => flyToWaypoint(wp));
      waypointBar.appendChild(btn);
    });
  }

  function handleHashNavigation() {
    if (!HOST_CFG.syncHash) return;
    if (location.hash.startsWith('#fly=') || location.hash.startsWith('#story=')) {
      const isStory = location.hash.startsWith('#story=');
      const id = location.hash.split('=')[1];
      const targetWp = WAYPOINTS.find(w => w.id === id);
      if (targetWp) {
        activeId = targetWp.id;
        if (manualSkyMinute === null) {
          targetLight = LIGHTING_PRESETS[targetWp.lighting] || LIGHTING_PRESETS.noon;
        }
        Object.assign(cam, {
          x: targetWp.x,
          y: targetWp.y,
          zoom: targetWp.zoom ?? 4.7,
          tilt: targetWp.tilt ?? 58,
          yaw: targetWp.yaw ?? 0
        });
        Object.assign(targetCam, cam);
        markers.get(targetWp.id)?.anchor.classList.add('is-active');
        showStoryCard(targetWp);
        $$('.waypoint-btn').forEach(el => el.classList.toggle('active', el.dataset.id === targetWp.id));
        if (isStory) chronicle.open(targetWp, true);
        else chronicle.close(false);
        forceDomUpdate = true;
        wakeRender();
      }
    } else if (location.hash === '#overview') {
      resetOverview();
    }
  }

  window.addEventListener('hashchange', handleHashNavigation, { signal });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (chronicle.isLightboxOpen()) chronicle.closeLightbox();
      else if (chronicle.isOpen()) chronicle.close(true);
      else resetOverview();
    }
    if (e.key === 'ArrowRight') {
      if (chronicle.isLightboxOpen()) chronicle.stepLightbox(1);
      else if (chronicle.isOpen()) stepChronicle(1);
      else stepWaypoint(1);
    }
    if (e.key === 'ArrowLeft') {
      if (chronicle.isLightboxOpen()) chronicle.stepLightbox(-1);
      else if (chronicle.isOpen()) stepChronicle(-1);
      else stepWaypoint(-1);
    }
  }, { signal });

  let seenIntro = false;
  if (!HOST_CFG.alwaysShowIntro) {
    try { seenIntro = sessionStorage.getItem('ls_intro_seen') === '1'; } catch (_) { }
  }
  const skipBootScene = !HOST_CFG.showIntro || seenIntro || REDUCED_MOTION || (HOST_CFG.syncHash && !!location.hash);
  if (skipBootScene) {
    bootCurtain.classList.add('is-skip');
  }

  function destroy() {
    if (isDestroyed) return;
    isDestroyed = true;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (tourTimer) { clearTimeout(tourTimer); tourTimer = null; }
    if (tourOutroTimer) { clearTimeout(tourOutroTimer); tourOutroTimer = null; }
    if (storySwapTimer) { clearTimeout(storySwapTimer); storySwapTimer = null; }
    if (pendingArrivalTimer) { clearTimeout(pendingArrivalTimer); pendingArrivalTimer = null; }
    if (zoomBadgeTimer) { clearTimeout(zoomBadgeTimer); zoomBadgeTimer = null; }
    if (dockCloseTimer) { clearTimeout(dockCloseTimer); dockCloseTimer = null; }
    clearCleanupTimer(orbitHintTimer); orbitHintTimer = null;
    clearCleanupTimer(catCloseTimer); catCloseTimer = null;
    clearCleanupTimer(catUnfoldTimer); catUnfoldTimer = null;
    cleanupTimers.forEach(t => clearTimeout(t));
    cleanupTimers.clear();
    resizeObserver?.disconnect();
    resizeObserver = null;
    intersectionObserver?.disconnect();
    intersectionObserver = null;
    ac.abort();
    ambientAudio.destroy();
    chronicle.destroy();
    atmo.dispose?.();
    webgl.dispose?.();
    markers.clear();
    regionEls.length = 0;
    activePointers.clear();
    rootEl.classList.remove('is-diving');
    rootEl.innerHTML = '';
  }

  if (externalSignal) {
    if (externalSignal.aborted) {
      destroy();
      return { destroy };
    }
    externalSignal.addEventListener('abort', destroy, { once: true, signal });
  }

  const api = {
    latLngToMapXY,
    mapXYToLatLng,
    formatDMS: (lat, lng) => formatDMS(lat, lng, HOST_CFG.lang),
    flyTo: (id) => { const wp = WAYPOINTS.find(w => w.id === id); if (wp) flyToWaypoint(wp); },
    openStory: (id) => { const wp = WAYPOINTS.find(w => w.id === id); if (wp) chronicle.open(wp); },
    resetOverview,
    setCategory: applyCategoryFilter,
    getWaypoints: () => WAYPOINTS,
    destroy
  };

  try {
    WAYPOINTS = await fetchWaypoints(HOST_CFG.waypointsUrl, HOST_CFG.assetsBase, HOST_CFG.lang, signal);
  } catch (err) {
    if (isDestroyed || signal.aborted) {
      destroy();
      return api;
    }
    throw err;
  }
  if (isDestroyed) return api;
  buildUI();

  const bootStart = performance.now();
  await webgl.loadBaseTextures(wakeRender);
  if (isDestroyed) return api;
  handleHashNavigation();
  if (skipBootScene) wakeRender();

  if (!skipBootScene) {
    const elapsed = performance.now() - bootStart;
    if (elapsed < 3100) {
      if (!(await abortableSleep(3100 - elapsed))) return api;
    }
    if (!REDUCED_MOTION) {
      Object.assign(cam, { x: OVERVIEW_CAM.x, y: OVERVIEW_CAM.y + 75, zoom: 0.78, tilt: 14, yaw: 0 });
      Object.assign(targetCam, cam);
      screenMarkers.style.opacity = '0';
    }
    bootCurtain.classList.add('is-exiting');
    if (!(await abortableSleep(680))) return api;
    if (!REDUCED_MOTION) {
      atmo.state.introParting = { t0: performance.now(), duration: 5200 };
    }
    wakeRender();
    if (!(await abortableSleep(140))) return api;
    try { sessionStorage.setItem('ls_intro_seen', '1'); } catch (_) { }
  }

  if (isDestroyed) return api;
  bootCurtain.classList.add('hidden');

  if ((!HOST_CFG.syncHash || !location.hash) && !REDUCED_MOTION) {
    if (skipBootScene) {
      Object.assign(cam, { x: OVERVIEW_CAM.x, y: OVERVIEW_CAM.y + 75, zoom: 0.78, tilt: 14, yaw: 0 });
      Object.assign(targetCam, cam);
      screenMarkers.style.opacity = '0';
      atmo.state.introParting = { t0: performance.now(), duration: 5200 };
    }
    startCinematicFlight({ ...OVERVIEW_CAM }, 2450, false);
  }

  if (!HOST_CFG.syncHash || !location.hash) {
    if (IS_MOBILE) onboardingHint.textContent = tr('hintMobile');
    scheduleCleanupTimer(() => onboardingHint.classList.add('show'), 450);
    scheduleCleanupTimer(() => onboardingHint.classList.remove('show'), 4600);
  }

  if (!IS_LOW_END_DEVICE && !IS_SW_RENDERER && !quadsRequested) {
    quadsRequested = true;
    webgl.loadQuadTexturesLazy(wakeRender);
  }

  return api;
}

