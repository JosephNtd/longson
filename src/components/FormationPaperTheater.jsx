import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../i18n/I18nContext';
import { viHeading, viText } from '../shared/viTypography';
import {
  ASSET_BASE,
  DUSK_MOTES,
  EXTRA_HOTSPOTS,
  FIREFLIES,
  TOD_LABELS,
  TOD_ORDER,
} from './paper-theater/constants';
import {
  CINEMA_CUES,
  CRITICAL_PRELOAD_ASSETS,
  IDLE_PRELOAD_ASSETS,
  SCENE_REGISTRY,
  getSceneMeta,
} from './paper-theater/sceneRegistry';
import { usePaperAudio } from './paper-theater/usePaperAudio';
import SceneEstuaryFleet from './paper-theater/SceneEstuaryFleet';
import SceneSettlement, { S3_BUILD_STEPS } from './paper-theater/SceneSettlement';
import SceneNhaLon, { NHALON_STAGES } from './paper-theater/SceneNhaLon';
import { PaperTheaterOverlays, PaperTheaterTopbar } from './paper-theater/PaperTheaterHUD';
import PaperTheaterGuide from './paper-theater/PaperTheaterGuide';
import KamishibaiButotaiDoors from './paper-theater/KamishibaiButotaiDoors';
import '../styles/formation-paper-theater.css';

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
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      if (el.isConnected) el.classList.add('is-active');
    });
  });
}

function pulseClass(el, className) {
  if (!el) return;
  el.classList.remove(className);
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      if (el.isConnected) el.classList.add(className);
    });
  });
}

// Lời kể và câu kết: dấu gạch đi liền chữ đứng trước, không rơi xuống đầu dòng
const storyText = (text) => viText(text).replace(/ ([–—])/g, '\u00A0$1');

const FormationPaperTheater = memo(function FormationPaperTheater({
  storyData,
  initialSceneIdx = 0,
  onSceneChange,
  modeSwitch,
  onClose,
}) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const langKey = isEn ? 'en' : 'vi';

  const overlayRef = useRef(null);
  const stageRef = useRef(null);
  const soundBtnRef = useRef(null);
  const calmBtnRef = useRef(null);
  const navRef = useRef(null);
  const cursorRef = useRef(null);
  const cursorDotRef = useRef(null);
  const cursorRingRef = useRef(null);
  const pageTurnRef = useRef(null);
  const lanternRef = useRef(null);
  const firefliesRef = useRef(null);
  const windCurRef = useRef(0);
  const windVelRef = useRef(0);
  const windSwipeRef = useRef({ active: false, lastX: 0, lastTs: 0, lastGustAt: 0 });
  const [s4AcousticKey, setS4AcousticKey] = useState(0);

  const [guideAnchors, setGuideAnchors] = useState(null);
  const sceneIdxRef = useRef(0);
  const pageTurnAnimRef = useRef({ active: false, elapsed: 0, dur: 0.62, target: 0, dir: 1, swapped: false, mode: 'slide' });
  const panTargetRef = useRef(0);
  const panCurRef = useRef(0);
  const arriveAnimRef = useRef({ active: false, elapsed: 0, dur: 2.6, from: 0, to: 0 });
  const arriveValRef = useRef(0);
  const dragRef = useRef({ active: false, startX: 0, startPan: 0 });
  const baseAlphaRef = useRef(null);
  const wakeRafRef = useRef(null);
  const waterRippleTimersRef = useRef(new Set());

  const nearFishAnchorRef = useRef(null);
  const nearFishImgRef = useRef(null);
  const nearSplashLaunchRef = useRef(null);
  const nearSplashLandRef = useRef(null);
  const farFishAnchorRef = useRef(null);
  const farFishImgRef = useRef(null);
  const farSplashLaunchRef = useRef(null);
  const farSplashLandRef = useRef(null);

  const maxActs = SCENE_REGISTRY.length;
  const beats = (storyData?.beats || []).slice(0, maxActs).map((b, idx) => ({
    ...b,
    num: b.num || getSceneMeta(idx).num,
  }));
  const totalScenes = Math.max(1, beats.length);

  const [sceneIdx, setSceneIdx] = useState(() => {
    if (typeof window === 'undefined') return 0;
    const raw = new URLSearchParams(window.location.search).get('ptScene');
    const parsed = raw !== null && raw !== '' ? Number(raw) : Number.NaN;
    const fallback = Number.isInteger(initialSceneIdx) && initialSceneIdx >= 0 && initialSceneIdx < maxActs ? initialSceneIdx : 0;
    const initial = Number.isInteger(parsed) && parsed >= 0 && parsed < maxActs ? parsed : fallback;
    sceneIdxRef.current = initial;
    return initial;
  });

  const [isTransitioning, setIsTransitioning] = useState(false);
  const [s3BuildStep, setS3BuildStep] = useState(0);
  const s3BuildStepRef = useRef(0);
  s3BuildStepRef.current = s3BuildStep;
  const [s3PrevStep, setS3PrevStep] = useState(0);
  const [s3IsBuilding, setS3IsBuilding] = useState(false);
  const s3IsBuildingRef = useRef(false);
  s3IsBuildingRef.current = s3IsBuilding;
  const [s3StartTod, setS3StartTod] = useState('dusk');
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

  const [tod, setTod] = useState(() => getSceneMeta(sceneIdxRef.current).defaultTod);
  const todRef = useRef(tod);
  const [isStageReady, setIsStageReady] = useState(false);
  const [s1Open, setS1Open] = useState(false);
  const [s2Open, setS2Open] = useState(true);
  const [s4Open, setS4Open] = useState(true);
  const prevSceneForOpenRef = useRef(-1);

  const [openHotspotId, setOpenHotspotId] = useState(null);
  const openHotspotIdRef = useRef(null);
  openHotspotIdRef.current = openHotspotId;
  const [showGuide, setShowGuide] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem('pt-guide-seen') !== '1';
    } catch {
      return true;
    }
  });
  const showGuideRef = useRef(false);
  showGuideRef.current = showGuide;
  const [doorsOpened, setDoorsOpened] = useState(false);
  const [cinemaCaption, setCinemaCaption] = useState('');
  const [showEpilogue, setShowEpilogue] = useState(false);
  const lastWheelNavRef = useRef(0);

  const hotspotsById = useMemo(() => {
    const map = { ...(EXTRA_HOTSPOTS[langKey] || EXTRA_HOTSPOTS.vi) };
    (storyData?.hotspots || []).forEach((h) => {
      if (h?.id) map[h.id] = h;
    });
    return map;
  }, [storyData, langKey]);
  const openHotspot = openHotspotId ? hotspotsById[openHotspotId] || null : null;
  const playCardSlideRef = useRef(null);
  const toggleHotspot = useCallback((id) => {
    if (!id) return;
    setOpenHotspotId((prev) => {
      const next = prev === id ? null : id;
      if (next && typeof playCardSlideRef.current === 'function') {
        playCardSlideRef.current();
      }
      return next;
    });
  }, []);

  const [waterRipples, setWaterRipples] = useState([]);
  const [s2WindKey, setS2WindKey] = useState(0);
  const [autoIncenseKey, setAutoIncenseKey] = useState(0);
  const [cinemaPlaying, setCinemaPlaying] = useState(false);
  const [cinemaPaused, setCinemaPaused] = useState(false);
  const cinemaTimersRef = useRef([]);
  const cinemaStartTsRef = useRef(0);
  const cinemaElapsedRef = useRef(0);
  const [litScenes, setLitScenes] = useState({ s2: false, s3: false, s4: true });

  const toggleSceneLight = useCallback((key) => {
    if (todRef.current !== 'night' && todRef.current !== 'dusk') return;
    setLitScenes((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const dismissGuide = useCallback(() => {
    setShowGuide(false);
    try {
      window.sessionStorage.setItem('pt-guide-seen', '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Always start animated by default; only enable Gentle/static mode when user explicitly toggles it
  const [calmMode, setCalmMode] = useState(false);
  const calmModeRef = useRef(false);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const prevHtml = document.documentElement.style.overflow;
    const prevBody = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtml;
      document.body.style.overflow = prevBody;
    };
  }, []);

  useEffect(() => {
    if (typeof onSceneChange === 'function') {
      onSceneChange(sceneIdx);
    }
  }, [sceneIdx, onSceneChange]);

  // Preload critical Act I assets before opening the stage curtain
  useEffect(() => {
    let alive = true;
    let minTimer = 0;
    let maxTimer = 0;
    const minDelay = new Promise((res) => {
      minTimer = window.setTimeout(res, 240);
    });
    const maxTimeout = new Promise((res) => {
      maxTimer = window.setTimeout(res, 1800);
    });
    const preloadAll = Promise.all(
      CRITICAL_PRELOAD_ASSETS.map(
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
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, []);

  // Measure guide wire anchors when guide is open (zero-overlap & viewport-safe layout)
  useEffect(() => {
    if (!showGuide || !isStageReady) return undefined;
    const measure = () => {
      const s = soundBtnRef.current?.getBoundingClientRect();
      const c = calmBtnRef.current?.getBoundingClientRect();
      const n = navRef.current?.getBoundingClientRect();
      const orb = stageRef.current?.querySelector('.pt-sun-hit')?.getBoundingClientRect();
      if (!s || !c) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const orbLeft = orb ? Math.round(orb.left) : Math.round(vw * 0.80);
      const orbRight = orb ? Math.round(orb.right) : Math.round(vw * 0.85);
      const orbCenterX = (orbLeft + orbRight) * 0.5;
      const orbY = orb ? Math.round(orb.top + orb.height / 2) : 160;
      const orbOnRight = orbCenterX > vw * 0.56;
      setGuideAnchors({
        vw,
        sx: Math.round(s.left + s.width / 2),
        sy: Math.round(s.bottom + 8),
        cx: Math.round(c.left + c.width / 2),
        cy: Math.round(c.bottom + 8),
        soundY: Math.round(s.bottom + 36),
        calmY: Math.round(c.bottom + 78),
        navX: n ? Math.round(n.right + 10) : Math.round(vw * 0.5 + 115),
        navY: n ? Math.round(n.top + n.height / 2) : vh - 62,
        orbLeft,
        orbRight,
        orbY,
        orbOnRight,
      });
    };
    measure();
    window.addEventListener('resize', measure, { passive: true });
    return () => window.removeEventListener('resize', measure);
  }, [showGuide, isStageReady, calmMode, isEn, tod, sceneIdx]);

  const {
    soundOn,
    soundOnRef,
    volume,
    setVolume,
    toggleSound,
    syncAmbience,
    playSfx,
    playFishSplash,
    playWingFlaps,
    playPaperPopupSequence,
    playPaperFoldDownSequence,
    playPaperStageOpen,
    playTempleChime,
    playButotaiOpen,
    playSaltRake,
    playWindGust,
    playHearthCrackle,
    playVillageDrum,
    playCardSlide,
    playPentatonicTouch,
  } = usePaperAudio(sceneIdxRef, todRef, calmModeRef);
  playCardSlideRef.current = playCardSlide;

  useEffect(() => {
    if (!isStageReady) return undefined;
    if (calmModeRef.current || sceneIdx !== 0) {
      setS1Open(true);
      return undefined;
    }
    setS1Open(false);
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

  useEffect(() => {
    if (!isStageReady || sceneIdx !== 1) return undefined;
    // Warm Act III textures in the background while viewing Act II so 2 -> 3 conveyor slide starts with zero decode hitch
    const tid = window.setTimeout(() => {
      [
        'c3-mountain-foothill.webp?v=2',
        'c3-shore-meadow.webp?v=4',
        'c3-bantrao-salt-pans.webp?v=3',
        'c3-tiny-jetty.webp?v=3',
        'c3-timber-frame-1900.webp',
        'c3-salt-worker.webp',
        'c3-bamboo-coconut-fg.webp',
        'c3-build-step-1.webp',
      ].forEach((file) => {
        const img = new Image();
        img.src = `${ASSET_BASE}/${file}`;
        if (typeof img.decode === 'function') img.decode().catch(() => {});
      });
    }, 650);
    return () => window.clearTimeout(tid);
  }, [isStageReady, sceneIdx]);

  useEffect(() => {
    if (!isStageReady) return undefined;
    if (calmModeRef.current || sceneIdx !== 3) {
      setS4Open(true);
      return undefined;
    }
    setS4Open(false);
    const raf = window.requestAnimationFrame(() => {
      setS4Open(true);
      playPaperStageOpen('estuary');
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
      } else if (!next && typeof wakeRafRef.current === 'function') {
        wakeRafRef.current();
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
  }, [syncAmbience, soundOnRef]);

  const applySceneMood = useCallback(
    (targetIdx) => {
      const nextTod = getSceneMeta(targetIdx).defaultTod || 'day';
      todRef.current = nextTod;
      setTod(nextTod);
      syncAmbience(targetIdx, soundOnRef.current, nextTod);
    },
    [syncAmbience, soundOnRef]
  );

  const goScene = useCallback(
    (next) => {
      const pt = pageTurnAnimRef.current;
      const av = arriveAnimRef.current;
      if (pt.active || av.active) return;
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
        pt.dur = 0.56;
        pt.target = target;
        pt.dir = target >= cur ? 1 : -1;
        pt.swapped = false;
        pt.mode = 'fade';
        setIsTransitioning(true);
        playSfx('pageTurn', 0.2);
        if (typeof wakeRafRef.current === 'function') wakeRafRef.current();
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
        applySceneMood(target);
        panTargetRef.current = 0;
        panCurRef.current = 0;
        if (stageRef.current) {
          stageRef.current.style.setProperty('--pt-pan', '0');
        }
        if (typeof wakeRafRef.current === 'function') wakeRafRef.current();
        return;
      }

      pt.active = true;
      pt.elapsed = 0;
      pt.dur = 0.62;
      pt.target = target;
      pt.dir = target >= cur ? 1 : -1;
      pt.swapped = false;
      pt.mode = 'slide';
      setIsTransitioning(true);
      playSfx('pageTurn', 0.34);
      if (typeof wakeRafRef.current === 'function') wakeRafRef.current();
    },
    [totalScenes, playSfx, applySceneMood]
  );

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const goSceneRef = useRef(goScene);
  goSceneRef.current = goScene;
  const dismissGuideRef = useRef(dismissGuide);
  dismissGuideRef.current = dismissGuide;

  // Focus trap + Keyboard shortcuts + Restore focus on unmount (runs once)
  useEffect(() => {
    const prevFocus = document.activeElement;
    const container = overlayRef.current;
    if (container) {
      const firstFocusable = container.querySelector('button:not([disabled]), [tabindex="0"]');
      if (firstFocusable && typeof firstFocusable.focus === 'function') {
        firstFocusable.focus({ preventScroll: true });
      }
    }

    const onKeyDown = (e) => {
      if (e.key === 'Tab' && container) {
        const focusables = Array.from(
          container.querySelectorAll('button:not([disabled]), [href], [tabindex="0"]')
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length > 0) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
        return;
      }

      if (e.key === 'Escape') {
        if (showGuideRef.current) {
          dismissGuideRef.current?.();
          return;
        }
        if (openHotspotIdRef.current) {
          setOpenHotspotId(null);
          return;
        }
        onCloseRef.current?.();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') {
        if (showGuideRef.current) return;
        e.preventDefault();
        goSceneRef.current?.((c) => c + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
        if (showGuideRef.current) return;
        e.preventDefault();
        goSceneRef.current?.((c) => c - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      pageTurnAnimRef.current.active = false;
      arriveAnimRef.current.active = false;
      if (pageTurnRef.current) {
        pageTurnRef.current.style.opacity = '0';
        pageTurnRef.current.style.transform = 'translate3d(104%, 0, 0)';
      }
      if (prevFocus && typeof prevFocus.focus === 'function' && prevFocus.isConnected) {
        prevFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  // Scene 04 pop-up sequence (single authoritative effect)
  useEffect(() => {
    if (s4TimerRef.current) {
      window.clearTimeout(s4TimerRef.current);
      s4TimerRef.current = 0;
    }
    if (sceneIdx !== 3) {
      setS4Stage(calmModeRef.current ? 1 : 0);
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

  // On-demand rAF loop: Kamishibai transitions, conveyor, damped parallax, pan, fish AI
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    stage.style.setProperty('--pt-time', String(sceneIdxRef.current));
    const initArrive = sceneIdxRef.current === 2 ? 1 : 0;
    arriveValRef.current = initArrive;
    stage.style.setProperty('--pt-arrive', String(initArrive));
    stage.style.setProperty('--pt-ship-x', `${initArrive * -31}vw`);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafLoop = 0;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let lampTargetX = 50;
    let lampTargetY = 46;
    let lampCurX = 50;
    let lampCurY = 46;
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
          if (!pageTurnAnimRef.current.active) {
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

        if (!pt.swapped && p >= 0.48) {
          pt.swapped = true;
          stage.dataset.todInstant = 'true';
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
              if (stage.isConnected) delete stage.dataset.todInstant;
            });
          });
          sceneIdxRef.current = pt.target;
          setSceneIdx(pt.target);
          applySceneMood(pt.target);
          panTargetRef.current = 0;
          panCurRef.current = 0;
          arriveValRef.current = pt.target === 2 ? 1 : 0;
          stage.style.setProperty('--pt-arrive', String(arriveValRef.current));
          stage.style.setProperty('--pt-ship-x', `${arriveValRef.current * -31}vw`);
          stage.style.setProperty('--pt-pan', '0');
          stage.style.setProperty('--pt-time', String(pt.target));
        }

        if (pt.mode === 'fade') {
          const veil = Math.pow(Math.sin(Math.PI * p), 1.15) * 0.96;
          stage.style.opacity = '';
          if (sheet) {
            sheet.style.transform = 'translate3d(0%, 0, 0)';
            sheet.style.opacity = veil.toFixed(4);
          }
        } else {
          const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          const dir = pt.dir || 1;
          const xPct = dir > 0 ? 104 - 208 * eased : -104 + 208 * eased;
          const op = Math.min(1, Math.sin(Math.PI * p) * 1.45);
          if (sheet) {
            sheet.dataset.dir = dir > 0 ? 'next' : 'prev';
            sheet.style.opacity = op.toFixed(4);
            sheet.style.transform = `translate3d(${xPct.toFixed(2)}%, 0, 0)`;
          }
        }

        if (p >= 1) {
          stage.style.opacity = '';
          if (sheet) {
            sheet.style.opacity = '0';
            sheet.style.transform = 'translate3d(104%, 0, 0)';
          }
          pt.active = false;
          setIsTransitioning(false);
        }
      }

      const av = arriveAnimRef.current;
      if (av.active) {
        av.elapsed += Math.min(dt, 0.032);
        const t = Math.min(1, av.elapsed / av.dur);
        const eased = 1 - Math.pow(1 - t, 2.8);
        const val = av.from + (av.to - av.from) * eased;
        arriveValRef.current = val;
        stage.style.setProperty('--pt-arrive', val.toFixed(5));
        stage.style.setProperty('--pt-time', (1 + val).toFixed(5));
        stage.style.setProperty('--pt-ship-x', `${(val * -31).toFixed(3)}vw`);
        if (t >= 1) {
          av.active = false;
          arriveValRef.current = av.to;
          stage.style.setProperty('--pt-arrive', String(av.to));
          stage.style.setProperty('--pt-time', String(1 + av.to));
          stage.style.setProperty('--pt-ship-x', `${av.to * -31}vw`);
          setIsTransitioning(false);
        }
      }

      const calm = calmModeRef.current;
      if (calm) {
        curX = 0;
        curY = 0;
      } else {
        const lerpRate = Math.min(1, dt * 6.5);
        curX += (targetX * 0.6 - curX) * lerpRate;
        curY += (targetY * 0.6 - curY) * lerpRate;
      }
      if (Number.isNaN(lastMx) || Math.abs(curX - lastMx) > 0.0005) {
        lastMx = curX;
        stage.style.setProperty('--pt-mx', curX.toFixed(4));
      }
      if (Number.isNaN(lastMy) || Math.abs(curY - lastMy) > 0.0005) {
        lastMy = curY;
        stage.style.setProperty('--pt-my', curY.toFixed(4));
      }

      // Act IV / Night: move sky-masked soft-light oil-lantern sprite (zero glare in Dusk/Day, zero full-screen repaints)
      let lanternMoving = false;
      if (!calm && todRef.current === 'night') {
        const lampLerp = Math.min(1, dt * 6.0);
        const dxL = lampTargetX - lampCurX;
        const dyL = lampTargetY - lampCurY;
        if (Math.abs(dxL) > 0.04 || Math.abs(dyL) > 0.04) {
          lampCurX += dxL * lampLerp;
          lampCurY += dyL * lampLerp;
          lanternMoving = true;
        }
        if (lanternRef.current) {
          const lxPx = (lampCurX / 100) * window.innerWidth;
          const lyPx = (lampCurY / 100) * window.innerHeight;
          lanternRef.current.style.transform = `translate3d(${lxPx.toFixed(1)}px, ${lyPx.toFixed(1)}px, 0)`;
        }
        if (sceneIdxRef.current === 3 && firefliesRef.current) {
          const nodes = firefliesRef.current.children;
          const count = Math.min(5, nodes.length);
          const lxNorm = (lampCurX - 50) / 50;
          const lyNorm = (lampCurY - 50) / 50;
          for (let i = 0; i < count; i += 1) {
            const el = nodes[i];
            const pull = 28 + i * 11;
            const ox = lxNorm * pull;
            const oy = lyNorm * (pull * 0.65);
            el.style.setProperty('--pt-ff-x', `${ox.toFixed(1)}px`);
            el.style.setProperty('--pt-ff-y', `${oy.toFixed(1)}px`);
          }
        }
      }

      // Gió Chướng spring-damped wind physics (Acts I, II, IV)
      let windActive = false;
      if (!calm && (Math.abs(windCurRef.current) > 0.002 || Math.abs(windVelRef.current) > 0.002)) {
        const acc = -16 * windCurRef.current - 4.8 * windVelRef.current;
        windVelRef.current += acc * dt;
        windCurRef.current = Math.max(-1.2, Math.min(1.2, windCurRef.current + windVelRef.current * dt));
        stage.style.setProperty('--pt-wind', windCurRef.current.toFixed(4));
        windActive = true;
      } else if (windCurRef.current !== 0) {
        windCurRef.current = 0;
        windVelRef.current = 0;
        stage.style.setProperty('--pt-wind', '0');
      }

      const canPanNow = sceneIdxRef.current === 0 || window.innerWidth <= 920;
      const panGoal = canPanNow ? panTargetRef.current : 0;
      panCurRef.current += (panGoal - panCurRef.current) * Math.min(1, dt * (calm ? 12 : 8.5));
      if (Number.isNaN(lastPan) || Math.abs(panCurRef.current - lastPan) > 0.0005) {
        lastPan = panCurRef.current;
        stage.style.setProperty('--pt-pan', panCurRef.current.toFixed(4));
      }

      let cursorMoving = false;
      if (cursorVisible && cursorDotRef.current && cursorRingRef.current) {
        const dxC = mousePxX - ringPxX;
        const dyC = mousePxY - ringPxY;
        ringPxX += dxC * Math.min(1, dt * 13);
        ringPxY += dyC * Math.min(1, dt * 13);
        cursorDotRef.current.style.transform = `translate3d(${mousePxX.toFixed(1)}px, ${mousePxY.toFixed(1)}px, 0)`;
        cursorRingRef.current.style.transform = `translate3d(${ringPxX.toFixed(1)}px, ${ringPxY.toFixed(1)}px, 0)`;
        cursorMoving = Math.abs(dxC) > 0.25 || Math.abs(dyC) > 0.25;
      }

      const fishActive = !reducedMotion && !calm && (sceneIdxRef.current === 0 || sceneIdxRef.current === 1);
      if (fishActive) {
        for (const r of runners) stepFish(r, dt);
      }

      const parallaxMoving =
        !calm && (Math.abs(targetX * 0.6 - curX) > 0.001 || Math.abs(targetY * 0.6 - curY) > 0.001);

      const needsKeepRunning =
        pt.active ||
        av.active ||
        fishActive ||
        windActive ||
        lanternMoving ||
        parallaxMoving ||
        cursorMoving ||
        Math.abs(panGoal - panCurRef.current) > 0.001;

      if (needsKeepRunning) {
        rafLoop = window.requestAnimationFrame(tick);
      } else {
        rafLoop = 0;
      }
    };

    const onPointerMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      targetX = (e.clientX / vw - 0.5) * 2;
      targetY = (e.clientY / vh - 0.5) * 2;
      lampTargetX = Math.max(6, Math.min(94, (e.clientX / vw) * 100));
      lampTargetY = Math.max(8, Math.min(90, (e.clientY / vh) * 100));
      mousePxX = e.clientX;
      mousePxY = e.clientY;
      if (!cursorVisible) {
        ringPxX = e.clientX;
        ringPxY = e.clientY;
        cursorVisible = true;
        if (cursorRef.current) cursorRef.current.classList.add('is-visible');
      }
      startRaf();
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
      const isControl = Boolean(e.target?.closest?.('button, [role="button"], .pt-topbar, .pt-scene-nav, .pt-hotspot-card'));
      const canPan = sceneIdxRef.current === 0 || window.innerWidth <= 920;
      if (e.button === 0 && !isControl) {
        if (canPan) {
          dragRef.current = { active: true, startX: e.clientX, startPan: panTargetRef.current };
        }
        if (!calmModeRef.current && (sceneIdxRef.current === 0 || sceneIdxRef.current === 1 || sceneIdxRef.current === 3)) {
          windSwipeRef.current = {
            active: true,
            lastX: e.clientX,
            lastTs: performance.now(),
            lastGustAt: windSwipeRef.current.lastGustAt || 0,
          };
        }
      }
    };

    const onPointerDragMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      const canPan = sceneIdxRef.current === 0 || window.innerWidth <= 920;
      if (dragRef.current.active && canPan) {
        const dx = dragRef.current.startX - e.clientX;
        const divisor = window.innerWidth <= 920 ? 240 : 420;
        panTargetRef.current = Math.max(-1, Math.min(1, dragRef.current.startPan + dx / divisor));
        startRaf();
      }
      const ws = windSwipeRef.current;
      if (ws.active && !calmModeRef.current) {
        const now = performance.now();
        const dtMs = Math.max(8, now - ws.lastTs);
        const dx = e.clientX - ws.lastX;
        const vx = dx / dtMs; // px/ms
        ws.lastX = e.clientX;
        ws.lastTs = now;
        if (Math.abs(vx) > 0.35) {
          const impulse = Math.max(-2.8, Math.min(2.8, vx * 1.35));
          windVelRef.current = Math.max(-3.6, Math.min(3.6, windVelRef.current + impulse));
          startRaf();
          if (now - ws.lastGustAt > 560) {
            ws.lastGustAt = now;
            playWindGust(Math.min(1.75, 0.65 + Math.abs(vx) * 0.55));
            if (sceneIdxRef.current === 1) setS2WindKey((k) => k + 1);
          }
        }
      }
    };

    const onPointerUp = () => {
      dragRef.current.active = false;
      windSwipeRef.current.active = false;
      if (cursorRef.current) cursorRef.current.classList.remove('is-down');
    };

    const onPointerLeave = () => {
      dragRef.current.active = false;
      cursorVisible = false;
      if (cursorRef.current) cursorRef.current.classList.remove('is-visible', 'is-down');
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

    const onOrientationChange = () => {
      baseAlphaRef.current = null;
    };

    let isTabVisible = !document.hidden;
    const startRaf = () => {
      if (!rafLoop && isTabVisible) {
        lastTs = performance.now();
        rafLoop = window.requestAnimationFrame(tick);
      }
    };
    wakeRafRef.current = startRaf;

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
    window.addEventListener('orientationchange', onOrientationChange);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointermove', onPointerDragMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });

    const idlePreload = window.setTimeout(() => {
      IDLE_PRELOAD_ASSETS.forEach((img) => {
        const pre = new Image();
        pre.decoding = 'async';
        pre.src = `${ASSET_BASE}/${img}`;
      });
    }, 1600);

    return () => {
      window.clearTimeout(idlePreload);
      wakeRafRef.current = null;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('orientationchange', onOrientationChange);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointermove', onPointerDragMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      stopRaf();
    };
  }, [applySceneMood, playFishSplash, playWindGust]);

  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return undefined;
    const onNativeWheel = (e) => {
      e.preventDefault();
      if (pageTurnAnimRef.current.active || arriveAnimRef.current.active) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (sceneIdxRef.current === 0) {
        const prevPan = panTargetRef.current;
        const nextPan = Math.max(-1, Math.min(1, prevPan + delta / 920));
        panTargetRef.current = nextPan;
        if (typeof wakeRafRef.current === 'function') wakeRafRef.current();
        dismissGuide();
        // Smooth Act I -> Act II handoff once panoramic pan reaches right edge
        const now = performance.now();
        if (prevPan >= 0.99 && delta > 28 && now - lastWheelNavRef.current > 720) {
          lastWheelNavRef.current = now;
          goScene(1);
        }
        return;
      }
      // On Acts II–IV, debounced mouse wheel steps smoothly between acts instead of feeling unresponsive
      const now = performance.now();
      if (Math.abs(delta) > 28 && now - lastWheelNavRef.current > 720) {
        lastWheelNavRef.current = now;
        dismissGuide();
        if (delta > 0 && sceneIdxRef.current < totalScenes - 1) {
          goScene((c) => c + 1);
        } else if (delta < 0 && sceneIdxRef.current > 0) {
          goScene((c) => c - 1);
        }
      }
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, [dismissGuide, goScene, totalScenes]);

  const handleTouchStart = useCallback((e) => {
    const canPan = sceneIdxRef.current === 0 || window.innerWidth <= 920;
    const x = e.touches?.[0]?.clientX;
    if (typeof x !== 'number' || !canPan) return;
    if (e.target?.closest?.('button, .pt-topbar, .pt-scene-nav')) return;
    dragRef.current = { active: true, startX: x, startPan: panTargetRef.current };
  }, []);

  const handleTouchMove = useCallback((e) => {
    const touch = e.touches?.[0];
    if (touch && lanternRef.current && (todRef.current === 'night' || todRef.current === 'dusk') && !calmModeRef.current) {
      lanternRef.current.style.transform = `translate3d(${touch.clientX.toFixed(1)}px, ${touch.clientY.toFixed(1)}px, 0)`;
      if (stageRef.current) stageRef.current.dataset.touchLantern = 'true';
    }
    const canPan = sceneIdxRef.current === 0 || window.innerWidth <= 920;
    if (!dragRef.current.active || !canPan) return;
    const x = touch?.clientX;
    if (typeof x !== 'number') return;
    const dx = dragRef.current.startX - x;
    panTargetRef.current = Math.max(-1, Math.min(1, dragRef.current.startPan + dx / 240));
    if (typeof wakeRafRef.current === 'function') wakeRafRef.current();
  }, []);

  const handleTouchEnd = useCallback(() => {
    dragRef.current.active = false;
    if (stageRef.current) delete stageRef.current.dataset.touchLantern;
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
      }
      playWindGust();
      playSfx('boat', 0.34, 0.08);
      playPentatonicTouch();
    },
    [playSfx, playWindGust, playPentatonicTouch, toggleSceneLight, toggleHotspot]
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
      const tid = window.setTimeout(() => {
        waterRippleTimersRef.current.delete(tid);
        setWaterRipples((prev) => prev.filter((r) => r.id !== id));
      }, 1150);
      waterRippleTimersRef.current.add(tid);
      playSfx('fish', 0.24, 0.14);
      playPentatonicTouch();
    },
    [playSfx, playPentatonicTouch]
  );

  const handleWaterKeyActivate = useCallback(() => {
    playSfx('fish', 0.24);
  }, [playSfx]);

  const clearEgretTimers = useCallback(() => {
    egretTimersRef.current.forEach((id) => window.clearTimeout(id));
    egretTimersRef.current = [];
  }, []);

  const clearS3EgretTimers = useCallback(() => {
    s3EgretTimersRef.current.forEach((id) => window.clearTimeout(id));
    s3EgretTimersRef.current = [];
  }, []);

  const triggerEgretByScene = useCallback(
    (targetScene, phaseRef, setPhaseState, timersRef, clearFn) => {
      if (phaseRef.current !== 'idle' || calmModeRef.current || sceneIdxRef.current !== targetScene) {
        return;
      }
      clearFn();
      const setPhase = (phase) => {
        phaseRef.current = phase;
        setPhaseState(phase);
      };
      setPhase('prep');
      timersRef.current = [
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
          timersRef.current = [];
          setPhase('idle');
        }, 12940),
      ];
    },
    [playWingFlaps]
  );

  const triggerEgretFlight = useCallback(
    () => triggerEgretByScene(0, egretPhaseRef, setEgretPhase, egretTimersRef, clearEgretTimers),
    [triggerEgretByScene, clearEgretTimers]
  );

  const triggerS3EgretFlight = useCallback(
    () => triggerEgretByScene(2, s3EgretPhaseRef, setS3EgretPhase, s3EgretTimersRef, clearS3EgretTimers),
    [triggerEgretByScene, clearS3EgretTimers]
  );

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
    return () => clearEgretTimers();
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
    return () => clearS3EgretTimers();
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
    },
    [playSfx, triggerEgretFlight, toggleHotspot]
  );

  const handleEgretTap = useCallback(
    (e) => {
      e.stopPropagation();
      const island = e.currentTarget.closest('.pt-island');
      if (island) pulseClass(island, 'is-rustled');
      playSfx('leaf', 0.34);
      triggerEgretFlight();
    },
    [playSfx, triggerEgretFlight]
  );

  const handleHallTap = useCallback(
    (e) => {
      if (e?.currentTarget) pulseClass(e.currentTarget, 'is-tapped');
      playTempleChime();
    },
    [playTempleChime]
  );

  const handleS3BuildStep = useCallback(
    (e, opts = {}) => {
      if (e?.currentTarget) pulseClass(e.currentTarget, 'is-tapped');
      const currentStep = opts.forceFromZero ? 0 : s3BuildStepRef.current;
      if (currentStep >= S3_BUILD_STEPS.length - 1) return;
      if (s3IsBuildingRef.current && !opts.forceFromZero) return;

      if (s3BuildTimerRef.current) {
        window.clearTimeout(s3BuildTimerRef.current);
        s3BuildTimerRef.current = 0;
      }

      if (calmModeRef.current) {
        setS3PrevStep(currentStep);
        setS3BuildStep(S3_BUILD_STEPS.length - 1);
        s3BuildStepRef.current = S3_BUILD_STEPS.length - 1;
        playSfx('timber', 0.24);
        return;
      }

      setS3IsBuilding(true);
      s3IsBuildingRef.current = true;
      const startTod = todRef.current;
      const startTodIdx = Math.max(0, TOD_ORDER.indexOf(startTod));
      setS3StartTod(startTod);

      // Single tap smoothly completes the full 8-frame time-lapse stilt-house assembly
      const maxStepForThisTap = S3_BUILD_STEPS.length - 1;

      let step = currentStep;
      const advance = () => {
        if (sceneIdxRef.current !== 2) {
          s3BuildTimerRef.current = 0;
          setS3IsBuilding(false);
          s3IsBuildingRef.current = false;
          return;
        }
        const next = step + 1;
        setS3PrevStep(step);
        setS3BuildStep(next);
        s3BuildStepRef.current = next;

        if (!calmModeRef.current && next === 4) {
          const midTod = TOD_ORDER[(startTodIdx + 1) % TOD_ORDER.length];
          todRef.current = midTod;
          setTod(midTod);
          syncAmbience(2, soundOnRef.current, midTod);
        } else if (!calmModeRef.current && next === S3_BUILD_STEPS.length - 1) {
          const endTod = TOD_ORDER[(startTodIdx + 2) % TOD_ORDER.length];
          todRef.current = endTod;
          setTod(endTod);
          syncAmbience(2, soundOnRef.current, endTod);
          if (endTod === 'night') setLitScenes((prev) => ({ ...prev, s3: true }));
          setS3CelebrateKey((k) => k + 1);
        }

        if (next === S3_BUILD_STEPS.length - 1) {
          playSfx('timber', 0.16);
          playPentatonicTouch();
        } else if (next % 2 === 1) {
          playSfx('timber', 0.18 + next * 0.015, 0.06);
          playPentatonicTouch();
        }

        step = next;
        if (step < maxStepForThisTap) {
          s3BuildTimerRef.current = window.setTimeout(advance, opts.autoAll ? 430 : 320);
        } else {
          s3BuildTimerRef.current = 0;
          setS3IsBuilding(false);
          s3IsBuildingRef.current = false;
        }
      };
      advance();
    },
    [playSfx, playPentatonicTouch, syncAmbience, soundOnRef]
  );

  useEffect(() => {
    if (sceneIdx !== 2 && s3BuildTimerRef.current) {
      window.clearTimeout(s3BuildTimerRef.current);
      s3BuildTimerRef.current = 0;
      setS3IsBuilding(false);
      s3IsBuildingRef.current = false;
    }
  }, [sceneIdx]);

  const handleS3Reset = useCallback(() => {
    if (s3BuildTimerRef.current) {
      window.clearTimeout(s3BuildTimerRef.current);
      s3BuildTimerRef.current = 0;
    }
    setS3IsBuilding(false);
    s3IsBuildingRef.current = false;
    playSfx('timber', 0.18);
    setS3PrevStep(0);
    setS3BuildStep(0);
    s3BuildStepRef.current = 0;
  }, [playSfx]);

  useEffect(() => {
    return () => {
      if (s3BuildTimerRef.current) window.clearTimeout(s3BuildTimerRef.current);
      waterRippleTimersRef.current.forEach((id) => window.clearTimeout(id));
      waterRippleTimersRef.current.clear();
      egretTimersRef.current.forEach((id) => window.clearTimeout(id));
      s3EgretTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const stopCinema = useCallback(() => {
    if (cinemaTimersRef.current.length) {
      cinemaTimersRef.current.forEach((id) => window.clearTimeout(id));
      cinemaTimersRef.current = [];
    }
    cinemaElapsedRef.current = 0;
    cinemaStartTsRef.current = 0;
    setCinemaPaused(false);
    setCinemaPlaying(false);
    setCinemaCaption('');
  }, []);

  const scheduleCinemaFrom = useCallback(
    (offsetMs) => {
      if (cinemaTimersRef.current.length) {
        cinemaTimersRef.current.forEach((id) => window.clearTimeout(id));
        cinemaTimersRef.current = [];
      }
      cinemaStartTsRef.current = performance.now();

      const runCue = (cue) => {
        if (typeof cue.requireScene === 'number' && sceneIdxRef.current !== cue.requireScene) {
          return;
        }
        if (cue.caption) {
          setCinemaCaption(cue.caption[langKey] || cue.caption.vi || '');
        }
        switch (cue.action) {
          case 'setTod':
            todRef.current = cue.tod;
            setTod(cue.tod);
            syncAmbience(cue.sceneIdx, soundOnRef.current, cue.tod);
            break;
          case 'goSceneIfDifferent':
            if (sceneIdxRef.current !== cue.sceneIdx) goScene(cue.sceneIdx);
            break;
          case 'goScene':
            goScene(cue.sceneIdx);
            playCardSlide();
            break;
          case 'triggerEgret':
            triggerEgretFlight();
            break;
          case 'windGust':
            setS2WindKey((k) => k + 1);
            playWindGust();
            if (cue.sfx) playSfx(cue.sfx, cue.vol || 0.3);
            break;
          case 'resetSettlement':
            setS3PrevStep(0);
            setS3BuildStep(0);
            s3BuildStepRef.current = 0;
            break;
          case 'buildSettlement':
            handleS3BuildStep(null, { forceFromZero: true, autoAll: true });
            break;
          case 'lightIncense':
            setAutoIncenseKey((k) => k + 1);
            playTempleChime();
            break;
          case 'finish':
            cinemaTimersRef.current = [];
            cinemaElapsedRef.current = 0;
            setCinemaPaused(false);
            setCinemaPlaying(false);
            setCinemaCaption('');
            setShowEpilogue(true);
            break;
          default:
            break;
        }
      };

      CINEMA_CUES.forEach((cue) => {
        const remaining = cue.atMs - offsetMs;
        if (remaining < 0) return;
        if (remaining === 0) {
          runCue(cue);
        } else {
          const id = window.setTimeout(() => runCue(cue), remaining);
          cinemaTimersRef.current.push(id);
        }
      });
    },
    [langKey, goScene, syncAmbience, soundOnRef, triggerEgretFlight, playSfx, playWindGust, playCardSlide, handleS3BuildStep, playTempleChime]
  );

  // Data-driven Cinema Story Mode with Pause/Resume support (works even in Gentle mode!)
  const startCinema = useCallback(() => {
    stopCinema();
    setShowGuide(false);
    setShowEpilogue(false);
    setCinemaPaused(false);
    setCinemaPlaying(true);
    cinemaElapsedRef.current = 0;
    scheduleCinemaFrom(0);
  }, [stopCinema, scheduleCinemaFrom]);

  const togglePauseCinema = useCallback(() => {
    if (!cinemaPlaying) return;
    setCinemaPaused((prev) => {
      if (!prev) {
        // Pause: freeze elapsed time and clear pending cues
        const delta = Math.max(0, performance.now() - cinemaStartTsRef.current);
        cinemaElapsedRef.current += delta;
        if (cinemaTimersRef.current.length) {
          cinemaTimersRef.current.forEach((id) => window.clearTimeout(id));
          cinemaTimersRef.current = [];
        }
        return true;
      }
      // Resume from saved elapsed timestamp
      scheduleCinemaFrom(cinemaElapsedRef.current);
      return false;
    });
  }, [cinemaPlaying, scheduleCinemaFrom]);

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

  const handleCycleTodClick = useCallback(() => {
    cycleTod();
  }, [cycleTod]);

  const beat1 = beats[0];
  const beat2 = beats[1];
  const beat3 = beats[2];
  const beat4 = beats[3];
  if (!beat1 || typeof document === 'undefined') return null;

  const todLabels = TOD_LABELS[langKey] || TOD_LABELS.vi;
  const curMeta = getSceneMeta(sceneIdx);

  return createPortal(
    <div
      ref={overlayRef}
      className="pt-overlay"
      data-tod={tod}
      data-guide-open={showGuide ? 'true' : 'false'}
      data-cinema={cinemaPlaying ? 'true' : 'false'}
      data-lenis-prevent
      data-lenis-prevent-wheel
      data-lenis-prevent-touch
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Long Sơn History — 2D Paper-cut Theater' : 'Lịch sử Long Sơn — Rạp Tranh Giấy Cắt 2D'}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="pt-desk-backdrop" aria-hidden="true" />

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {`${curMeta.act[langKey]} · ${beats[sceneIdx]?.era || ''} — ${beats[sceneIdx]?.title || ''}`}
      </div>

      <PaperTheaterTopbar
        isEn={isEn}
        modeSwitch={modeSwitch}
        soundOn={soundOn}
        volume={volume}
        cinemaPlaying={cinemaPlaying}
        cinemaPaused={cinemaPaused}
        calmMode={calmMode}
        showGuide={showGuide}
        soundBtnRef={soundBtnRef}
        calmBtnRef={calmBtnRef}
        onClose={onClose}
        onToggleSound={toggleSound}
        onChangeVolume={setVolume}
        onToggleCinema={() => (cinemaPlaying ? stopCinema() : startCinema())}
        onTogglePauseCinema={togglePauseCinema}
        onToggleCalm={toggleCalmMode}
        onToggleGuide={() => {
          setShowGuide((v) => !v);
        }}
      />

      <section
        ref={stageRef}
        className="pt-stage"
        data-scene={sceneIdx}
        data-tod={tod}
        data-calm={calmMode ? 'true' : 'false'}
        data-s1-open={s1Open ? 'true' : 'false'}
        data-s2-open={s2Open ? 'true' : 'false'}
        data-s4-open={s4Open ? 'true' : 'false'}
        data-timelapse={s3IsBuilding && !calmMode ? 'true' : 'false'}
      >
        <SceneEstuaryFleet
          sceneIdx={sceneIdx}
          tod={tod}
          todLabels={todLabels}
          isEn={isEn}
          calmMode={calmMode}
          egretPhase={egretPhase}
          litS2={litScenes.s2}
          s2WindKey={s2WindKey}
          s3CelebrateKey={s3CelebrateKey}
          waterRipples={waterRipples}
          farFishAnchorRef={farFishAnchorRef}
          farSplashLaunchRef={farSplashLaunchRef}
          farSplashLandRef={farSplashLandRef}
          farFishImgRef={farFishImgRef}
          nearFishAnchorRef={nearFishAnchorRef}
          nearSplashLaunchRef={nearSplashLaunchRef}
          nearSplashLandRef={nearSplashLandRef}
          nearFishImgRef={nearFishImgRef}
          onCycleTod={handleCycleTodClick}
          onShipTap={handleShipTap}
          onIslandTap={handleIslandTap}
          onEgretTap={handleEgretTap}
          onWaterTap={handleWaterTap}
          onWaterKeyActivate={handleWaterKeyActivate}
        />

        <SceneSettlement
          active={sceneIdx === 2}
          isEn={isEn}
          buildStep={s3BuildStep}
          prevStep={s3PrevStep}
          isBuilding={s3IsBuilding}
          isLit={litScenes.s3}
          egretPhase={s3EgretPhase}
          onEgretTap={() => {
            playSfx('leaf', 0.28);
            triggerS3EgretFlight();
          }}
          onBuildStep={(e) => {
            handleS3BuildStep(e);
          }}
          onToggleLight={() => {
            toggleSceneLight('s3');
            toggleHotspot('hs-stilt');
          }}
          onSaltTap={() => {
            playSaltRake();
            playPentatonicTouch();
            toggleHotspot('hs-salt');
          }}
          onSaltRake={(speed) => {
            playSaltRake(speed);
          }}
          onHearthStoke={() => {
            playHearthCrackle();
            setLitScenes((prev) => ({ ...prev, s3: true }));
          }}
        />

        <SceneNhaLon
          active={sceneIdx === 3}
          isEn={isEn}
          calmMode={calmMode}
          stageIdx={s4Stage}
          isLit={litScenes.s4}
          autoIncenseKey={autoIncenseKey}
          windRef={windCurRef}
          acousticPulseKey={s4AcousticKey}
          onHallTap={(e) => {
            setS4AcousticKey((k) => k + 1);
            toggleSceneLight('s4');
            toggleHotspot('hs-nha-lon');
            handleHallTap(e);
          }}
          onGateTap={() => {
            playVillageDrum();
            setS4AcousticKey((k) => k + 1);
          }}
          onCenserTap={() => {
            playTempleChime();
            playPentatonicTouch();
            setLitScenes((prev) => ({ ...prev, s4: true }));
            window.setTimeout(() => {
              if (sceneIdxRef.current === 3) setShowEpilogue(true);
            }, 3400);
          }}
          onBlossomTap={() => {
            playSfx('leaf', 0.34, 0.1);
            playPentatonicTouch();
          }}
          onVillagersTap={() => {
            playTempleChime();
            toggleHotspot('hs-ong-tran');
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

        <article className={`pt-copy ${sceneIdx === 0 ? 'is-active' : 'is-past'}`} aria-hidden={sceneIdx !== 0}>
          <span className="pt-era">
            <span className="pt-era-dot" aria-hidden="true" />
            <span>{getSceneMeta(0).act[langKey]} · {viText(beat1.era)}</span>
            <span className="pt-meta-rule" aria-hidden="true" />
          </span>
          <h2 className="pt-title">{viHeading(beat1.title)}</h2>
          <p className="pt-caption">{viText(beat1.caption)}</p>
          <div className="pt-copy-rule" aria-hidden="true" />
        </article>

        {beat2 && (
          <article className={`pt-copy ${sceneIdx === 1 ? 'is-active' : sceneIdx > 1 ? 'is-past' : 'is-next'}`} aria-hidden={sceneIdx !== 1}>
            <span className="pt-era">
              <span className="pt-era-dot" aria-hidden="true" />
              <span>{getSceneMeta(1).act[langKey]} · {viText(beat2.era)}</span>
              <span className="pt-meta-rule" aria-hidden="true" />
            </span>
            <h2 className="pt-title">{viHeading(beat2.title)}</h2>
            <p className="pt-caption">{viText(beat2.caption)}</p>
            <div className="pt-copy-rule" aria-hidden="true" />
          </article>
        )}

        {beat3 && (
          <article className={`pt-copy ${sceneIdx === 2 ? 'is-active' : sceneIdx > 2 ? 'is-past' : 'is-next'}`} aria-hidden={sceneIdx !== 2}>
            <span className="pt-era">
              <span className="pt-era-dot" aria-hidden="true" />
              <span>{getSceneMeta(2).act[langKey]} · {viText(beat3.era)}</span>
              <span className="pt-meta-rule" aria-hidden="true" />
            </span>
            <h2 className="pt-title">{viHeading(beat3.title)}</h2>
            <p className="pt-caption">{viText(beat3.caption)}</p>
            <div className="pt-s3-progress">
              <p className="pt-s3-build-note">
                <span>
                  {s3BuildStep >= S3_BUILD_STEPS.length - 1
                    ? isEn
                      ? 'The first stilt house glows — hold on the house to stoke the hearth'
                      : 'Ngôi nhà sàn đầu tiên đã sáng bếp lửa — giữ tay để thổi bùng bếp chiều'
                    : s3IsBuilding
                      ? s3StartTod === 'day'
                        ? isEn
                          ? 'From noon to dusk… until the first lantern lights'
                          : 'Từ sáng tới chiều… rồi tối lửa tắt đèn'
                        : s3StartTod === 'dusk'
                          ? isEn
                            ? 'Through lantern night… to greet a new dawn'
                            : 'Qua đêm đèn dầu… đón bình minh mái mới'
                          : isEn
                            ? 'From night to morning… finished by golden dusk'
                            : 'Từ đêm tới sáng… chiều xuống nhà vừa xong'
                      : isEn
                        ? 'Lend a hand to raise the settlers’ first roof'
                        : 'Góp một tay cùng bà con dựng mái nhà đầu tiên'}
                </span>
                {s3BuildStep >= S3_BUILD_STEPS.length - 1 && (
                  <>
                    <span className="pt-s3-build-sep" aria-hidden="true">·</span>
                    <button type="button" className="pt-s3-build-action" onClick={handleS3Reset}>
                      {isEn ? '↺ Rebuild' : '↺ Dựng lại'}
                    </button>
                  </>
                )}
              </p>
            </div>
          </article>
        )}

        {beat4 && (
          <article className={`pt-copy ${sceneIdx === 3 ? 'is-active' : 'is-next'}`} aria-hidden={sceneIdx !== 3}>
            <span className="pt-era">
              <span className="pt-era-dot" aria-hidden="true" />
              <span>{getSceneMeta(3).act[langKey]} · {viText(beat4.era)}</span>
              <span className="pt-meta-rule" aria-hidden="true" />
            </span>
            <h2 className="pt-title">{viHeading(beat4.title)}</h2>
            <p className="pt-caption">{viText(beat4.caption)}</p>
            <div className="pt-s4-timeline">
              <div className="pt-s4-milestones" role="tablist" aria-label={isEn ? 'Nhà Lớn construction milestones' : 'Giai đoạn xây dựng Nhà Lớn Long Sơn'}>
                {NHALON_STAGES.map((st, idx) => (
                  <span key={st.id} className="pt-s4-ms-wrap">
                    {idx > 0 && <span className="pt-s4-ms-slash" aria-hidden="true">/</span>}
                    <button
                      type="button"
                      role="tab"
                      aria-selected={s4Stage === st.id}
                      className={`pt-s4-ms-btn${s4Stage === st.id ? ' is-active' : ''}`}
                      onClick={() => handleSelectS4Stage(st.id)}
                      title={isEn ? st.noteEn : st.note}
                    >
                      {st.year}
                    </button>
                  </span>
                ))}
              </div>
              <p className="pt-s4-stage-note">{isEn ? NHALON_STAGES[s4Stage]?.noteEn : NHALON_STAGES[s4Stage]?.note}</p>
            </div>
          </article>
        )}

        <div className="pt-bottom-plate" aria-hidden="true">
          <span className="pt-plate-line" />
          <span className="pt-plate-caption">{curMeta.plate[langKey]}</span>
          <span className="pt-plate-line" />
        </div>

        <div className="pt-moon-path" aria-hidden="true" />
        <div className="pt-dusk-motes" aria-hidden="true">
          {DUSK_MOTES.map((id) => (
            <span key={id} className={`pt-dusk-mote pt-dusk-mote--${id}`} />
          ))}
        </div>
        <div ref={firefliesRef} className="pt-fireflies" aria-hidden="true">
          {FIREFLIES.map((id) => (
            <span key={id} className={`pt-firefly pt-firefly--${id}`} />
          ))}
        </div>

        <div className="pt-tod-wash" aria-hidden="true" />
        <div className="pt-atmo-veil" aria-hidden="true" />
        {sceneIdx === 0 && !calmMode && <div className="pt-s1-morning-mist" aria-hidden="true" />}
        <div className="pt-shadowbox-lantern-mask" aria-hidden="true">
          <div ref={lanternRef} className="pt-shadowbox-backlight" />
        </div>
        <div className="pt-lightbox-lamp" aria-hidden="true" />
        <div className="pt-lightbox-frame" aria-hidden="true" />
        <div className="pt-proscenium-frame" aria-hidden="true">
          <img
            className="pt-proscenium-arch-img"
            src={`${ASSET_BASE}/pt-proscenium-slim.webp?v=3`}
            alt=""
            decoding="async"
          />
        </div>
        <div className="pt-grain" aria-hidden="true" />
      </section>

      <div ref={pageTurnRef} className="pt-page-turn" aria-hidden="true" />

      {cinemaPlaying && cinemaCaption && (
        <div className="pt-cinema-narration" role="status" aria-live="polite">
          <span key={cinemaCaption} className="pt-cinema-narration__line">{storyText(cinemaCaption)}</span>
        </div>
      )}

      {showEpilogue && !cinemaPlaying && sceneIdx === 3 && (
        <aside className="pt-epilogue-bar" aria-label={isEn ? 'Story epilogue' : 'Lời kết hành trình'}>
          <span className="pt-epilogue-bar__text">
            {storyText(
              isEn
                ? 'From wild mangrove estuary to Nhà Lớn — over a century of Long Sơn heritage.'
                : 'Từ cửa biển hoang sơ đến mái Nhà Lớn — hơn một thế kỷ nghĩa tình Long Sơn.'
            )}
          </span>
          <span className="pt-epilogue-bar__actions">
            <button
              type="button"
              className="pt-epilogue-bar__btn"
              onClick={() => {
                setShowEpilogue(false);
                goScene(0);
              }}
            >
              {isEn ? '↺ Replay Act I' : '↺ Xem lại từ Hồi I'}
            </button>
            {typeof onClose === 'function' && (
              <button type="button" className="pt-epilogue-bar__btn" onClick={onClose}>
                {isEn ? 'Back to story' : 'Về bài viết'}
              </button>
            )}
            <button
              type="button"
              className="pt-epilogue-bar__close"
              onClick={() => setShowEpilogue(false)}
              aria-label={isEn ? 'Dismiss' : 'Đóng'}
            >
              ×
            </button>
          </span>
        </aside>
      )}

      <PaperTheaterOverlays
        isEn={isEn}
        calmMode={calmMode}
        isStageReady={isStageReady}
        beats={beats}
        sceneIdx={sceneIdx}
        totalScenes={totalScenes}
        isTransitioning={isTransitioning}
        showGuide={showGuide}
        openHotspot={openHotspot}
        navRef={navRef}
        onCloseHotspot={() => setOpenHotspotId(null)}
        onSelectScene={(idx) => {
          stopCinema();
          setShowEpilogue(false);
          goScene(idx);
        }}
        onPrevScene={() => {
          stopCinema();
          setShowEpilogue(false);
          goScene((c) => c - 1);
        }}
        onNextScene={() => {
          stopCinema();
          setShowEpilogue(false);
          goScene((c) => c + 1);
        }}
      />

      {showGuide && isStageReady && doorsOpened && (
        <PaperTheaterGuide
          isEn={isEn}
          tod={tod}
          sceneIdx={sceneIdx}
          guideAnchors={guideAnchors}
          onDismiss={dismissGuide}
        />
      )}

      <KamishibaiButotaiDoors
        isStageReady={isStageReady}
        isEn={isEn}
        calmMode={calmMode}
        onPlayOpenSound={playButotaiOpen}
        onDoorsOpened={() => setDoorsOpened(true)}
      />

      {cinemaPlaying && (
        <div className={`pt-cinema-bar${cinemaPaused ? ' is-paused' : ''}`} aria-hidden="true">
          <span className="pt-cinema-bar__fill" />
        </div>
      )}

      <div ref={cursorRef} className="pt-cursor" aria-hidden="true">
        <span ref={cursorRingRef} className="pt-cursor__ring">
          <span className="pt-cursor__label">{isEn ? 'Tap' : 'Chạm'}</span>
        </span>
        <span ref={cursorDotRef} className="pt-cursor__dot" />
      </div>
    </div>,
    document.body
  );
});

export default FormationPaperTheater;
