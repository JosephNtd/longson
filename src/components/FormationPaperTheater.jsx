import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../i18n/I18nContext';
import { viHeading, viText } from '../shared/viTypography';
import {
  ASSET_BASE,
  BUTTERFLIES,
  DRIFT_CLOUDS,
  DUSK_MOTES,
  EGRET_FLOCK,
  EXTRA_HOTSPOTS,
  FALLING_LEAVES,
  FAR_DEEP_1,
  FAR_DEEP_2,
  FAR_DEEP_3,
  FAR_SHORES,
  FIREFLIES,
  MID_ISLETS,
  SCENE_DISCOVERY_KEYS,
  SCENE_PLATES,
  SEA_GULLS,
  TOD_LABELS,
  TOD_ORDER,
} from './paper-theater/constants';
import { usePaperAudio } from './paper-theater/usePaperAudio';
import SceneSettlement, { S3_BUILD_STEPS } from './paper-theater/SceneSettlement';
import SceneNhaLon, { NHALON_STAGES } from './paper-theater/SceneNhaLon';
import '../styles/formation-paper-theater.css';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function pickRandomJump(zones, spanRange, apexRange, pauseRange) {
  const [minX, maxX] = zones[Math.floor(Math.random() * zones.length)];
  const leftVw = minX + Math.random() * (maxX - minX);
  const dir = Math.random() < 0.5 ? 1 : -1;
  const span = spanRange[0] + Math.random() * (spanRange[1] - spanRange[0]);
  const apex = apexRange[0] + Math.random() * (apexRange[1] - apexRange[0]);
  const pause = pauseRange[0] + Math.random() * (pauseRange[1] - pauseRange[0]);
  return { leftVw, dir, span, apex, pause };
}

function triggerSplash(el, offsetPx) {
  if (!el) return;
  el.style.setProperty('--splash-x', `${offsetPx.toFixed(1)}px`);
  el.classList.remove('is-active');
  void el.offsetWidth;
  el.classList.add('is-active');
}

function pulseClass(el, className) {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

const FormationPaperTheater = memo(function FormationPaperTheater({
  storyData,
  modeSwitch,
  onClose,
}) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const overlayRef = useRef(null);
  const stageRef = useRef(null);
  const soundBtnRef = useRef(null);
  const calmBtnRef = useRef(null);
  const navRef = useRef(null);
  const [guideAnchors, setGuideAnchors] = useState(null);
  const cursorRef = useRef(null);
  const cursorDotRef = useRef(null);
  const cursorRingRef = useRef(null);
  const crumpleOverlayRef = useRef(null);
  const pageTurnRef = useRef(null);
  const hd1Ref = useRef(null);
  const hd2Ref = useRef(null);
  const hd3Ref = useRef(null);
  const hd4Ref = useRef(null);
  const sceneIdxRef = useRef(0);
  const crumpleAnimRef = useRef({ active: false, elapsed: 0, dur: 1.02, target: 0, swapped: false });
  const pageTurnAnimRef = useRef({ active: false, elapsed: 0, dur: 0.72, target: 0, dir: 1, swapped: false });
  const panTargetRef = useRef(0);
  const panCurRef = useRef(0);
  const arriveAnimRef = useRef({ active: false, elapsed: 0, dur: 2.6, from: 0, to: 0 });
  const arriveValRef = useRef(0);
  const dragRef = useRef({ active: false, startX: 0, startPan: 0 });
  const baseAlphaRef = useRef(null);
  const nearFishAnchorRef = useRef(null);
  const nearFishImgRef = useRef(null);
  const nearSplashLaunchRef = useRef(null);
  const nearSplashLandRef = useRef(null);
  const farFishAnchorRef = useRef(null);
  const farFishImgRef = useRef(null);
  const farSplashLaunchRef = useRef(null);
  const farSplashLandRef = useRef(null);

  const beats = (storyData?.beats || []).slice(0, 4).map((b, idx) => ({
    ...b,
    num: b.num || String(idx + 1).padStart(2, '0'),
  }));
  const totalScenes = Math.max(1, beats.length);

  const [sceneIdx, setSceneIdx] = useState(() => {
    if (typeof window === 'undefined') return 0;
    const s = Number(new URLSearchParams(window.location.search).get('ptScene'));
    const initial = Number.isFinite(s) && s >= 0 && s < 4 ? s : 0;
    sceneIdxRef.current = initial;
    return initial;
  });

  const [isTransitioning, setIsTransitioning] = useState(false);
  const [s3BuildStep, setS3BuildStep] = useState(0);
  const [s3PrevStep, setS3PrevStep] = useState(0);
  const [s3IsBuilding, setS3IsBuilding] = useState(false);
  const [s3StartTod, setS3StartTod] = useState('day');
  const [s3CelebrateKey, setS3CelebrateKey] = useState(0);
  const s3BuildTimerRef = useRef(0);
  const [s4Stage, setS4Stage] = useState(0);
  const s4TimerRef = useRef(0);
  const [egretPhase, setEgretPhase] = useState('idle');
  const egretPhaseRef = useRef('idle');
  const egretTimersRef = useRef([]);
  const [s3EgretPhase, setS3EgretPhase] = useState('idle');
  const s3EgretPhaseRef = useRef('idle');
  const s3EgretTimersRef = useRef([]);
  const [tod, setTod] = useState('day');
  const [isStageReady, setIsStageReady] = useState(false);
  const [s1Open, setS1Open] = useState(false);
  const [s2Open, setS2Open] = useState(true);
  const prevSceneForOpenRef = useRef(-1);
  const [openHotspotId, setOpenHotspotId] = useState(null);
  const openHotspotIdRef = useRef(null);
  openHotspotIdRef.current = openHotspotId;
  const hotspotsById = useMemo(() => {
    const map = { ...(EXTRA_HOTSPOTS[isEn ? 'en' : 'vi'] || EXTRA_HOTSPOTS.vi) };
    (storyData?.hotspots || []).forEach((h) => {
      if (h?.id) map[h.id] = h;
    });
    return map;
  }, [storyData, isEn]);
  const openHotspot = openHotspotId ? hotspotsById[openHotspotId] || null : null;
  const toggleHotspot = useCallback((id) => {
    if (!id) return;
    setOpenHotspotId((prev) => (prev === id ? null : id));
  }, []);
  const [discovered, setDiscovered] = useState(() => new Set());
  const markDiscovered = useCallback((key) => {
    if (!key) return;
    setDiscovered((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  }, []);
  const [waterRipples, setWaterRipples] = useState([]);
  const [s2WindKey, setS2WindKey] = useState(0);
  const [autoIncenseKey, setAutoIncenseKey] = useState(0);
  const [cinemaPlaying, setCinemaPlaying] = useState(false);
  const cinemaTimersRef = useRef([]);
  const [litScenes, setLitScenes] = useState({ s2: false, s3: false, s4: false });
  const toggleSceneLight = useCallback((key) => {
    if (todRef.current !== 'night' && todRef.current !== 'dusk') return;
    setLitScenes((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);
  const [showGuide, setShowGuide] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem('pt-guide-seen') !== '1';
    } catch {
      return true;
    }
  });
  const dismissGuide = useCallback(() => {
    setShowGuide(false);
    try {
      window.sessionStorage.setItem('pt-guide-seen', '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const [calmMode, setCalmMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      const saved = window.localStorage.getItem('pt-calm-mode');
      if (saved === '1') return true;
      if (saved === '0') return false;
    } catch {
      // Ignore storage access errors
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const calmModeRef = useRef(calmMode);
  const todRef = useRef('day');

  useEffect(() => {
    let alive = true;
    const minDelay = new Promise((res) => window.setTimeout(res, 240));
    const maxTimeout = new Promise((res) => window.setTimeout(res, 1800));
    const critical = [
      'c1-nui-nua-tile.webp',
      'c1-wave-horizon-tile.webp',
      'c1-wave-back-tile.webp',
      'c1-wave-mid-tile.webp',
      'c1-wave-front-tile.webp',
      'c1-islet-mound.webp?v=3',
      'c1-islet-twin-far.webp?v=2',
      'c1-islet-twin-mid.webp?v=2',
      'c1-mangrove-a.webp',
      'c1-mangrove-b.webp',
      'c1-fg-tree-left.webp',
      'c1-fg-tree-right.webp',
      'c1-reeds-left.webp',
      'c1-reeds-right.webp',
      'c1-nipa-palms-fg.webp',
      'c1-mudbank.webp',
      'c1-rocks.webp',
      'c1-cloud-2.webp',
      'c1-cloud-3.webp',
      'c1-cloud-streak.webp',
      'c1-cloud-billow.webp',
      'c1-egret-perched.webp?v=3',
    ];
    const preloadAll = Promise.all(
      critical.map(
        (file) =>
          new Promise((res) => {
            const img = new Image();
            img.decoding = 'async';
            img.onload = () => (img.decode ? img.decode().catch(() => {}).finally(res) : res());
            img.onerror = res;
            img.src = `${ASSET_BASE}/${file}`;
          })
      )
    );
    Promise.all([minDelay, Promise.race([preloadAll, maxTimeout])]).then(() => {
      if (!alive) return;
      // Double rAF để chắc chắn mọi ảnh đã đẩy lên GPU rồi mới mở màn che và bật Pop-Up ngay lập tức (0ms trễ trắng!)
      window.requestAnimationFrame(() => {
        if (!alive) return;
        window.requestAnimationFrame(() => {
          if (!alive) return;
          setIsStageReady(true);
        });
      });
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!showGuide || !isStageReady) return undefined;
    const measure = () => {
      const s = soundBtnRef.current?.getBoundingClientRect();
      const c = calmBtnRef.current?.getBoundingClientRect();
      const n = navRef.current?.getBoundingClientRect();
      const orb = stageRef.current?.querySelector('.pt-sun-hit')?.getBoundingClientRect();
      if (!s || !c) return;
      const textX = Math.min(window.innerWidth - 260, Math.round(c.right + 54));
      setGuideAnchors({
        sx: Math.round(s.left + s.width / 2),
        sy: Math.round(s.bottom + 8),
        cx: Math.round(c.left + c.width / 2),
        cy: Math.round(c.bottom + 8),
        textX,
        calmY: Math.round(c.bottom + 26),
        soundY: Math.round(s.bottom + 76),
        navX: n ? Math.round(n.right + 10) : Math.round(window.innerWidth * 0.5 + 115),
        navY: n ? Math.round(n.top + n.height / 2) : window.innerHeight - 62,
        orbX: orb ? Math.round(orb.right + 12) : Math.round(window.innerWidth * 0.84),
        orbY: orb ? Math.round(orb.top + orb.height / 2) : 136,
      });
    };
    measure();
    window.addEventListener('resize', measure, { passive: true });
    return () => window.removeEventListener('resize', measure);
  }, [showGuide, isStageReady, calmMode, isEn, tod, sceneIdx]);
  const {
    soundOn,
    soundOnRef,
    toggleSound,
    syncAmbience,
    playSfx,
    playFishSplash,
    playWingFlaps,
    playPaperPopupSequence,
    playPaperFoldDownSequence,
    playPaperStageOpen,
    playTempleChime,
  } = usePaperAudio(sceneIdxRef, todRef, calmModeRef);

  useEffect(() => {
    if (!isStageReady) return undefined;
    if (calmModeRef.current || sceneIdx !== 0) {
      setS1Open(true);
      return undefined;
    }
    setS1Open(false);
    // Bật Pop-Up ngay khung hình đầu tiên khi màn che loader vừa bắt đầu tan → KHÔNG BAO GIỜ lộ khoảng trắng trống!
    const raf = window.requestAnimationFrame(() => {
      setS1Open(true);
      playPaperStageOpen('estuary');
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isStageReady, sceneIdx, playPaperStageOpen]);

  useEffect(() => {
    if (!isStageReady) return undefined;
    const prev = prevSceneForOpenRef.current;
    prevSceneForOpenRef.current = sceneIdx;

    // Cảnh 03 → 02 là băng chuyền nối tiếp liền mạch (Ghe Sấm trượt lùi về vịnh) → KHÔNG gập/bật Pop-Up lại!
    if (calmModeRef.current || sceneIdx !== 1 || prev === 2) {
      setS2Open(true);
      return undefined;
    }
    setS2Open(false);
    const raf = window.requestAnimationFrame(() => {
      setS2Open(true);
      playPaperStageOpen('fleet');
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isStageReady, sceneIdx, playPaperStageOpen]);

  const toggleCalmMode = useCallback(() => {
    setCalmMode((prev) => {
      const next = !prev;
      calmModeRef.current = next;
      try {
        window.localStorage.setItem('pt-calm-mode', next ? '1' : '0');
      } catch {
        // Ignore storage access errors
      }
      if (next && stageRef.current) {
        stageRef.current.style.setProperty('--pt-mx', '0');
        stageRef.current.style.setProperty('--pt-my', '0');
      }
      syncAmbience(sceneIdxRef.current, soundOnRef.current, todRef.current);
      return next;
    });
  }, [syncAmbience, soundOnRef]);

  const cycleTod = useCallback(() => {
    setTod((cur) => {
      const next = TOD_ORDER[(TOD_ORDER.indexOf(cur) + 1) % TOD_ORDER.length];
      todRef.current = next;
      syncAmbience(sceneIdxRef.current, soundOnRef.current, next);
      return next;
    });
  }, [syncAmbience]);

  const goScene = useCallback(
    (next) => {
      const ca = crumpleAnimRef.current;
      const pt = pageTurnAnimRef.current;
      const av = arriveAnimRef.current;
      if (ca.active || pt.active || av.active) return;
      const cur = sceneIdxRef.current;
      const raw = typeof next === 'function' ? next(cur) : next;
      const target = Math.max(0, Math.min(totalScenes - 1, raw));
      if (target === cur) return;

      const reducedMotion =
        calmModeRef.current ||
        (typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches);

      if (reducedMotion) {
        pt.active = true;
        pt.elapsed = 0;
        pt.target = target;
        pt.dir = target >= cur ? 1 : -1;
        pt.swapped = false;
        setIsTransitioning(true);
        playSfx('pageTurn', 0.28);
        return;
      }

      if ((cur === 1 && target === 2) || (cur === 2 && target === 1)) {
        av.active = true;
        av.elapsed = 0;
        av.from = arriveValRef.current;
        av.to = target === 2 ? 1 : 0;
        setIsTransitioning(true);
        playSfx('boat', 0.28);
        sceneIdxRef.current = target;
        setSceneIdx(target);
        syncAmbience(target, soundOnRef.current, todRef.current);
        panTargetRef.current = 0;
        panCurRef.current = 0;
        if (stageRef.current) {
          stageRef.current.style.setProperty('--pt-pan', '0');
          stageRef.current.style.setProperty('--pt-time', String(target));
        }
        return;
      }

      ca.active = true;
      ca.elapsed = 0;
      ca.target = target;
      ca.swapped = false;
      setIsTransitioning(true);
      playSfx('crumple', 0.56);
    },
    [totalScenes, playSfx]
  );

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (openHotspotIdRef.current) {
          setOpenHotspotId(null);
          return;
        }
        if (typeof onClose === 'function') onClose();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        goScene((c) => c + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        goScene((c) => c - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      crumpleAnimRef.current.active = false;
      arriveAnimRef.current.active = false;
    };
  }, [onClose, goScene]);

  useEffect(() => {
    if (s4TimerRef.current) {
      window.clearTimeout(s4TimerRef.current);
      s4TimerRef.current = 0;
    }
    if (sceneIdx !== 3) {
      // Đưa sẵn về mốc 1910 khi đang ở cảnh khác để lần sau mở Cảnh 04 chỉ bật dựng lên (không bị ụp xuống)
      setS4Stage(calmModeRef.current ? 1 : 0);
      return undefined;
    }

    if (calmModeRef.current) {
      setS4Stage(1);
      return undefined;
    }

    s4TimerRef.current = window.setTimeout(() => {
      s4TimerRef.current = 0;
      setS4Stage(1);
      playPaperPopupSequence();
    }, 950);

    return () => {
      if (s4TimerRef.current) {
        window.clearTimeout(s4TimerRef.current);
        s4TimerRef.current = 0;
      }
    };
  }, [sceneIdx, playPaperPopupSequence]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    stage.style.setProperty('--pt-time', String(sceneIdxRef.current));
    const initArrive = sceneIdxRef.current === 2 ? 1 : 0;
    arriveValRef.current = initArrive;
    stage.style.setProperty('--pt-arrive', String(initArrive));
    stage.style.setProperty('--pt-ship-x', `${initArrive * -32}vw`);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafLoop = 0;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let velX = 0;
    let velY = 0;
    let mousePxX = -100;
    let mousePxY = -100;
    let ringPxX = -100;
    let ringPxY = -100;
    let cursorVisible = false;
    let lastMx = Number.NaN;
    let lastMy = Number.NaN;
    let lastPan = Number.NaN;
    let lastTs = performance.now();

    const runners = [
      {
        anchorRef: nearFishAnchorRef,
        imgRef: nearFishImgRef,
        launchRef: nearSplashLaunchRef,
        landRef: nearSplashLandRef,
        zones: [[17, 36], [68, 86]],
        spanRange: [96, 132],
        apexRange: [76, 102],
        pauseRange: [2.2, 4.6],
        baseY: 78,
        restY: 112,
        dur: 1.05,
        phase: 'leap',
        clock: 0.35,
        launched: false,
        landed: false,
        vol: 0.22,
        jump: pickRandomJump([[17, 36], [68, 86]], [96, 132], [76, 102], [2.2, 4.6]),
      },
      {
        anchorRef: farFishAnchorRef,
        imgRef: farFishImgRef,
        launchRef: farSplashLaunchRef,
        landRef: farSplashLandRef,
        zones: [[14, 32], [72, 88]],
        spanRange: [64, 92],
        apexRange: [46, 66],
        pauseRange: [3.2, 6.2],
        baseY: 54,
        restY: 84,
        dur: 0.92,
        phase: 'pause',
        clock: 1.4,
        launched: false,
        landed: false,
        vol: 0.11,
        jump: pickRandomJump([[14, 32], [72, 88]], [64, 92], [46, 66], [3.2, 6.2]),
      },
    ];

    const stepFish = (r, dt) => {
      const anchor = r.anchorRef.current;
      const fishEl = r.imgRef.current;
      if (!anchor || !fishEl) return;

      r.clock += dt;
      if (r.phase === 'leap') {
        const u = Math.min(1, r.clock / r.dur);
        const { leftVw, dir, span, apex } = r.jump;
        const x = dir * (u - 0.5) * span;
        const rise = apex + 20;
        const y = r.baseY - 4 * rise * u * (1 - u);
        const vy = -4 * rise * (1 - 2 * u);
        const pitchDeg = Math.atan2(vy, span) * (180 / Math.PI) * 0.72;

        anchor.style.left = `${leftVw.toFixed(2)}%`;
        fishEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scaleX(${dir}) rotate(${pitchDeg.toFixed(1)}deg)`;

        if (!r.launched && u >= 0.14) {
          r.launched = true;
          triggerSplash(r.launchRef.current, dir * -0.34 * span);
        }
        if (!r.landed && u >= 0.86) {
          r.landed = true;
          triggerSplash(r.landRef.current, dir * 0.34 * span);
          if (!crumpleAnimRef.current.active) {
            playFishSplash(r.vol);
          }
        }
        if (u >= 1) {
          r.phase = 'pause';
          r.clock = 0;
        }
      } else {
        fishEl.style.transform = `translate3d(0px, ${r.restY}px, 0) scaleX(${r.jump.dir})`;
        if (r.clock >= r.jump.pause) {
          r.jump = pickRandomJump(r.zones, r.spanRange, r.apexRange, r.pauseRange);
          r.phase = 'leap';
          r.clock = 0;
          r.launched = false;
          r.landed = false;
        }
      }
    };

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const pt = pageTurnAnimRef.current;
      if (pt.active) {
        pt.elapsed += Math.min(dt, 0.032);
        const p = Math.min(1, pt.elapsed / pt.dur);
        const sheet = pageTurnRef.current;

        // Hiệu ứng lật trang sách nhẹ nhàng: tờ giấy lướt mượt từ mép (tiến: phải->trái, lùi: trái->phải)
        // kèm bóng gáy/mép giấy mềm; đổi cảnh đúng lúc tờ giấy phủ kín màn hình (p = 0.5).
        const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const dir = pt.dir || 1;
        const xPct = dir > 0 ? 104 - 208 * eased : -104 + 208 * eased;
        const op = Math.min(1, Math.sin(Math.PI * p) * 1.45);

        if (!pt.swapped && p >= 0.48) {
          pt.swapped = true;
          sceneIdxRef.current = pt.target;
          setSceneIdx(pt.target);
          syncAmbience(pt.target, soundOnRef.current, todRef.current);
          panTargetRef.current = 0;
          panCurRef.current = 0;
          arriveValRef.current = pt.target === 2 ? 1 : 0;
          stage.style.setProperty('--pt-arrive', String(arriveValRef.current));
          stage.style.setProperty('--pt-ship-x', `${arriveValRef.current * -32}vw`);
          stage.style.setProperty('--pt-pan', '0');
          stage.style.setProperty('--pt-time', String(pt.target));
        }

        if (sheet) {
          sheet.dataset.dir = dir > 0 ? 'next' : 'prev';
          sheet.style.opacity = op.toFixed(4);
          sheet.style.transform = `translate3d(${xPct.toFixed(2)}%, 0, 0)`;
        }

        if (p >= 1) {
          if (sheet) {
            sheet.style.opacity = '0';
            sheet.style.transform = 'translate3d(104%, 0, 0)';
          }
          pt.active = false;
          setIsTransitioning(false);
        }
      }

      const ca = crumpleAnimRef.current;
      if (ca.active) {
        ca.elapsed += Math.min(dt, 0.032);
        const p = Math.min(1, ca.elapsed / ca.dur);

        let fold = 1;
        let dirSign = 1;
        if (p < 0.42) {
          fold = smoothstep(0, 0.42, p);
          dirSign = 1;
        } else if (p <= 0.58) {
          fold = 1;
          dirSign = 1;
        } else {
          fold = 1 - smoothstep(0.58, 1, p);
          dirSign = -1;
        }

        if (!ca.swapped && p >= 0.48) {
          ca.swapped = true;
          sceneIdxRef.current = ca.target;
          setSceneIdx(ca.target);
          syncAmbience(ca.target, soundOnRef.current, todRef.current);
          panTargetRef.current = 0;
          panCurRef.current = 0;
          arriveValRef.current = ca.target === 2 ? 1 : 0;
          stage.style.setProperty('--pt-arrive', String(arriveValRef.current));
          stage.style.setProperty('--pt-ship-x', `${arriveValRef.current * -32}vw`);
          stage.style.setProperty('--pt-pan', '0');
          stage.style.setProperty('--pt-time', String(ca.target));
        }

        // Giữ khung cảnh full-bleed (không co thành hộp vuông lộ mép) và tách hoàn toàn thời điểm
        // giữa màn cảnh (fold <= 0.22) với cục giấy vò (fold >= 0.24) để không bao giờ thấy cả 2 cùng lúc.
        const stageScale = 1 - 0.07 * Math.pow(fold, 1.15);
        const stageRot = dirSign * fold * -1.2;
        const stageOp = p < 0.5 ? 1 - smoothstep(0.06, 0.24, fold) : 1 - smoothstep(0.02, 0.2, fold);

        stage.style.transform = `scale(${stageScale.toFixed(4)}) rotate(${stageRot.toFixed(2)}deg)`;
        stage.style.opacity = stageOp.toFixed(4);
        stage.style.borderRadius = '0px';

        const ov = crumpleOverlayRef.current;
        const l1 = hd1Ref.current;
        const l2 = hd2Ref.current;
        const l3 = hd3Ref.current;
        const l4 = hd4Ref.current;

        if (ov && l1 && l2 && l3 && l4) {
          ov.style.opacity = fold > 0.002 ? '1' : '0';

          const op1 = smoothstep(0.02, 0.18, fold) * (1 - smoothstep(0.28, 0.44, fold)) * 0.85;
          l1.style.opacity = op1.toFixed(4);
          l1.style.transform = `scale(${(stageScale * 1.02).toFixed(4)}) rotate(${stageRot.toFixed(2)}deg)`;

          const t2 = smoothstep(0.24, 0.72, fold);
          const op2 = smoothstep(0.24, 0.4, fold) * (1 - smoothstep(0.56, 0.72, fold));
          l2.style.opacity = op2.toFixed(4);
          l2.style.transform = `scale(${(1.08 - 0.36 * t2).toFixed(4)}) rotate(${(dirSign * -4.2 * t2).toFixed(2)}deg)`;

          const t3 = smoothstep(0.46, 0.9, fold);
          const op3 = smoothstep(0.46, 0.64, fold) * (1 - smoothstep(0.76, 0.9, fold));
          l3.style.opacity = op3.toFixed(4);
          l3.style.transform = `scale(${(1.02 - 0.3 * t3).toFixed(4)}) rotate(${(dirSign * (3.2 - 7.5 * t3)).toFixed(2)}deg)`;

          const t4 = smoothstep(0.68, 1, fold);
          const op4 = smoothstep(0.68, 0.86, fold);
          l4.style.opacity = op4.toFixed(4);
          l4.style.transform = `scale(${(0.84 - 0.18 * t4).toFixed(4)}) rotate(${(dirSign * -8 * t4).toFixed(2)}deg)`;
        }

        if (p >= 1) {
          stage.style.transform = '';
          stage.style.opacity = '';
          stage.style.borderRadius = '';
          if (ov && l1 && l2 && l3 && l4) {
            ov.style.opacity = '0';
            l1.style.opacity = '0';
            l2.style.opacity = '0';
            l3.style.opacity = '0';
            l4.style.opacity = '0';
          }
          ca.active = false;
          setIsTransitioning(false);
        }
      }

      const av = arriveAnimRef.current;
      if (av.active) {
        av.elapsed += Math.min(dt, 0.032);
        const t = Math.min(1, av.elapsed / av.dur);
        // Single monotonic deceleration curve (fast entry matching Scene 02 speed -> silky slow brake at shore, ZERO bounce/reverse)
        const eased = 1 - Math.pow(1 - t, 2.8);
        const val = av.from + (av.to - av.from) * eased;
        arriveValRef.current = val;
        stage.style.setProperty('--pt-arrive', val.toFixed(5));
        stage.style.setProperty('--pt-ship-x', `${(val * -31).toFixed(3)}vw`);
        if (t >= 1) {
          av.active = false;
          arriveValRef.current = av.to;
          stage.style.setProperty('--pt-arrive', String(av.to));
          stage.style.setProperty('--pt-ship-x', `${av.to * -31}vw`);
          setIsTransitioning(false);
        }
      }

      const calm = calmModeRef.current;
      const stiffness = 46;
      const damping = 10.5;
      if (calm) {
        curX = 0;
        curY = 0;
        velX = 0;
        velY = 0;
      } else {
        velX += ((targetX - curX) * stiffness - velX * damping) * dt;
        velY += ((targetY - curY) * stiffness - velY * damping) * dt;
        curX += velX * dt;
        curY += velY * dt;
      }
      if (Number.isNaN(lastMx) || Math.abs(curX - lastMx) > 0.0005) {
        lastMx = curX;
        stage.style.setProperty('--pt-mx', curX.toFixed(4));
      }
      if (Number.isNaN(lastMy) || Math.abs(curY - lastMy) > 0.0005) {
        lastMy = curY;
        stage.style.setProperty('--pt-my', curY.toFixed(4));
      }

      const canPanNow = sceneIdxRef.current === 0 || window.innerWidth <= 920;
      const panGoal = canPanNow ? panTargetRef.current : 0;
      panCurRef.current += (panGoal - panCurRef.current) * Math.min(1, dt * (calm ? 12 : 8.5));
      if (Number.isNaN(lastPan) || Math.abs(panCurRef.current - lastPan) > 0.0005) {
        lastPan = panCurRef.current;
        stage.style.setProperty('--pt-pan', panCurRef.current.toFixed(4));
      }

      if (cursorVisible && cursorDotRef.current && cursorRingRef.current) {
        ringPxX += (mousePxX - ringPxX) * Math.min(1, dt * 13);
        ringPxY += (mousePxY - ringPxY) * Math.min(1, dt * 13);
        cursorDotRef.current.style.transform = `translate3d(${mousePxX.toFixed(1)}px, ${mousePxY.toFixed(1)}px, 0)`;
        cursorRingRef.current.style.transform = `translate3d(${ringPxX.toFixed(1)}px, ${ringPxY.toFixed(1)}px, 0)`;
      }

      if (!reducedMotion && !calm && (sceneIdxRef.current === 0 || sceneIdxRef.current === 1)) {
        for (const r of runners) stepFish(r, dt);
      }

      rafLoop = window.requestAnimationFrame(tick);
    };

    const onPointerMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      targetX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      mousePxX = e.clientX;
      mousePxY = e.clientY;
      if (!cursorVisible) {
        ringPxX = e.clientX;
        ringPxY = e.clientY;
        cursorVisible = true;
        if (cursorRef.current) cursorRef.current.classList.add('is-visible');
      }
      const curEl = cursorRef.current;
      if (curEl) {
        const hit = e.target?.closest?.('[data-cursor], button');
        const mode = hit?.getAttribute?.('data-cursor') || (hit?.tagName === 'BUTTON' ? 'ui' : '');
        curEl.dataset.mode = mode;
      }
    };

    const onPointerDown = (e) => {
      if (e.pointerType !== 'mouse') return;
      if (cursorRef.current) cursorRef.current.classList.add('is-down');
      const canPan = sceneIdxRef.current === 0 || window.innerWidth <= 920;
      if (e.button === 0 && canPan && !e.target?.closest?.('button, [role="button"], .pt-topbar, .pt-scene-nav')) {
        dragRef.current = { active: true, startX: e.clientX, startPan: panTargetRef.current };
      }
    };

    const onPointerDragMove = (e) => {
      const canPan = sceneIdxRef.current === 0 || window.innerWidth <= 920;
      if (e.pointerType === 'mouse' && dragRef.current.active && canPan) {
        const dx = dragRef.current.startX - e.clientX;
        const divisor = window.innerWidth <= 920 ? 240 : 420;
        panTargetRef.current = Math.max(-1, Math.min(1, dragRef.current.startPan + dx / divisor));
      }
    };

    const onPointerUp = () => {
      dragRef.current.active = false;
      if (cursorRef.current) cursorRef.current.classList.remove('is-down');
    };

    const onPointerLeave = () => {
      dragRef.current.active = false;
      cursorVisible = false;
      if (cursorRef.current) {
        cursorRef.current.classList.remove('is-visible', 'is-down');
      }
    };

    const onDeviceOrientation = (e) => {
      if (calmModeRef.current) return;
      if (typeof e.alpha === 'number') {
        if (baseAlphaRef.current === null) baseAlphaRef.current = e.alpha;
        let diff = e.alpha - baseAlphaRef.current;
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;
        if (sceneIdxRef.current === 0) {
          panTargetRef.current = Math.max(-1, Math.min(1, -diff / 55));
        }
      }
      if (typeof e.gamma === 'number' && typeof e.beta === 'number') {
        targetX = Math.max(-1.4, Math.min(1.4, e.gamma / 26));
        targetY = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
      }
    };

    let isTabVisible = !document.hidden;

    const startRaf = () => {
      if (!rafLoop && isTabVisible) {
        lastTs = performance.now();
        rafLoop = window.requestAnimationFrame(tick);
      }
    };

    const stopRaf = () => {
      if (rafLoop) {
        window.cancelAnimationFrame(rafLoop);
        rafLoop = 0;
      }
    };

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) startRaf();
      else stopRaf();
    };

    startRaf();
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointermove', onPointerDragMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });

    const idlePreload = window.setTimeout(() => {
      [
        'c3-mountain-foothill.webp',
        'c3-shore-meadow.webp?v=4',
        'c3-tiny-jetty.webp',
        'c3-build-step-1.webp',
        'c3-timber-frame-1900.webp',
        'c3-salt-eyelevel.webp',
        'c4-courtyard-ground.webp',
        'c3-nha-thanh-1910.webp',
        'c3-tam-quan-1929.webp',
        'c4-lau-cam-left.webp?v=2',
        'c4-lau-cam-right.webp?v=3',
        'c4-hall-left.webp?v=2',
        'c4-hall-right.webp?v=2',
        'c4-censer.webp?v=2',
        'c4-wall-tile.webp?v=2',
        'c4-village-road.webp?v=5',
      ].forEach((img) => {
        const pre = new Image();
        pre.decoding = 'async';
        pre.src = `${ASSET_BASE}/${img}`;
      });
    }, 1600);

    return () => {
      window.clearTimeout(idlePreload);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointermove', onPointerDragMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      stopRaf();
    };
  }, []);

  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return undefined;
    const onNativeWheel = (e) => {
      e.preventDefault();
      if (crumpleAnimRef.current.active || pageTurnAnimRef.current.active || sceneIdxRef.current !== 0) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      panTargetRef.current = Math.max(-1, Math.min(1, panTargetRef.current + delta / 920));
      dismissGuide();
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, [dismissGuide]);

  const handleTouchStart = useCallback((e) => {
    const canPan = sceneIdxRef.current === 0 || window.innerWidth <= 920;
    const x = e.touches?.[0]?.clientX;
    if (typeof x !== 'number' || !canPan) return;
    if (e.target?.closest?.('button, .pt-topbar, .pt-scene-nav')) return;
    dragRef.current = { active: true, startX: x, startPan: panTargetRef.current };
  }, []);

  const handleTouchMove = useCallback((e) => {
    const canPan = sceneIdxRef.current === 0 || window.innerWidth <= 920;
    if (!dragRef.current.active || !canPan) return;
    const x = e.touches?.[0]?.clientX;
    if (typeof x !== 'number') return;
    const dx = dragRef.current.startX - x;
    panTargetRef.current = Math.max(-1, Math.min(1, dragRef.current.startPan + dx / 240));
  }, []);

  const handleTouchEnd = useCallback(() => {
    dragRef.current.active = false;
  }, []);

  const handleShipTap = useCallback(
    (e) => {
      const ship = e.currentTarget;
      pulseClass(ship.querySelector('.pt-ship-rocker'), 'is-rocked');
      pulseClass(ship.querySelector('.pt-ship-ripple'), 'is-active');
      setS2WindKey((k) => k + 1);
      if (ship.classList.contains('pt-fleet-ship--hero')) {
        toggleSceneLight('s2');
        toggleHotspot('hs-ghe-sam');
        markDiscovered('s2-hero');
      } else {
        markDiscovered('s2-escort');
      }
      playSfx('boat', 0.36);
    },
    [playSfx, toggleSceneLight, toggleHotspot, markDiscovered]
  );

  const handleWaterTap = useCallback(
    (e) => {
      if (sceneIdxRef.current !== 0) return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      const id = Date.now() + Math.random();
      setWaterRipples((prev) => [...prev.slice(-4), { id, x, y }]);
      window.setTimeout(() => {
        setWaterRipples((prev) => prev.filter((r) => r.id !== id));
      }, 1150);
      playSfx('fish', 0.24);
      markDiscovered('s1-water');
    },
    [playSfx, markDiscovered]
  );

  const clearEgretTimers = useCallback(() => {
    egretTimersRef.current.forEach((id) => window.clearTimeout(id));
    egretTimersRef.current = [];
  }, []);

  const clearS3EgretTimers = useCallback(() => {
    s3EgretTimersRef.current.forEach((id) => window.clearTimeout(id));
    s3EgretTimersRef.current = [];
  }, []);

  const triggerS3EgretFlight = useCallback(() => {
    if (s3EgretPhaseRef.current !== 'idle' || calmModeRef.current || sceneIdxRef.current !== 2) {
      return;
    }
    clearS3EgretTimers();
    const setPhase = (phase) => {
      s3EgretPhaseRef.current = phase;
      setS3EgretPhase(phase);
    };
    setPhase('prep');
    s3EgretTimersRef.current = [
      window.setTimeout(() => {
        setPhase('takeoff');
        playWingFlaps({ count: 6, interval: 0.25, baseGain: 0.24, fadeOut: true });
      }, 240),
      window.setTimeout(() => setPhase('flyOut'), 960),
      window.setTimeout(() => setPhase('away'), 4560),
      window.setTimeout(() => setPhase('flyIn'), 7560),
      window.setTimeout(() => {
        setPhase('landing');
        playWingFlaps({ count: 3, interval: 0.28, baseGain: 0.12, fadeOut: true });
      }, 11760),
      window.setTimeout(() => setPhase('settle'), 12600),
      window.setTimeout(() => {
        s3EgretTimersRef.current = [];
        setPhase('idle');
      }, 12940),
    ];
  }, [clearS3EgretTimers, playWingFlaps]);

  const triggerEgretFlight = useCallback(() => {
    if (egretPhaseRef.current !== 'idle' || calmModeRef.current || sceneIdxRef.current !== 0) {
      return;
    }
    clearEgretTimers();
    const setPhase = (phase) => {
      egretPhaseRef.current = phase;
      setEgretPhase(phase);
    };
    setPhase('prep');
    egretTimersRef.current = [
      window.setTimeout(() => {
        setPhase('takeoff');
        playWingFlaps({ count: 6, interval: 0.25, baseGain: 0.24, fadeOut: true });
      }, 240),
      window.setTimeout(() => setPhase('flyOut'), 960),
      window.setTimeout(() => setPhase('away'), 4560),
      window.setTimeout(() => setPhase('flyIn'), 7560),
      window.setTimeout(() => {
        setPhase('landing');
        playWingFlaps({ count: 3, interval: 0.28, baseGain: 0.12, fadeOut: true });
      }, 11760),
      window.setTimeout(() => setPhase('settle'), 12600),
      window.setTimeout(() => {
        egretTimersRef.current = [];
        setPhase('idle');
      }, 12940),
    ];
  }, [clearEgretTimers, playWingFlaps]);

  useEffect(() => {
    panTargetRef.current = 0;
    setOpenHotspotId(null);
    if (sceneIdx !== 0) {
      clearEgretTimers();
      egretPhaseRef.current = 'idle';
      setEgretPhase('idle');
      return undefined;
    }
    const imgTakeoff = new Image();
    imgTakeoff.src = `${ASSET_BASE}/c1-egret-takeoff-8f.webp?v=2`;
    const imgFlight = new Image();
    imgFlight.src = `${ASSET_BASE}/c1-egret-flight-6f.webp`;
    return () => {
      clearEgretTimers();
    };
  }, [sceneIdx, clearEgretTimers]);

  useEffect(() => {
    if (sceneIdx !== 2) {
      clearS3EgretTimers();
      s3EgretPhaseRef.current = 'idle';
      setS3EgretPhase('idle');
      return undefined;
    }
    const imgTakeoff = new Image();
    imgTakeoff.src = `${ASSET_BASE}/c1-egret-takeoff-8f.webp?v=2`;
    const imgFlight = new Image();
    imgFlight.src = `${ASSET_BASE}/c1-egret-flight-6f.webp`;
    return () => {
      clearS3EgretTimers();
    };
  }, [sceneIdx, clearS3EgretTimers]);

  useEffect(() => {
    if (calmMode && egretPhaseRef.current !== 'idle') {
      clearEgretTimers();
      egretPhaseRef.current = 'idle';
      setEgretPhase('idle');
    }
    if (calmMode && s3EgretPhaseRef.current !== 'idle') {
      clearS3EgretTimers();
      s3EgretPhaseRef.current = 'idle';
      setS3EgretPhase('idle');
    }
  }, [calmMode, clearEgretTimers, clearS3EgretTimers]);

  const handleIslandTap = useCallback(
    (e) => {
      pulseClass(e.currentTarget, 'is-rustled');
      playSfx('leaf', 0.38);
      triggerEgretFlight();
      toggleHotspot('hs-estuary');
      markDiscovered('s1-island');
    },
    [playSfx, triggerEgretFlight, toggleHotspot, markDiscovered]
  );

  const handleEgretTap = useCallback(
    (e) => {
      e.stopPropagation();
      const island = e.currentTarget.closest('.pt-island');
      if (island) pulseClass(island, 'is-rustled');
      playSfx('leaf', 0.34);
      triggerEgretFlight();
      markDiscovered('s1-egret');
    },
    [playSfx, triggerEgretFlight, markDiscovered]
  );

  const handleHallTap = useCallback(
    (e) => {
      if (e?.currentTarget) pulseClass(e.currentTarget, 'is-tapped');
      playTempleChime();
    },
    [playTempleChime]
  );

  const handleS3BuildStep = useCallback(
    (e) => {
      if (e?.currentTarget) pulseClass(e.currentTarget, 'is-tapped');
      if (s3BuildStep >= S3_BUILD_STEPS.length - 1) {
        return;
      }
      if (s3IsBuilding) return;

      if (calmModeRef.current) {
        setS3PrevStep(s3BuildStep);
        setS3BuildStep(S3_BUILD_STEPS.length - 1);
        playSfx('timber', 0.24);
        return;
      }

      setS3IsBuilding(true);
      const startTod = todRef.current;
      const startTodIdx = Math.max(0, TOD_ORDER.indexOf(startTod));
      setS3StartTod(startTod);

      let step = s3BuildStep;
      const advance = () => {
        if (sceneIdxRef.current !== 2) {
          s3BuildTimerRef.current = 0;
          setS3IsBuilding(false);
          return;
        }
        const next = step + 1;
        setS3PrevStep(step);
        setS3BuildStep(next);

        if (!calmModeRef.current && next === 3) {
          const midTod = TOD_ORDER[(startTodIdx + 1) % TOD_ORDER.length];
          todRef.current = midTod;
          setTod(midTod);
          syncAmbience(2, soundOnRef.current, midTod);
        } else if (!calmModeRef.current && next === S3_BUILD_STEPS.length - 1) {
          const endTod = TOD_ORDER[(startTodIdx + 2) % TOD_ORDER.length];
          todRef.current = endTod;
          setTod(endTod);
          syncAmbience(2, soundOnRef.current, endTod);
          if (endTod === 'night') {
            setLitScenes((prev) => ({ ...prev, s3: true }));
          }
          setS3CelebrateKey((k) => k + 1);
        }

        if (next === S3_BUILD_STEPS.length - 1) {
          playSfx('timber', 0.15);
        } else if (next % 2 === 1) {
          playSfx('timber', 0.18 + next * 0.015);
        }

        step = next;
        if (step < S3_BUILD_STEPS.length - 1) {
          s3BuildTimerRef.current = window.setTimeout(advance, 430);
        } else {
          s3BuildTimerRef.current = 0;
          setS3IsBuilding(false);
        }
      };
      advance();
    },
    [playSfx, s3BuildStep, s3IsBuilding, syncAmbience]
  );

  useEffect(() => {
    if (sceneIdx !== 2 && s3BuildTimerRef.current) {
      window.clearTimeout(s3BuildTimerRef.current);
      s3BuildTimerRef.current = 0;
      setS3IsBuilding(false);
    }
  }, [sceneIdx]);

  const handleS3Reset = useCallback(() => {
    if (s3BuildTimerRef.current) {
      window.clearTimeout(s3BuildTimerRef.current);
      s3BuildTimerRef.current = 0;
    }
    setS3IsBuilding(false);
    playSfx('timber', 0.18);
    setS3PrevStep(0);
    setS3BuildStep(0);
  }, [playSfx]);

  useEffect(() => {
    return () => {
      if (s3BuildTimerRef.current) {
        window.clearTimeout(s3BuildTimerRef.current);
        s3BuildTimerRef.current = 0;
      }
      if (egretTimersRef.current.length) {
        egretTimersRef.current.forEach((id) => window.clearTimeout(id));
        egretTimersRef.current = [];
      }
      if (s3EgretTimersRef.current.length) {
        s3EgretTimersRef.current.forEach((id) => window.clearTimeout(id));
        s3EgretTimersRef.current = [];
      }
    };
  }, []);

  useEffect(() => {
    if (s4TimerRef.current) {
      window.clearTimeout(s4TimerRef.current);
      s4TimerRef.current = 0;
    }
    if (sceneIdx !== 3) {
      setS4Stage(0);
      return undefined;
    }
    if (calmModeRef.current) {
      setS4Stage(1);
      return undefined;
    }
    setS4Stage(0);
    s4TimerRef.current = window.setTimeout(() => {
      s4TimerRef.current = 0;
      setS4Stage(1);
      playPaperPopupSequence();
    }, 850);
    return () => {
      if (s4TimerRef.current) {
        window.clearTimeout(s4TimerRef.current);
        s4TimerRef.current = 0;
      }
    };
  }, [sceneIdx, playPaperPopupSequence]);

  const stopCinema = useCallback(() => {
    if (cinemaTimersRef.current.length) {
      cinemaTimersRef.current.forEach((id) => window.clearTimeout(id));
      cinemaTimersRef.current = [];
    }
    setCinemaPlaying(false);
  }, []);

  const startCinema = useCallback(() => {
    stopCinema();
    if (calmModeRef.current) return;
    setShowGuide(false);
    setCinemaPlaying(true);

    const schedule = (ms, fn) => {
      const id = window.setTimeout(fn, ms);
      cinemaTimersRef.current.push(id);
    };

    // Hồi I (0s): Cảnh 01 Bình minh cửa sông → cò trắng bay lên
    todRef.current = 'day';
    setTod('day');
    syncAmbience(0, soundOnRef.current, 'day');
    if (sceneIdxRef.current !== 0) goScene(0);
    schedule(2600, () => {
      if (sceneIdxRef.current === 0) triggerEgretFlight();
    });

    // Hồi II (8.2s): Lật sang Cảnh 02 Vịnh Gành Rái lúc chiều hoàng hôn + làn gió biển
    schedule(8200, () => {
      goScene(1);
    });
    schedule(9600, () => {
      todRef.current = 'dusk';
      setTod('dusk');
      syncAmbience(1, soundOnRef.current, 'dusk');
      setS2WindKey((k) => k + 1);
      playSfx('boat', 0.3);
    });

    // Hồi III (16.4s): Trượt nối tiếp vào Cảnh 03 Ấp Bà Trao → tự dựng 8 bước nhà sàn từ chiều tới đêm
    schedule(16400, () => {
      goScene(2);
    });
    schedule(18200, () => {
      if (sceneIdxRef.current === 2) {
        setS3PrevStep(0);
        setS3BuildStep(0);
      }
    });
    schedule(18550, () => {
      if (sceneIdxRef.current === 2) handleS3BuildStep();
    });

    // Hồi IV (26.2s): Sang Cảnh 04 Đêm Nhà Lớn Long Sơn → Pop-Up 1910 → 1929 → Thắp 3 nén nhang khói "Bình an"
    schedule(26200, () => {
      todRef.current = 'night';
      setTod('night');
      syncAmbience(3, soundOnRef.current, 'night');
      goScene(3);
    });
    schedule(28600, () => {
      if (sceneIdxRef.current === 3) {
        setAutoIncenseKey((k) => k + 1);
        playTempleChime();
      }
    });

    // Kết thúc cuộn phim êm ái ở 36s
    schedule(36000, () => {
      cinemaTimersRef.current = [];
      setCinemaPlaying(false);
    });
  }, [
    stopCinema,
    goScene,
    syncAmbience,
    soundOnRef,
    triggerEgretFlight,
    playSfx,
    handleS3BuildStep,
    playTempleChime,
  ]);

  useEffect(() => {
    if (calmMode && cinemaPlaying) stopCinema();
  }, [calmMode, cinemaPlaying, stopCinema]);

  useEffect(() => () => stopCinema(), [stopCinema]);

  const handleSelectS4Stage = useCallback(
    (nextStage) => {
      if (s4TimerRef.current) {
        window.clearTimeout(s4TimerRef.current);
        s4TimerRef.current = 0;
      }
      setS4Stage((prev) => {
        if (prev !== nextStage) {
          if (nextStage >= 1) playPaperPopupSequence();
          else playPaperFoldDownSequence();
        }
        return nextStage;
      });
    },
    [playPaperPopupSequence, playPaperFoldDownSequence]
  );

  const beat1 = beats[0];
  const beat2 = beats[1];
  const beat3 = beats[2];
  const beat4 = beats[3];
  if (!beat1 || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={overlayRef}
      className="pt-overlay"
      data-tod={tod}
      data-lenis-prevent
      data-lenis-prevent-wheel
      data-lenis-prevent-touch
      role="dialog"
      aria-modal="true"
      aria-label="Lịch sử Long Sơn — Sân khấu giấy 2D"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="pt-desk-backdrop" aria-hidden="true" />

      <div className="pt-topbar">
        {typeof onClose === 'function' && (
          <button
            type="button"
            className="flp-modal-back-btn"
            onClick={onClose}
            aria-label="Quay lại bài viết"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="11 6 5 12 11 18" />
            </svg>
            <span>Quay lại</span>
          </button>
        )}
        {modeSwitch}
        <button
          ref={soundBtnRef}
          type="button"
          className="pt-sound-btn"
          onClick={toggleSound}
          aria-pressed={soundOn}
          aria-label={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
          title={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
        >
          {soundOn ? (
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="22" y1="9" x2="16" y2="15" />
              <line x1="16" y1="9" x2="22" y2="15" />
            </svg>
          )}
        </button>
        <button
          type="button"
          className={`pt-cinema-btn${cinemaPlaying ? ' is-active' : ''}`}
          onClick={() => (cinemaPlaying ? stopCinema() : startCinema())}
          disabled={calmMode}
          aria-pressed={cinemaPlaying}
          aria-label={cinemaPlaying ? (isEn ? 'Stop story' : 'Dừng kể chuyện') : (isEn ? 'Play 4-act story' : 'Kể sử truyện 4 hồi')}
          title={cinemaPlaying ? (isEn ? 'Stop story' : 'Dừng kể chuyện') : (isEn ? 'Auto-play the 4-act paper story' : 'Tự động trình diễn sử truyện 4 hồi')}
        >
          {cinemaPlaying ? (
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
              <rect x="6" y="6" width="12" height="12" rx="1.5" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
              <polygon points="7 5 19 12 7 19 7 5" />
            </svg>
          )}
          <span>{cinemaPlaying ? (isEn ? 'Stop' : 'Dừng kể') : (isEn ? 'Story' : 'Kể chuyện')}</span>
        </button>
        <button
          ref={calmBtnRef}
          type="button"
          className={`pt-calm-btn${calmMode ? ' is-active' : ''}`}
          onClick={toggleCalmMode}
          aria-pressed={calmMode}
          aria-label={calmMode ? 'Bật lại chuyển động' : 'Xem tĩnh (giảm chuyển động)'}
          title={calmMode ? 'Đang xem tĩnh — bấm để bật lại chuyển động' : 'Xem tĩnh — dừng sóng trôi, bỏ vò giấy, giảm âm nền'}
        >
          {calmMode ? (
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <polygon points="10 8.5 16 12 10 15.5 10 8.5" fill="currentColor" stroke="none" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <line x1="10" y1="9" x2="10" y2="15" />
              <line x1="14" y1="9" x2="14" y2="15" />
            </svg>
          )}
          <span>{calmMode ? 'Chuyển động' : 'Xem tĩnh'}</span>
        </button>
        <button
          type="button"
          className={`pt-help-btn${showGuide ? ' is-active' : ''}`}
          onClick={() => setShowGuide((v) => !v)}
          aria-pressed={showGuide}
          aria-label={isEn ? 'Viewing tips' : 'Gợi ý tương tác'}
          title={isEn ? 'Viewing tips' : 'Gợi ý tương tác'}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5" />
            <path d="M9.6 9.4a2.5 2.5 0 0 1 4.7.9c0 1.6-2.3 2.1-2.3 3.4" />
            <circle cx="12" cy="17.2" r="0.7" fill="currentColor" stroke="none" />
          </svg>
        </button>
      </div>

      <section
        ref={stageRef}
        className="pt-stage"
        data-scene={sceneIdx}
        data-tod={tod}
        data-calm={calmMode ? 'true' : 'false'}
        data-s1-open={s1Open ? 'true' : 'false'}
        data-s2-open={s2Open ? 'true' : 'false'}
        data-timelapse={s3IsBuilding && !calmMode ? 'true' : 'false'}
      >
        <div className="pt-sky-warmth" aria-hidden="true" />
        <div className="pt-stars" aria-hidden="true">
          <div className="pt-milkyway" />
          <svg className="pt-constellation" viewBox="0 0 360 150" fill="none">
            {/* Chòm sao Bắc Đẩu — người đi biển xưa nhìn sao tìm đường về chân núi Nứa */}
            <path
              d="M 28 96 L 88 82 L 142 90 L 194 74 L 246 48 L 308 58 L 288 106 L 194 74"
              stroke="rgba(246, 224, 174, 0.26)"
              strokeWidth="1"
              strokeDasharray="3.5 5"
              strokeLinecap="round"
            />
            {[
              [28, 96, 2.2],
              [88, 82, 1.9],
              [142, 90, 2.0],
              [194, 74, 2.3],
              [246, 48, 2.1],
              [308, 58, 2.5],
              [288, 106, 2.0],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#fff7df" opacity="0.92" />
            ))}
            {/* 4 ngôi sao 4 cánh vẽ tay nhẹ */}
            {[
              [308, 58, 7],
              [76, 36, 5.5],
              [194, 74, 5],
              [340, 118, 4.5],
            ].map(([x, y, s], i) => (
              <path
                key={`sp-${i}`}
                className={`pt-star-glint pt-star-glint--${i + 1}`}
                d={`M ${x} ${y - s} Q ${x} ${y} ${x + s} ${y} Q ${x} ${y} ${x} ${y + s} Q ${x} ${y} ${x - s} ${y} Q ${x} ${y} ${x} ${y - s} Z`}
                fill="#fff6da"
              />
            ))}
          </svg>
          <span className="pt-shooting-star" />
        </div>
        <div className="pt-night-mist" aria-hidden="true" />
        <div className="pt-moon-beam" aria-hidden="true" />
        <div className="pt-sun" aria-hidden="true" />
        <div className="pt-moon" aria-hidden="true" />
        <button
          type="button"
          className="pt-sun-hit"
          data-cursor="touch"
          onClick={() => {
            cycleTod();
            if (sceneIdxRef.current === 1) markDiscovered('s2-tod');
          }}
          aria-label={TOD_LABELS[tod]}
          title={TOD_LABELS[tod]}
        />
        <div className="pt-sun-shafts" aria-hidden="true">
          <span className="pt-shaft pt-shaft--1" />
          <span className="pt-shaft pt-shaft--2" />
          <span className="pt-shaft pt-shaft--3" />
        </div>

        <div className="pt-sky-clouds" aria-hidden="true">
          {DRIFT_CLOUDS.map((c) => (
            <div key={c.id} className={`pt-cloud-drift ${c.mod}`}>
              <img src={`${ASSET_BASE}/${c.img}`} alt="" decoding="async" />
            </div>
          ))}
        </div>

        <div className="pt-layer pt-cloud pt-cloud--sun" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-cloud-2.webp`} alt="" decoding="async" />
        </div>
        <div className="pt-layer pt-cloud pt-cloud--far" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-cloud-3.webp`} alt="" decoding="async" />
        </div>

        <div className="pt-mountain-strip pt-mountain-strip--far" aria-hidden="true">
          <div className="pt-mountain-strip__tile" />
        </div>
        <div className="pt-mountain-strip pt-mountain-strip--near" aria-hidden="true">
          <div className="pt-mountain-strip__tile" />
        </div>
        <div className="pt-horizon-mist" aria-hidden="true" />
        <div className="pt-foothill-mist" aria-hidden="true">
          <span className="pt-foothill-mist__band pt-foothill-mist__band--1" />
          <span className="pt-foothill-mist__band pt-foothill-mist__band--2" />
        </div>
        <div className="pt-estuary-sheen" aria-hidden="true" />
        {sceneIdx < 3 && (
          <div className="pt-water-glint" aria-hidden="true">
            <span className="pt-glint-bar pt-glint-bar--1" />
            <span className="pt-glint-bar pt-glint-bar--2" />
            <span className="pt-glint-bar pt-glint-bar--3" />
            <span className="pt-glint-bar pt-glint-bar--4" />
            <span className="pt-glint-bar pt-glint-bar--5" />
            <span className="pt-glint-bar pt-glint-bar--6" />
            {/* Cột phản chiếu ánh nắng / ánh trăng vỡ lăn tăn trên mặt sông đồng bộ tọa độ Mặt Trời & Mặt Trăng */}
            <div className="pt-orb-reflection">
              <i className="pt-orb-ref__bar pt-orb-ref__bar--1" />
              <i className="pt-orb-ref__bar pt-orb-ref__bar--2" />
              <i className="pt-orb-ref__bar pt-orb-ref__bar--3" />
              <i className="pt-orb-ref__bar pt-orb-ref__bar--4" />
              <i className="pt-orb-ref__bar pt-orb-ref__bar--5" />
              <i className="pt-orb-ref__bar pt-orb-ref__bar--6" />
              <i className="pt-orb-ref__bar pt-orb-ref__bar--7" />
            </div>
          </div>
        )}

        <div className="pt-wing pt-wing--deep-1" aria-hidden="true">
          {FAR_DEEP_1.map((item) => (
            <div key={item.id} className={`pt-layer pt-deep-islet pt-deep-islet--d1 ${item.mod}`}>
              <img src={`${ASSET_BASE}/${item.img}`} alt="" decoding="async" />
            </div>
          ))}
        </div>

        <div className="pt-water-band pt-water-band--deep-1" aria-hidden="true">
          <div className="pt-water-band__crest" />
          <div className="pt-water-band__fill" />
        </div>

        <div className="pt-wing pt-wing--deep-2" aria-hidden="true">
          {FAR_DEEP_2.map((item) => (
            <div key={item.id} className={`pt-layer pt-deep-islet pt-deep-islet--d2 ${item.mod}`}>
              <img src={`${ASSET_BASE}/${item.img}`} alt="" decoding="async" />
            </div>
          ))}
        </div>

        <div className="pt-water-band pt-water-band--deep-2" aria-hidden="true">
          <div className="pt-water-band__crest" />
          <div className="pt-water-band__fill" />
        </div>

        <div className="pt-wing pt-wing--deep-3" aria-hidden="true">
          {FAR_DEEP_3.map((item) => (
            <div
              key={item.id}
              className={`pt-layer pt-deep-islet pt-deep-islet--d3 ${item.reed ? 'pt-deep-reed' : ''} ${item.mod}`}
            >
              <img src={`${ASSET_BASE}/${item.img}`} alt="" decoding="async" />
            </div>
          ))}
        </div>

        <div className="pt-wing pt-wing--far" aria-hidden="true">
          <div className="pt-layer pt-spit-bar pt-spit-bar--far-wl">
            <img src={`${ASSET_BASE}/c1-spit-bar-far.webp?v=2`} alt="" decoding="async" />
          </div>
          <div className="pt-layer pt-spit-bar pt-spit-bar--far-left">
            <img src={`${ASSET_BASE}/c1-spit-bar-far.webp?v=2`} alt="" decoding="async" />
          </div>
          <div className="pt-layer pt-spit-bar pt-spit-bar--far-right">
            <img src={`${ASSET_BASE}/c1-spit-bar-far.webp?v=2`} alt="" decoding="async" />
          </div>
          <div className="pt-layer pt-spit-bar pt-spit-bar--far-wr">
            <img src={`${ASSET_BASE}/c1-spit-bar-far.webp?v=2`} alt="" decoding="async" />
          </div>
          <div className="pt-layer pt-marsh-reed pt-marsh-reed--far-l">
            <img src={`${ASSET_BASE}/c1-reeds-far-l.webp`} alt="" decoding="async" />
          </div>
          <div className="pt-layer pt-marsh-reed pt-marsh-reed--far-r">
            <img src={`${ASSET_BASE}/c1-reeds-far-r.webp`} alt="" decoding="async" />
          </div>
          {FAR_SHORES.map((item) => (
            <div key={item.id} className={`pt-layer pt-far-shore ${item.mod}`}>
              <img src={`${ASSET_BASE}/${item.img}`} alt="" decoding="async" />
            </div>
          ))}
          <div
            className="pt-layer pt-fleet-ship pt-fleet-ship--far-1"
            data-cursor="touch"
            onClick={handleShipTap}
          >
            <span className="pt-ship-ripple pt-ship-ripple--sm" aria-hidden="true" />
            <span className="pt-ship-rocker">
              <img src={`${ASSET_BASE}/c2-escort-far.webp?v=4`} alt="" decoding="async" />
            </span>
          </div>
          <div
            className="pt-layer pt-fleet-ship pt-fleet-ship--far-2"
            data-cursor="touch"
            onClick={handleShipTap}
          >
            <span className="pt-ship-ripple pt-ship-ripple--sm" aria-hidden="true" />
            <span className="pt-ship-rocker">
              <img src={`${ASSET_BASE}/c2-escort-far.webp?v=4`} alt="" decoding="async" />
            </span>
          </div>
        </div>

        <div className="pt-water-band pt-water-band--horizon" aria-hidden="true">
          <div className="pt-water-band__crest" />
          <div className="pt-water-band__fill" />
        </div>

        <div className="pt-wing pt-wing--mid" aria-hidden="true">
          <div className="pt-layer pt-spit-bar pt-spit-bar--mid-wl">
            <img src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
          </div>
          <div className="pt-layer pt-spit-bar pt-spit-bar--mid-left">
            <img src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
          </div>
          <div className="pt-layer pt-spit-bar pt-spit-bar--mid-right">
            <img src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
          </div>
          <div className="pt-layer pt-spit-bar pt-spit-bar--mid-wr">
            <img src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
          </div>
          <div className="pt-layer pt-marsh-reed pt-marsh-reed--mid-l1">
            <img src={`${ASSET_BASE}/c1-reeds-mid-l.webp`} alt="" decoding="async" />
          </div>
          <div className="pt-layer pt-marsh-reed pt-marsh-reed--mid-l2">
            <img src={`${ASSET_BASE}/c1-reeds-mid-r.webp`} alt="" decoding="async" />
          </div>
          <div className="pt-layer pt-marsh-reed pt-marsh-reed--mid-r1">
            <img src={`${ASSET_BASE}/c1-reeds-mid-r.webp`} alt="" decoding="async" />
          </div>
          <div className="pt-layer pt-marsh-reed pt-marsh-reed--mid-r2">
            <img src={`${ASSET_BASE}/c1-reeds-mid-l.webp`} alt="" decoding="async" />
          </div>
          {MID_ISLETS.map((item) => (
            <div key={item.id} className={`pt-layer pt-mid-islet ${item.mod}`}>
              <img src={`${ASSET_BASE}/${item.img}`} alt="" decoding="async" />
            </div>
          ))}
          <div
            className="pt-layer pt-fleet-ship pt-fleet-ship--mid-1"
            data-cursor="touch"
            onClick={handleShipTap}
          >
            <span className="pt-ship-ripple" aria-hidden="true" />
            <span className="pt-ship-rocker">
              <span className="pt-ship-lantern pt-ship-lantern--sm" aria-hidden="true" />
              <img src={`${ASSET_BASE}/c2-escort-mid.webp?v=4`} alt="" decoding="async" />
            </span>
          </div>
          <div
            className="pt-layer pt-fleet-ship pt-fleet-ship--mid-2"
            data-cursor="touch"
            onClick={handleShipTap}
          >
            <span className="pt-ship-ripple" aria-hidden="true" />
            <span className="pt-ship-rocker">
              <span className="pt-ship-lantern pt-ship-lantern--sm" aria-hidden="true" />
              <img src={`${ASSET_BASE}/c2-escort-mid.webp?v=4`} alt="" decoding="async" />
            </span>
          </div>
        </div>

        <div className="pt-water-band pt-water-band--back" aria-hidden="true">
          <div className="pt-water-band__crest" />
          <div className="pt-water-band__fill" />
        </div>

        <div ref={farFishAnchorRef} className="pt-layer pt-fish-slot pt-fish-slot--far" aria-hidden="true">
          <span ref={farSplashLaunchRef} className="pt-fish-ripple pt-fish-ripple--far" />
          <span ref={farSplashLandRef} className="pt-fish-ripple pt-fish-ripple--far" />
          <img ref={farFishImgRef} src={`${ASSET_BASE}/c1-fish-far.webp`} alt="" decoding="async" />
        </div>

        <div className="pt-wing pt-wing--hero" aria-hidden="true">
          <div className="pt-layer pt-side-islet pt-side-islet--left">
            <img src={`${ASSET_BASE}/c1-islet-twin-mid.webp?v=2`} alt="" decoding="async" />
          </div>
          <div className="pt-layer pt-side-islet pt-side-islet--right">
            <img src={`${ASSET_BASE}/c1-islet-twin-mid.webp?v=2`} alt="" decoding="async" />
          </div>
          <div className="pt-island" data-cursor="touch" onClick={handleIslandTap}>
            <div className="pt-island-spit pt-island-spit--left">
              <img src={`${ASSET_BASE}/c1-spit-left.webp`} alt="" decoding="async" />
            </div>
            <div className="pt-island-spit pt-island-spit--right">
              <img src={`${ASSET_BASE}/c1-spit-right.webp`} alt="" decoding="async" />
            </div>
            <div className="pt-islet-mound-back">
              <img src={`${ASSET_BASE}/c1-islet-mound.webp?v=3`} alt="" decoding="async" />
            </div>
            <div className="pt-island-tree pt-island-tree--left">
              <img src={`${ASSET_BASE}/c1-mangrove-b.webp`} alt="" decoding="async" />
            </div>
            <div className="pt-island-tree pt-island-tree--right">
              <img src={`${ASSET_BASE}/c1-mangrove-a.webp`} alt="" decoding="async" />
            </div>
            <div className="pt-islet-mound">
              <img src={`${ASSET_BASE}/c1-islet-mound.webp?v=3`} alt="" decoding="async" />
            </div>
            <div className="pt-island-moss-ferns" aria-hidden="true">
              <img src={`${ASSET_BASE}/c1-moss-ferns.webp?v=4`} alt="" decoding="async" />
            </div>
            <img
              className="pt-island-nipa"
              src={`${ASSET_BASE}/c1-nipa-palms-fg.webp`}
              alt=""
              aria-hidden="true"
              decoding="async"
            />
            <div
              className="pt-island-egret"
              data-phase={egretPhase}
              data-cursor="touch"
              onClick={handleEgretTap}
              aria-hidden="true"
            >
              <img
                className="pt-island-egret__perched"
                src={`${ASSET_BASE}/c1-egret-perched.webp?v=3`}
                alt=""
                decoding="async"
              />
              <span className="pt-island-egret__takeoff" aria-hidden="true" />
              <span className="pt-island-egret__flight" aria-hidden="true" />
            </div>
          </div>

          <div
            className={`pt-layer pt-fleet-ship pt-fleet-ship--hero${litScenes.s2 ? ' is-lit' : ''}`}
            data-cursor="touch"
            onClick={handleShipTap}
          >
            <span className="pt-ship-wake" aria-hidden="true" />
            <span className="pt-ship-ripple pt-ship-ripple--lg" aria-hidden="true" />
            <span className="pt-ship-reflection" aria-hidden="true" />
            <span className="pt-ship-rocker">
              <span className="pt-ship-lantern" aria-hidden="true" />
              <img src={`${ASSET_BASE}/c2-ghe-sam.webp?v=7`} alt="" decoding="async" />
            </span>
            <span className="pt-bow-wake" aria-hidden="true" />
          </div>
        </div>

        <div className="pt-s2-shoals pt-s2-shoals--mid" aria-hidden="true">
          <div className="pt-s2-shoal pt-s2-shoal--m1">
            <img className="pt-s2-shoal__reed" src={`${ASSET_BASE}/c1-reeds-mid-l.webp`} alt="" decoding="async" />
            <img className="pt-s2-shoal__bank" src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
          </div>
          <div className="pt-s2-shoal pt-s2-shoal--m2">
            <img className="pt-s2-shoal__reed pt-s2-shoal__reed--r" src={`${ASSET_BASE}/c1-reeds-mid-r.webp`} alt="" decoding="async" />
            <img className="pt-s2-shoal__bank" src={`${ASSET_BASE}/c1-islet-mound.webp?v=3`} alt="" decoding="async" />
          </div>
          <div className="pt-s2-shoal pt-s2-shoal--m3">
            <img className="pt-s2-shoal__bank" src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
          </div>
        </div>

        <div className="pt-water-band pt-water-band--mid" aria-hidden="true">
          <div className="pt-water-band__crest" />
          <div className="pt-water-band__fill" />
        </div>

        <div className="pt-s2-shoals pt-s2-shoals--front" aria-hidden="true">
          <div className="pt-s2-shoal pt-s2-shoal--f1">
            <img className="pt-s2-shoal__bank" src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
          </div>
          <div className="pt-s2-shoal pt-s2-shoal--f2">
            <img className="pt-s2-shoal__reed" src={`${ASSET_BASE}/c1-reeds-mid-r.webp`} alt="" decoding="async" />
            <img className="pt-s2-shoal__bank" src={`${ASSET_BASE}/c1-islet-mound.webp?v=3`} alt="" decoding="async" />
          </div>
          <div className="pt-s2-shoal pt-s2-shoal--f3">
            <img className="pt-s2-shoal__bank" src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
          </div>
        </div>

        <div className="pt-layer pt-midbank pt-midbank--left" aria-hidden="true">
          <img className="pt-midbank__earth" src={`${ASSET_BASE}/c1-mudbank.webp`} alt="" decoding="async" />
          <img className="pt-midbank__rocks" src={`${ASSET_BASE}/c1-rocks.webp`} alt="" decoding="async" />
        </div>

        <div ref={nearFishAnchorRef} className="pt-layer pt-fish-slot pt-fish-slot--near" aria-hidden="true">
          <span ref={nearSplashLaunchRef} className="pt-fish-ripple" />
          <span ref={nearSplashLandRef} className="pt-fish-ripple" />
          <img ref={nearFishImgRef} src={`${ASSET_BASE}/c1-fish.webp`} alt="" decoding="async" />
        </div>

        <div className="pt-flock" aria-hidden="true">
          {EGRET_FLOCK.map((id) => (
            <div key={id} className={`pt-egret-track pt-egret-track--${id}`}>
              <div className="pt-egret-bob">
                <div className="pt-egret-sprite" />
              </div>
            </div>
          ))}
        </div>

        <div className="pt-water-band pt-water-band--front" aria-hidden="true">
          <div className="pt-water-band__crest" />
          <div className="pt-water-band__fill" />
        </div>

        <div className="pt-s2-fg-pass" aria-hidden="true">
          <div className="pt-s2-pass pt-s2-pass--grand-tree">
            <img className="pt-s2-el pt-s2-el--grand-tree" src={`${ASSET_BASE}/c1-fg-tree-left.webp`} alt="" decoding="async" />
          </div>
        </div>

        <div className="pt-ambient-life" aria-hidden="true">
          {BUTTERFLIES.map((bf) => (
            <div key={bf.id} className={`pt-butterfly ${bf.mod}`}>
              <svg viewBox="0 0 36 28" width="100%" height="100%" fill="none">
                <g className="pt-bf-wing pt-bf-wing--l">
                  <path d="M18 15 C11 2, 1 3, 2 12 C3 19, 12 19, 18 15 Z" fill={bf.color} stroke={bf.edge} strokeWidth="0.9" />
                  <path d="M18 16 C12 16, 6 20, 8 25 C11 27, 16 23, 18 16 Z" fill={bf.color} stroke={bf.edge} strokeWidth="0.8" opacity="0.9" />
                </g>
                <g className="pt-bf-wing pt-bf-wing--r">
                  <path d="M18 15 C25 2, 35 3, 34 12 C33 19, 24 19, 18 15 Z" fill={bf.color} stroke={bf.edge} strokeWidth="0.9" />
                  <path d="M18 16 C24 16, 30 20, 28 25 C25 27, 20 23, 18 16 Z" fill={bf.color} stroke={bf.edge} strokeWidth="0.8" opacity="0.9" />
                </g>
                <line x1="18" y1="10" x2="18" y2="21" stroke="#5b4c3b" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </div>
          ))}
          {FALLING_LEAVES.map((lf) => (
            <div key={lf.id} className={`pt-leaf ${lf.mod}`}>
              <svg viewBox="0 0 22 12" width="100%" height="100%" fill="none">
                <path d="M1 6 C5 1, 15 1, 21 6 C15 11, 5 11, 1 6 Z" fill={lf.color} stroke="rgba(48,44,32,0.28)" strokeWidth="0.7" />
                <line x1="2" y1="6" x2="20" y2="6" stroke="rgba(245,239,225,0.45)" strokeWidth="0.7" />
              </svg>
            </div>
          ))}
        </div>

        {sceneIdx === 2 && s3CelebrateKey > 0 && !calmMode && (
          <div key={`cel-${s3CelebrateKey}`} className="pt-s3-celebrate-flock" aria-hidden="true">
            <div className="pt-s3-celebrate-bird pt-s3-celebrate-bird--1">
              <div className="pt-egret-sprite" />
            </div>
            <div className="pt-s3-celebrate-bird pt-s3-celebrate-bird--2">
              <div className="pt-egret-sprite" />
            </div>
            <div className="pt-s3-celebrate-bird pt-s3-celebrate-bird--3">
              <div className="pt-egret-sprite" />
            </div>
          </div>
        )}

        {sceneIdx === 0 && (
          <div
            className="pt-s1-water-hit"
            aria-hidden="true"
            onClick={handleWaterTap}
          >
            {waterRipples.map((r) => (
              <span
                key={r.id}
                className="pt-water-tap-ripple"
                style={{ left: `${r.x.toFixed(1)}%`, top: `${r.y.toFixed(1)}%` }}
                aria-hidden="true"
              />
            ))}
          </div>
        )}

        {sceneIdx === 1 && !calmMode && (
          <div className="pt-s2-gulls" aria-hidden="true">
            {SEA_GULLS.map((id) => (
              <svg key={id} className={`pt-s2-gull pt-s2-gull--${id}`} viewBox="0 0 36 16" fill="none">
                <path
                  d="M 2 11 Q 10 2, 18 9 Q 26 2, 34 11"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ))}
          </div>
        )}

        {sceneIdx === 1 && s2WindKey > 0 && !calmMode && (
          <svg key={`wind-${s2WindKey}`} className="pt-s2-wind-gust" viewBox="0 0 900 220" fill="none" aria-hidden="true">
            <path className="pt-wind-line pt-wind-line--1" pathLength="100" d="M 40 72 C 210 56, 420 88, 680 62 C 760 54, 820 42, 856 30" />
            <path className="pt-wind-line pt-wind-line--2" pathLength="100" d="M 110 124 C 310 108, 520 140, 790 112" />
            <path className="pt-wind-line pt-wind-line--3" pathLength="100" d="M 70 168 C 250 158, 440 182, 690 160" />
          </svg>
        )}

        <SceneSettlement
          active={sceneIdx === 2}
          buildStep={s3BuildStep}
          prevStep={s3PrevStep}
          isBuilding={s3IsBuilding}
          isLit={litScenes.s3}
          egretPhase={s3EgretPhase}
          onEgretTap={() => {
            playSfx('leaf', 0.28);
            triggerS3EgretFlight();
            markDiscovered('s3-egret');
          }}
          onBuildStep={(e) => {
            markDiscovered('s3-house');
            handleS3BuildStep(e);
          }}
          onToggleLight={() => {
            toggleSceneLight('s3');
            toggleHotspot('hs-stilt');
            markDiscovered('s3-house');
          }}
          onSaltTap={() => {
            playSfx('leaf', 0.22);
            toggleHotspot('hs-salt');
            markDiscovered('s3-salt');
          }}
        />

        <SceneNhaLon
          active={sceneIdx === 3}
          stageIdx={s4Stage}
          isLit={litScenes.s4}
          autoIncenseKey={autoIncenseKey}
          onHallTap={(e) => {
            toggleSceneLight('s4');
            toggleHotspot('hs-nha-lon');
            handleHallTap(e);
            markDiscovered('s4-hall');
          }}
          onCenserTap={() => {
            playTempleChime();
            markDiscovered('s4-censer');
          }}
          onBlossomTap={() => {
            playSfx('leaf', 0.34);
            markDiscovered('s4-blossom');
          }}
          onVillagersTap={() => {
            playSfx('leaf', 0.24);
            toggleHotspot('hs-ong-tran');
            markDiscovered('s4-hall');
          }}
        />

        <div className="pt-fg-frame" aria-hidden="true">
          <div className="pt-fg-side pt-fg-side--left">
            <div className="pt-layer pt-fg-tree pt-fg-tree--left">
              <img src={`${ASSET_BASE}/c1-fg-tree-left.webp`} alt="" decoding="async" />
            </div>
            <div className="pt-layer pt-reeds pt-reeds--left">
              <img src={`${ASSET_BASE}/c1-reeds-left.webp`} alt="" decoding="async" />
            </div>
          </div>

          <div className="pt-fg-side pt-fg-side--right">
            <div className="pt-layer pt-fg-tree pt-fg-tree--right">
              <img src={`${ASSET_BASE}/c1-fg-tree-right.webp`} alt="" decoding="async" />
            </div>
            <div className="pt-layer pt-fg-rocks pt-fg-rocks--right">
              <img src={`${ASSET_BASE}/c1-rocks.webp`} alt="" decoding="async" />
            </div>
            <div className="pt-layer pt-reeds pt-reeds--right">
              <img src={`${ASSET_BASE}/c1-reeds-right.webp`} alt="" decoding="async" />
            </div>
          </div>
        </div>

        <article className={`pt-copy ${sceneIdx === 0 ? 'is-active' : 'is-past'}`} aria-live="polite">
          <span className="pt-era">
            <span className="pt-era-dot" aria-hidden="true" />
            <span>{beat1.num} · {viText(beat1.era)}</span>
            <span className="pt-meta-rule" aria-hidden="true" />
          </span>
          <h2 className="pt-title">{viHeading(beat1.title)}</h2>
          <p className="pt-caption">{viText(beat1.caption)}</p>
          <div className="pt-copy-rule" aria-hidden="true" />
        </article>

        {beat2 && (
          <article className={`pt-copy ${sceneIdx === 1 ? 'is-active' : sceneIdx > 1 ? 'is-past' : 'is-next'}`} aria-live="polite">
            <span className="pt-era">
              <span className="pt-era-dot" aria-hidden="true" />
              <span>{beat2.num} · {viText(beat2.era)}</span>
              <span className="pt-meta-rule" aria-hidden="true" />
            </span>
            <h2 className="pt-title">{viHeading(beat2.title)}</h2>
            <p className="pt-caption">{viText(beat2.caption)}</p>
            <div className="pt-copy-rule" aria-hidden="true" />
          </article>
        )}

        {beat3 && (
          <article className={`pt-copy ${sceneIdx === 2 ? 'is-active' : sceneIdx > 2 ? 'is-past' : 'is-next'}`} aria-live="polite">
            <span className="pt-era">
              <span className="pt-era-dot" aria-hidden="true" />
              <span>{beat3.num} · {viText(beat3.era)}</span>
              <span className="pt-meta-rule" aria-hidden="true" />
            </span>
            <h2 className="pt-title">{viHeading(beat3.title)}</h2>
            <p className="pt-caption">{viText(beat3.caption)}</p>
            <div className="pt-s3-progress" aria-live="polite">
              <p className="pt-s3-build-note">
                <span>
                  {s3BuildStep >= S3_BUILD_STEPS.length - 1
                    ? 'Ngôi nhà sàn đầu tiên đã sáng bếp lửa'
                    : s3IsBuilding
                      ? s3StartTod === 'day'
                        ? 'Từ sáng tới chiều… rồi tối lửa tắt đèn'
                        : s3StartTod === 'dusk'
                          ? 'Qua đêm đèn dầu… đón bình minh mái mới'
                          : 'Từ đêm tới sáng… chiều xuống nhà vừa xong'
                      : 'Chạm vào móng nhà để góp sức dựng nhà cùng bà con'}
                </span>
                {s3BuildStep >= S3_BUILD_STEPS.length - 1 && (
                  <>
                    <span className="pt-s3-build-sep" aria-hidden="true">·</span>
                    <button
                      type="button"
                      className="pt-s3-build-action"
                      onClick={handleS3Reset}
                    >
                      ↺ Dựng lại
                    </button>
                  </>
                )}
              </p>
            </div>
          </article>
        )}

        {beat4 && (
          <article className={`pt-copy ${sceneIdx === 3 ? 'is-active' : 'is-next'}`} aria-live="polite">
            <span className="pt-era">
              <span className="pt-era-dot" aria-hidden="true" />
              <span>{beat4.num} · {viText(beat4.era)}</span>
              <span className="pt-meta-rule" aria-hidden="true" />
            </span>
            <h2 className="pt-title">{viHeading(beat4.title)}</h2>
            <p className="pt-caption">{viText(beat4.caption)}</p>
            <div className="pt-s4-timeline">
              <div className="pt-s4-milestones" role="tablist" aria-label="Giai đoạn xây dựng Nhà Lớn Long Sơn">
                {NHALON_STAGES.map((st, idx) => (
                  <span key={st.id} className="pt-s4-ms-wrap">
                    {idx > 0 && <span className="pt-s4-ms-slash" aria-hidden="true">/</span>}
                    <button
                      type="button"
                      role="tab"
                      aria-selected={s4Stage === st.id}
                      className={`pt-s4-ms-btn${s4Stage === st.id ? ' is-active' : ''}`}
                      onClick={() => handleSelectS4Stage(st.id)}
                      title={st.note}
                    >
                      {st.year}
                    </button>
                  </span>
                ))}
              </div>
              <p className="pt-s4-stage-note">{NHALON_STAGES[s4Stage]?.note}</p>
            </div>
          </article>
        )}

        <div className="pt-corner-label" aria-hidden="true">
          <span className="pt-meta-rule" />
          <span>Long Sơn xưa</span>
        </div>

        <div key={`stamp-${sceneIdx}`} className="pt-chapter-stamp" aria-hidden="true">
          <span>
            {['HỒI I', 'HỒI II', 'HỒI III', 'HỒI IV'][sceneIdx] || 'HỒI I'} · {viText(beats[sceneIdx]?.era || '')}
          </span>
        </div>

        <div className="pt-bottom-plate" aria-hidden="true">
          <span className="pt-plate-line" />
          <span>{SCENE_PLATES[sceneIdx] || SCENE_PLATES[0]}</span>
          {SCENE_DISCOVERY_KEYS[sceneIdx] && (
            <span
              className="pt-discovery-dots"
              title={
                isEn
                  ? `Discovered ${SCENE_DISCOVERY_KEYS[sceneIdx].filter((k) => discovered.has(k)).length}/${SCENE_DISCOVERY_KEYS[sceneIdx].length} moments`
                  : `Đã khám phá ${SCENE_DISCOVERY_KEYS[sceneIdx].filter((k) => discovered.has(k)).length}/${SCENE_DISCOVERY_KEYS[sceneIdx].length} dấu ấn`
              }
            >
              {SCENE_DISCOVERY_KEYS[sceneIdx].map((k) => (
                <i key={k} className={`pt-discovery-dot${discovered.has(k) ? ' is-found' : ''}`} />
              ))}
            </span>
          )}
          <span className="pt-plate-line" />
        </div>

        <div className="pt-moon-path" aria-hidden="true" />

        <div className="pt-dusk-motes" aria-hidden="true">
          {DUSK_MOTES.map((id) => (
            <span key={id} className={`pt-dusk-mote pt-dusk-mote--${id}`} />
          ))}
        </div>

        <div className="pt-fireflies" aria-hidden="true">
          {FIREFLIES.map((id) => (
            <span key={id} className={`pt-firefly pt-firefly--${id}`} />
          ))}
        </div>

        <div className="pt-tod-wash" aria-hidden="true" />
        <div className="pt-lightbox-lamp" aria-hidden="true" />
        <div className="pt-lightbox-frame" aria-hidden="true" />
        <div className="pt-proscenium-frame" aria-hidden="true">
          <span className="pt-pf-corner pt-pf-corner--tl" />
          <span className="pt-pf-corner pt-pf-corner--tr" />
          <span className="pt-pf-corner pt-pf-corner--bl" />
          <span className="pt-pf-corner pt-pf-corner--br" />
        </div>
        <div className="pt-grain" aria-hidden="true" />
      </section>

      <div ref={pageTurnRef} className="pt-page-turn" aria-hidden="true" />

      <div ref={crumpleOverlayRef} className="pt-crumple-overlay" aria-hidden="true">
        <img
          ref={hd1Ref}
          src={`${ASSET_BASE}/crumple-hd-1.webp`}
          alt=""
          decoding="sync"
          className="pt-crumple-hd pt-crumple-hd--1"
        />
        <img
          ref={hd2Ref}
          src={`${ASSET_BASE}/crumple-hd-2.webp`}
          alt=""
          decoding="sync"
          className="pt-crumple-hd pt-crumple-hd--2"
        />
        <img
          ref={hd3Ref}
          src={`${ASSET_BASE}/crumple-hd-3.webp`}
          alt=""
          decoding="sync"
          className="pt-crumple-hd pt-crumple-hd--3"
        />
        <img
          ref={hd4Ref}
          src={`${ASSET_BASE}/crumple-hd-4.webp`}
          alt=""
          decoding="sync"
          className="pt-crumple-hd pt-crumple-hd--4"
        />
      </div>

      {openHotspot && (
        <aside
          className="pt-hotspot-card"
          data-variant="marginalia"
          role="dialog"
          aria-label={openHotspot.label}
        >
          <div className="pt-hotspot-card__head">
            <span className="pt-hotspot-card__era">{viText(openHotspot.era)}</span>
            <button
              type="button"
              className="pt-hotspot-card__close"
              onClick={() => setOpenHotspotId(null)}
              aria-label={isEn ? 'Close note' : 'Đóng ghi chú'}
            >
              ×
            </button>
          </div>
          <h3 className="pt-hotspot-card__title">{viHeading(openHotspot.label)}</h3>
          <p className="pt-hotspot-card__detail">{viText(openHotspot.detail)}</p>
        </aside>
      )}

      <nav ref={navRef} className="pt-scene-nav" aria-label="Chuyển cảnh lịch sử">
        <button
          type="button"
          className="pt-scene-btn"
          onClick={() => {
            stopCinema();
            goScene((c) => c - 1);
          }}
          disabled={sceneIdx === 0 || isTransitioning}
          aria-label="Cảnh trước"
          title="Cảnh trước"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="11 6 5 12 11 18" />
          </svg>
        </button>

        <div className="pt-scene-dots" role="tablist" aria-label="Mốc thời gian">
          {beats.map((b, idx) => (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={sceneIdx === idx}
              className={`pt-scene-dot ${sceneIdx === idx ? 'is-active' : ''}`}
              onClick={() => {
                stopCinema();
                goScene(idx);
              }}
              disabled={isTransitioning}
              aria-label={`${b.num} · ${b.era}`}
            >
              {b.num}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="pt-scene-btn pt-scene-btn--next"
          onClick={() => {
            stopCinema();
            goScene((c) => c + 1);
          }}
          disabled={sceneIdx >= totalScenes - 1 || isTransitioning}
          aria-label="Cảnh tiếp theo"
          title="Cảnh tiếp theo"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="13 6 19 12 13 18" />
          </svg>
        </button>
      </nav>

      {showGuide && isStageReady && (
        <div
          className="pt-guide"
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Interaction guide' : 'Gợi ý khám phá'}
          onClick={dismissGuide}
        >
          {/* Bản máy tính: chỉ thẳng từng nút bằng mũi tên nét đứt trên nền scrim tối ấm */}
          <div className="pt-guide__desktop">
            {guideAnchors && (
              <>
                <svg className="pt-guide__wires" aria-hidden="true">
                  {/* Mũi tên chỉ nút Xem tĩnh */}
                  <path
                    d={`M ${guideAnchors.textX - 10} ${guideAnchors.calmY + 4} C ${guideAnchors.cx + 56} ${guideAnchors.calmY + 8}, ${guideAnchors.cx + 12} ${guideAnchors.cy + 16}, ${guideAnchors.cx} ${guideAnchors.cy}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeDasharray="4.5 5"
                  />
                  <path
                    d={`M ${guideAnchors.cx - 6} ${guideAnchors.cy + 8} L ${guideAnchors.cx} ${guideAnchors.cy} L ${guideAnchors.cx + 7} ${guideAnchors.cy + 6}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Mũi tên chỉ nút Âm thanh */}
                  <path
                    d={`M ${guideAnchors.textX - 10} ${guideAnchors.soundY + 4} C ${guideAnchors.sx + 74} ${guideAnchors.soundY + 10}, ${guideAnchors.sx + 10} ${guideAnchors.sy + 44}, ${guideAnchors.sx} ${guideAnchors.sy}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeDasharray="4.5 5"
                  />
                  <path
                    d={`M ${guideAnchors.sx - 6} ${guideAnchors.sy + 8} L ${guideAnchors.sx} ${guideAnchors.sy} L ${guideAnchors.sx + 7} ${guideAnchors.sy + 6}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Mũi tên chỉ thanh chuyển cảnh ← 01 02 03 04 → */}
                  <path
                    d={`M ${guideAnchors.navX + 86} ${guideAnchors.navY - 34} C ${guideAnchors.navX + 58} ${guideAnchors.navY - 2}, ${guideAnchors.navX + 28} ${guideAnchors.navY + 2}, ${guideAnchors.navX + 2} ${guideAnchors.navY}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeDasharray="4.5 5"
                  />
                  <path
                    d={`M ${guideAnchors.navX + 10} ${guideAnchors.navY - 6} L ${guideAnchors.navX + 1} ${guideAnchors.navY} L ${guideAnchors.navX + 10} ${guideAnchors.navY + 6}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Mũi tên chỉ thẳng Mặt trời / Mặt trăng theo vị trí thật */}
                  <path
                    d={`M ${guideAnchors.orbX + 90} ${guideAnchors.orbY + 26} C ${guideAnchors.orbX + 54} ${guideAnchors.orbY + 34}, ${guideAnchors.orbX + 26} ${guideAnchors.orbY + 14}, ${guideAnchors.orbX} ${guideAnchors.orbY}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeDasharray="4.5 5"
                  />
                  <path
                    d={`M ${guideAnchors.orbX + 10} ${guideAnchors.orbY - 5} L ${guideAnchors.orbX} ${guideAnchors.orbY} L ${guideAnchors.orbX + 8} ${guideAnchors.orbY + 8}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>

                <p
                  className="pt-guide__note pt-guide__note--pinned"
                  style={{ left: guideAnchors.textX, top: guideAnchors.calmY - 10 }}
                >
                  {isEn ? 'Pause motion for calmer eyes' : 'Bật Xem tĩnh nếu muốn nhẹ mắt'}
                </p>

                <p
                  className="pt-guide__note pt-guide__note--pinned"
                  style={{ left: guideAnchors.textX, top: guideAnchors.soundY - 10 }}
                >
                  {isEn ? 'Turn on river ambience' : 'Bật tiếng sông nước'}
                </p>

                <p
                  className="pt-guide__note pt-guide__note--pinned"
                  style={{ left: guideAnchors.navX + 92, top: guideAnchors.navY - 52 }}
                >
                  {isEn ? 'Tap arrows or numbers to change scenes' : 'Bấm mũi tên hoặc chọn số để chuyển cảnh'}
                </p>

                <p
                  className="pt-guide__note pt-guide__note--pinned"
                  style={{
                    left: Math.min(window.innerWidth - 230, guideAnchors.orbX + 96),
                    top: guideAnchors.orbY + 14,
                  }}
                >
                  {isEn
                    ? tod === 'night'
                      ? 'Tap the moon to shift day, dusk, and night'
                      : 'Tap the sun to shift day, dusk, and night'
                    : tod === 'night'
                      ? 'Chạm mặt trăng để đổi sáng, chiều, đêm'
                      : 'Chạm mặt trời để đổi sáng, chiều, đêm'}
                </p>
              </>
            )}

            <div className="pt-guide__item pt-guide__item--explore">
              <p className="pt-guide__note pt-guide__note--center">
                {isEn
                  ? 'Many quiet details around the scene respond — try tapping around'
                  : 'Quanh cảnh còn nhiều chi tiết thú vị, bạn cứ chạm thử nhé'}
              </p>
              <svg className="pt-guide__arrow pt-guide__arrow--explore" viewBox="0 0 92 78" fill="none" aria-hidden="true">
                <path
                  d="M 42 6 C 58 28, 52 54, 24 70"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeDasharray="4.5 5"
                />
                <path d="M 33 71 L 22.5 71 L 27.5 61" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            {sceneIdx === 0 && (
              <div className="pt-guide__item pt-guide__item--pan">
                <svg className="pt-guide__arrow pt-guide__arrow--pan" viewBox="0 0 210 30" fill="none" aria-hidden="true">
                  <path
                    d="M 14 17 Q 105 6, 196 17"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeDasharray="4.5 5"
                  />
                  <path d="M 22 10.5 L 12 17.5 L 22.5 23" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M 188 10.5 L 198 17.5 L 187.5 23" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <p className="pt-guide__note pt-guide__note--pan">
                  {isEn
                    ? 'Scroll or drag sideways to look wider'
                    : 'Cuộn chuột hoặc kéo ngang để ngắm rộng hai bên bờ'}
                </p>
              </div>
            )}

            <button type="button" className="pt-guide__dismiss" onClick={dismissGuide}>
              {isEn ? 'Tap anywhere to start' : 'Chạm bất kỳ đâu để bắt đầu'}
            </button>
          </div>

          {/* Bản điện thoại: 1 thẻ giấy gọn gàng ở giữa, tránh chồng chéo mũi tên */}
          <div className="pt-guide__mobile-card" onClick={(e) => e.stopPropagation()}>
            <span className="pt-guide__mobile-kicker">{isEn ? 'Quick tips' : 'Mẹo ngắm cảnh'}</span>
            <ul className="pt-guide__mobile-list">
              <li>
                <strong>{isEn ? 'Switch scenes:' : 'Chuyển cảnh:'}</strong>{' '}
                {isEn ? 'Tap the arrows or numbers at the bottom.' : 'Bấm mũi tên hoặc chọn số 01–04 bên dưới.'}
              </li>
              <li>
                <strong>{isEn ? 'Look wider:' : 'Ngắm rộng:'}</strong>{' '}
                {isEn ? 'Swipe sideways in Scene 01 to pan the riverbanks.' : 'Vuốt ngang ở Cảnh 01 để lia hai bên bờ sông.'}
              </li>
              <li>
                <strong>{isEn ? 'Touch & discover:' : 'Chạm khám phá:'}</strong>{' '}
                {isEn ? 'Tap the sun to change time of day, and try tapping objects around the scene.' : 'Chạm mặt trời đổi sáng tối, và thử chạm vào cò, thuyền hay nhà sàn.'}
              </li>
              <li>
                <strong>{isEn ? 'Sound & Calm view:' : 'Âm thanh & Xem tĩnh:'}</strong>{' '}
                {isEn ? 'Toggle river ambience or pause motion on the top bar.' : 'Bật tiếng sông nước hoặc chọn Xem tĩnh ở thanh trên cùng.'}
              </li>
            </ul>
            <button type="button" className="pt-guide__mobile-btn" onClick={dismissGuide}>
              {isEn ? 'Got it' : 'Đã hiểu, bắt đầu xem'}
            </button>
          </div>
        </div>
      )}

      <div className={`pt-stage-loader${isStageReady ? ' is-ready' : ''}`} aria-hidden={isStageReady}>
        <div className="flp-modal-loader__inner">
          <div className="flp-modal-loader__ring" aria-hidden="true" />
          <span className="flp-modal-loader__kicker">Long Sơn · 1900 – 1929</span>
          <p className="flp-modal-loader__text">
            {isEn ? 'Unfolding layered paper scenes…' : 'Đang trải từng lớp tranh giấy…'}
          </p>
        </div>
      </div>

      {cinemaPlaying && (
        <div className="pt-cinema-bar" aria-hidden="true">
          <span className="pt-cinema-bar__fill" />
        </div>
      )}

      <div ref={cursorRef} className="pt-cursor" aria-hidden="true">
        <span ref={cursorRingRef} className="pt-cursor__ring">
          <span className="pt-cursor__label">Chạm</span>
        </span>
        <span ref={cursorDotRef} className="pt-cursor__dot" />
      </div>
    </div>,
    document.body
  );
});

export default FormationPaperTheater;
