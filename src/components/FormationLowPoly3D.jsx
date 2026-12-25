import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { buildLongSonRiverPaths, buildTerrainLayer } from './diorama/terrain';
import { buildForestAndWildlife } from './diorama/forest';
import { buildGheSamFleet } from './diorama/fleet';
import { buildBaTraoVillage } from './diorama/village';
import { createDioramaSoundscape } from './diorama/soundscape';
import { createTiltController } from './diorama/tiltController';
import FormationMobileStory from './FormationMobileStory';
import { useI18n } from '../i18n/I18nContext';
import '../styles/formation-lowpoly-3d.css';

gsap.registerPlugin(ScrollTrigger);

// Mỗi mốc lịch sử hiện ở đoạn nào của đường bay (0 → 1): camP là chỗ dừng khi bấm tới mốc đó,
// showFrom/showTo là đoạn hiện chữ. Gắn với đường ray camera nên để ở đây, không để trong nội dung.
const BEAT_RAIL = {
  wilderness: { camP: 0.02, showFrom: 0, showTo: 0.19 },
  departure: { camP: 0.44, showFrom: 0.37, showTo: 0.61 },
  'ba-trao-stilt': { camP: 0.82, showFrom: 0.74, showTo: 0.89 },
  'nha-lon-1910': { camP: 0.96, showFrom: 0.905, showTo: 1.01 },
};
// Điểm bấm trong cảnh: minP là lúc bắt đầu hiện, bounds là hộp bao vật thể trong toạ độ 3D.
const HOTSPOT_SPOTS = {
  'hs-nha-lon': { minP: 0.965, bounds: [[73.5, 0.35, -62.5], [85.8, 5.55, -62.5]] },
  'hs-stilt': { minP: 0.91, bounds: [[62.4, 0.25, -58.5], [70.8, 3.65, -58.5]] },
  'hs-ghe-sam': { minP: 0.83, bounds: [[54.4, 0.05, -57.0], [61.2, 3.15, -57.0]] },
};

const FormationLowPoly3D = memo(function FormationLowPoly3D({
  storyData,
  mobileDiorama,
  isModal = false,
  modeSwitch,
  onClose,
}) {
  const { t } = useI18n();
  const modalScrollRef = useRef(null);
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const canvasWrapRef = useRef(null);
  const dotBtnRefs = useRef([]);
  const horizonBandRef = useRef(null);
  const horizonItemRefs = useRef([]);
  const hotspotLayerRef = useRef(null);
  const hotspotRefs = useRef([]);
  const eraBadgeRef = useRef(null);
  const jumpVeilRef = useRef(null);
  const triggerRef = useRef(null);
  const scrollStateRef = useRef({ target: 0, current: 0 });
  const autoPlayRef = useRef(false);
  const holdDirRef = useRef(0); // -1 = holding Back, 0 = idle, +1 = holding Forward
  const jumpTimerRef = useRef(0);
  const jumpTweenRef = useRef(null);
  const soundscapeRef = useRef(null);
  const tiltCtrlRef = useRef(null);
  const userMutedRef = useRef(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [holdDir, setHoldDir] = useState(0);
  const [isSoundOn, setIsSoundOn] = useState(false);
  const [tiltStatus, setTiltStatus] = useState('unsupported');
  const [activeBeatIdx, setActiveBeatIdx] = useState(0);
  const activeBeatIdxRef = useRef(0);
  const [openHotspotId, setOpenHotspotId] = useState(null);
  const [isSceneReady, setIsSceneReady] = useState(false);
  const openHotspotIdRef = useRef(null);
  openHotspotIdRef.current = openHotspotId;
  const hoveredHotspotIdRef = useRef(null);
  const gazeHotspotIdRef = useRef(null);

  const beats = useMemo(() => (storyData?.beats ?? []).map((b) => ({ ...b, ...BEAT_RAIL[b.id] })), [storyData]);
  const hotspots = useMemo(
    () => (storyData?.hotspots ?? []).map((h) => ({ ...h, ...HOTSPOT_SPOTS[h.id] })),
    [storyData]
  );
  const beatsRef = useRef(beats);
  beatsRef.current = beats;
  const hotspotsRef = useRef(hotspots);
  hotspotsRef.current = hotspots;

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 899px)').matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-width: 899px)');
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const getScrollTop = useCallback(() => {
    if (isModal && modalScrollRef.current) return modalScrollRef.current.scrollTop;
    return window.scrollY;
  }, [isModal]);

  const setScrollTop = useCallback(
    (y) => {
      if (isModal && modalScrollRef.current) {
        modalScrollRef.current.scrollTop = y;
      } else {
        window.scrollTo({ top: y, behavior: 'instant' });
      }
    },
    [isModal]
  );

  useEffect(() => {
    if (!isModal) return undefined;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    const onEsc = (e) => {
      if (e.key === 'Escape' && typeof onClose === 'function') {
        onClose();
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onEsc);
    };
  }, [isModal, onClose]);

  const stopAutoPlay = useCallback(() => {
    if (autoPlayRef.current) {
      autoPlayRef.current = false;
      setIsAutoPlaying(false);
    }
  }, []);

  const handleToggleAutoPlay = useCallback(() => {
    const st = triggerRef.current;
    if (!st) return;
    if (autoPlayRef.current) {
      stopAutoPlay();
      return;
    }
    if (jumpTweenRef.current) {
      jumpTweenRef.current.kill();
      jumpTweenRef.current = null;
    }
    if (scrollStateRef.current.current >= 0.985) {
      setScrollTop(st.start);
      scrollStateRef.current.target = 0;
      scrollStateRef.current.current = 0;
    }
    autoPlayRef.current = true;
    setIsAutoPlaying(true);
    if (!userMutedRef.current && soundscapeRef.current) {
      soundscapeRef.current.setEnabled(true);
      setIsSoundOn(true);
    }
  }, [setScrollTop, stopAutoPlay]);

  const handleToggleSound = useCallback(() => {
    const sc = soundscapeRef.current;
    if (!sc) return;
    setIsSoundOn((prev) => {
      const next = !prev;
      userMutedRef.current = !next;
      sc.setEnabled(next);
      return next;
    });
  }, []);

  const handleToggleTilt = useCallback(() => {
    if (tiltCtrlRef.current) {
      tiltCtrlRef.current.toggle();
    }
  }, []);

  const handleJumpToBeat = useCallback(
    (idx, options = {}) => {
      const st = triggerRef.current;
      const beat = beatsRef.current[idx];
      if (!st || !beat) return;
      stopAutoPlay();
      if (jumpTweenRef.current) {
        jumpTweenRef.current.kill();
        jumpTweenRef.current = null;
      }
      window.clearTimeout(jumpTimerRef.current);

      const targetP = Math.min(1, Math.max(0, beat.camP ?? 0));
      const targetY = st.start + targetP * (st.end - st.start);
      const dist = Math.abs(targetP - scrollStateRef.current.current);

      if (options.smoothGlide || dist <= 0.14) {
        const proxy = { y: getScrollTop() };
        const dur = options.smoothGlide
          ? Math.max(1.15, Math.min(2.6, dist * 5.2))
          : 0.95;
        jumpTweenRef.current = gsap.to(proxy, {
          y: targetY,
          duration: dur,
          ease: 'power2.inOut',
          onUpdate: () => {
            setScrollTop(proxy.y);
            const span = Math.max(1, st.end - st.start);
            scrollStateRef.current.target = Math.min(1, Math.max(0, (proxy.y - st.start) / span));
          },
          onComplete: () => {
            jumpTweenRef.current = null;
          },
        });
        return;
      }

      const veilEl = jumpVeilRef.current;
      if (veilEl) {
        veilEl.classList.add('is-active');
        jumpTimerRef.current = window.setTimeout(() => {
          setScrollTop(targetY);
          scrollStateRef.current.target = targetP;
          scrollStateRef.current.current = targetP;
          jumpTimerRef.current = window.setTimeout(() => {
            veilEl.classList.remove('is-active');
          }, 90);
        }, 260);
      } else {
        setScrollTop(targetY);
        scrollStateRef.current.target = targetP;
        scrollStateRef.current.current = targetP;
      }
    },
    [getScrollTop, setScrollTop, stopAutoPlay]
  );

  const handleStepBeat = useCallback(
    (delta) => {
      const total = beatsRef.current.length;
      if (total <= 1) return;
      const nextIdx = Math.max(0, Math.min(total - 1, activeBeatIdxRef.current + delta));
      if (nextIdx === activeBeatIdxRef.current) return;
      activeBeatIdxRef.current = nextIdx;
      setActiveBeatIdx(nextIdx);
      handleJumpToBeat(nextIdx, { smoothGlide: true });
    },
    [handleJumpToBeat]
  );

  const stopHoldScroll = useCallback(() => {
    if (holdDirRef.current !== 0) {
      holdDirRef.current = 0;
      setHoldDir(0);
    }
  }, []);

  const startHoldScroll = useCallback(
    (dir) => {
      if (!triggerRef.current) return;
      stopAutoPlay();
      if (jumpTweenRef.current) {
        jumpTweenRef.current.kill();
        jumpTweenRef.current = null;
      }
      holdDirRef.current = dir;
      setHoldDir(dir);
    },
    [stopAutoPlay]
  );

  useEffect(() => {
    window.addEventListener('pointerup', stopHoldScroll);
    window.addEventListener('pointercancel', stopHoldScroll);
    window.addEventListener('blur', stopHoldScroll);
    return () => {
      window.removeEventListener('pointerup', stopHoldScroll);
      window.removeEventListener('pointercancel', stopHoldScroll);
      window.removeEventListener('blur', stopHoldScroll);
    };
  }, [stopHoldScroll]);

  useEffect(() => {
    if (isMobile && !isModal) return undefined;
    const sectionEl = sectionRef.current;
    const stageEl = stageRef.current;
    const wrapEl = canvasWrapRef.current;
    if (!sectionEl || !stageEl || !wrapEl) return undefined;

    let cancelled = false;
    let sceneCleanup = null;
    let rafInit1 = 0;
    let rafInit2 = 0;

    const computeFov = (w, h) => {
      const aspect = w / Math.max(1, h);
      if (aspect < 0.72) return 52;
      if (aspect < 1.0) return 49;
      return 44;
    };

    const initScene = () => {
      if (cancelled) return;
      const width = wrapEl.clientWidth || window.innerWidth;
      const height = wrapEl.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const paperColor = new THREE.Color(0xf5f1e8);
    scene.background = paperColor;
    scene.fog = new THREE.FogExp2(0xf5f1e8, 0.0155);

    const hemiLight = new THREE.HemisphereLight(0xfdfbf4, 0x4b5c43, 0.96);
    const dirLight = new THREE.DirectionalLight(0xfff6e5, 0.85);
    dirLight.position.set(-18, 28, 22);
    scene.add(hemiLight, dirLight);

    const camera = new THREE.PerspectiveCamera(computeFov(width, height), width / height, 0.2, 340);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    wrapEl.innerHTML = '';
    wrapEl.appendChild(renderer.domElement);

    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const loader = new THREE.TextureLoader();
    const disposables = [];
    const windTargets = [];
    const pulsingRings = [];
    const billboardTrees = [];

    const riverPaths = buildLongSonRiverPaths();
    const { waterShaderUniforms, ringTex, setMountainOpacity } = buildTerrainLayer({
      scene,
      disposables,
      riverPaths,
    });

    const forestSystem = buildForestAndWildlife({
      scene,
      loader,
      maxAniso,
      disposables,
      riverPaths,
      ringTex,
      windTargets,
      pulsingRings,
      billboardTrees,
      excludeFarZone: (x, z) =>
        (x > 37 && x < 125 && z < -32 && z > -110) ||
        (x > 14 && x < 125 && z < -62 && z > -110),
    });

    const fleetSystem = buildGheSamFleet({
      scene,
      loader,
      maxAniso,
      disposables,
      riverPaths,
      ringTex,
      egretTextures: forestSystem.egretTextures,
      windTargets,
    });

    const villageSystem = buildBaTraoVillage({
      scene,
      loader,
      maxAniso,
      disposables,
      windTargets,
      billboardTrees,
      hullShTex: fleetSystem.hullShTex,
      ringTex,
      egretTextures: forestSystem.egretTextures,
    });

    const era1SkyColor = new THREE.Color(0xf5f1e8);
    const era2SkyColor = new THREE.Color(0xf3ead8);
    const era3SkyColor = new THREE.Color(0xf7efe0);
    const liveSkyColor = new THREE.Color(0xf5f1e8);

    const camPosCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 1.55, 31.8),    // 0.00: Scene 1 water-level mangrove corridor
      new THREE.Vector3(0.0, 1.65, 22.4),    // 0.08: Deep Dolly-In under archway
      new THREE.Vector3(0.0, 3.40, 19.6),    // 0.16: Entering under canopy before rising
      new THREE.Vector3(-0.6, 8.90, 20.6),   // 0.24: Breaking above mangrove canopy
      new THREE.Vector3(-1.4, 14.0, 21.6),   // 0.32: Grand aerial vista over Long Sơn & Núi Nứa
      new THREE.Vector3(1.8, 14.8, 19.8),    // 0.39: Panoramic sweep before Mist Veil #1
      new THREE.Vector3(7.6, 9.4, 3.8),      // 0.46: Descending through morning mist into ~1900
      new THREE.Vector3(11.2, 6.0, -14.0),   // 0.53: Elevated 3/4 view revealing deep S-curve river + all 5 Ghe Sấm
      new THREE.Vector3(8.6, 5.8, -20.5),    // 0.59: Sweeping side-track keeping winding river corridor wide open
      new THREE.Vector3(6.2, 5.5, -24.5),    // 0.64: Clear elevated perspective showing river winding deep toward Núi Nứa
      new THREE.Vector3(24.5, 4.6, -31.5),   // 0.70: Original Cách C low curved sweep around mangrove bend + golden sun
      new THREE.Vector3(64.5, 6.2, -37.2),   // 0.76: Beat 1 & 2 — Camera sweeps right onto +16m shifted island!
      new THREE.Vector3(69.5, 6.8, -36.5),   // 0.82: Beat 2 finish — Stilt roofs settle & wood smoke rises
      new THREE.Vector3(76.2, 7.2, -37.0),   // 0.88: Beat 3 — Centered on Nhà Lớn (+16m island shift)
      new THREE.Vector3(75.8, 7.2, -33.5),   // 0.94: Beat 3 finish — Both terracotta roof tiers locked cleanly!
      new THREE.Vector3(74.2, 7.6, -29.6),   // 1.00: Beat 4 — Elevated 3/4 Grand Diorama Finale centered on island!
    ]);

    const camLookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 1.9, 12.0),
      new THREE.Vector3(0.0, 2.1, 4.0),
      new THREE.Vector3(0.0, 2.6, -10.0),
      new THREE.Vector3(0.0, 2.5, -26.0),
      new THREE.Vector3(0.0, 2.8, -48.0),
      new THREE.Vector3(2.8, 4.0, -64.0),
      new THREE.Vector3(4.5, 2.3, -36.0),
      new THREE.Vector3(0.4, 1.8, -38.0),
      new THREE.Vector3(-3.4, 1.9, -46.0),
      new THREE.Vector3(-5.2, 2.1, -54.0),
      new THREE.Vector3(46.0, 2.5, -58.0),   // Sweeping eyes right across the wide bay toward the village island
      new THREE.Vector3(67.2, 1.8, -59.5),   // Watching boats dock & stilt houses assemble
      new THREE.Vector3(71.0, 2.0, -60.5),   // Watching stilt roof & smoke
      new THREE.Vector3(77.5, 2.4, -63.5),   // Watching Nhà Lớn plinth -> timber frame -> body
      new THREE.Vector3(76.8, 2.6, -62.5),   // Watching completed Nhà Lớn & village courtyard
      new THREE.Vector3(75.5, 2.75, -61.8),  // Balanced 3/4 diorama composition centered on shifted island!
    ]);

    const scrollState = scrollStateRef.current;
    scrollState.target = 0;
    scrollState.current = 0;
    const mouseState = { tx: 0, ty: 0, cx: 0, cy: 0 };
    let isDisposed = false;
    const MAX_LOOK_YAW = 0.36;
    const lookState = { dragYaw: 0, currentYaw: 0 };
    const tiltCtrl = isMobile
      ? createTiltController({
          onStatusChange: (nextStatus) => {
            if (!isDisposed) setTiltStatus(nextStatus);
          },
        })
      : null;
    tiltCtrlRef.current = tiltCtrl;
    if (tiltCtrl) tiltCtrl.init();
    const basePos = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();
    const projMin = new THREE.Vector3();
    const projMax = new THREE.Vector3();
    let hotspotsShown = false;

    const onUserInterrupt = () => {
      if (autoPlayRef.current) {
        autoPlayRef.current = false;
        setIsAutoPlaying(false);
      }
    };
    const onKeyInterrupt = (e) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Space', 'Home', 'End'].includes(e.code)) {
        onUserInterrupt();
      }
    };

    let touchActive = false;
    let touchMode = null; // 'h' | 'v' | null
    let touchLastX = 0;
    let touchStartX = 0;
    let touchStartY = 0;

    const onTouchStartLook = (e) => {
      if (e.touches.length !== 1) return;
      touchActive = true;
      touchMode = null;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchLastX = touchStartX;
    };

    const onTouchMoveLook = (e) => {
      if (!touchActive || e.touches.length !== 1) return;
      const cx = e.touches[0].clientX;
      const cy = e.touches[0].clientY;
      if (!touchMode) {
        const adx = Math.abs(cx - touchStartX);
        const ady = Math.abs(cy - touchStartY);
        if (adx > 7 || ady > 7) {
          touchMode = adx > ady * 1.15 ? 'h' : 'v';
          if (touchMode === 'v') onUserInterrupt();
        }
      }
      if (touchMode === 'h') {
        if (e.cancelable) e.preventDefault();
        const dx = cx - touchLastX;
        touchLastX = cx;
        lookState.dragYaw = Math.max(
          -MAX_LOOK_YAW,
          Math.min(MAX_LOOK_YAW, lookState.dragYaw - dx * 0.0032)
        );
      } else if (touchMode === 'v' && isModal && modalScrollRef.current) {
        const dy = cy - touchStartY;
        if (dy > 0 && modalScrollRef.current.scrollTop <= 1 && e.cancelable) {
          e.preventDefault();
        }
      }
    };

    const onTouchEndLook = () => {
      touchActive = false;
      touchMode = null;
    };

    window.addEventListener('wheel', onUserInterrupt, { passive: true });
    window.addEventListener('keydown', onKeyInterrupt);
    const touchTarget = isModal && modalScrollRef.current ? modalScrollRef.current : stageEl;
    if (isMobile) {
      touchTarget.addEventListener('touchstart', onTouchStartLook, { passive: true });
      touchTarget.addEventListener('touchmove', onTouchMoveLook, { passive: false });
      touchTarget.addEventListener('touchend', onTouchEndLook, { passive: true });
      touchTarget.addEventListener('touchcancel', onTouchEndLook, { passive: true });
    } else {
      window.addEventListener('touchstart', onUserInterrupt, { passive: true });
    }

    const onMouseMove = (e) => {
      mouseState.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseState.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    let lastW = width;
    let lastH = height;
    const syncSize = () => {
      const w = wrapEl.clientWidth || window.innerWidth;
      const h = wrapEl.clientHeight || window.innerHeight;
      if (w <= 0 || h <= 0) return;
      if (w !== lastW || h !== lastH) {
        lastW = w;
        lastH = h;
        camera.fov = computeFov(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    };
    window.addEventListener('resize', syncSize);
    const vv = window.visualViewport;
    if (vv) vv.addEventListener('resize', syncSize);
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    if (resizeObserver) resizeObserver.observe(wrapEl);

    const scrollerEl = isModal ? modalScrollRef.current : undefined;
    let onModalScroll = null;
    if (isModal && scrollerEl) {
      scrollerEl.scrollTop = 0;
      onModalScroll = () => {
        const maxScroll = Math.max(1, scrollerEl.scrollHeight - scrollerEl.clientHeight);
        scrollState.target = Math.min(1, Math.max(0, scrollerEl.scrollTop / maxScroll));
      };
      scrollerEl.addEventListener('scroll', onModalScroll, { passive: true });
      triggerRef.current = {
        get start() {
          return 0;
        },
        get end() {
          return Math.max(1, scrollerEl.scrollHeight - scrollerEl.clientHeight);
        },
      };
    }

    const ctx = gsap.context(() => {
      if (!isModal) {
        triggerRef.current = ScrollTrigger.create({
          trigger: sectionEl,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          invalidateOnRefresh: true,
          refreshPriority: -1,
          onUpdate: (self) => {
            scrollState.target = self.progress;
          },
        });
      }
    }, sectionEl);

    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 300);

    const soundscape = createDioramaSoundscape();
    soundscapeRef.current = soundscape;

    let elapsed = 0;
    let lastFrameTime = 0;
    let rafId = 0;
    let isInView = true;
    let isTabVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let lastActiveIdx = -99;
    let lastHighlightIdx = -99;

    const startLoop = () => {
      if (isDisposed || rafId || !isInView || !isTabVisible) return;
      lastFrameTime = performance.now();
      rafId = window.requestAnimationFrame(animate);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const viewObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              isInView = Boolean(entry && entry.isIntersecting);
              soundscape.setFocusState(isInView, isTabVisible);
              if (isInView) startLoop();
              else stopLoop();
            },
            { rootMargin: '250px 0px' }
          )
        : null;
    if (viewObserver) viewObserver.observe(sectionEl);

    const onVisibility = () => {
      isTabVisible = !document.hidden;
      soundscape.setFocusState(isInView, isTabVisible);
      if (isTabVisible) startLoop();
      else stopLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const animate = () => {
      if (isDisposed || !isInView || !isTabVisible) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(animate);

      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0, (now - lastFrameTime) * 0.001));
      lastFrameTime = now;
      elapsed += dt;

      if (holdDirRef.current !== 0 && triggerRef.current) {
        const st = triggerRef.current;
        const dir = holdDirRef.current;
        const ratePerSec = 0.088;
        const nextP = Math.min(1, Math.max(0, scrollState.target + dir * ratePerSec * dt));
        const nextY = st.start + nextP * (st.end - st.start);
        setScrollTop(nextY);
        scrollState.target = nextP;
        if ((dir > 0 && nextP >= 0.999) || (dir < 0 && nextP <= 0.001)) {
          holdDirRef.current = 0;
          if (!isDisposed) setHoldDir(0);
        }
      } else if (autoPlayRef.current && triggerRef.current) {
        const st = triggerRef.current;
        const inReadingZone = lastActiveIdx >= 0;
        const ratePerSec = inReadingZone ? 0.031 : 0.054;
        const nextP = Math.min(1, scrollState.target + ratePerSec * dt);
        const nextY = st.start + nextP * (st.end - st.start);
        setScrollTop(nextY);
        scrollState.target = nextP;
        if (nextP >= 0.999) {
          autoPlayRef.current = false;
          setIsAutoPlaying(false);
        }
      }

      scrollState.current += (scrollState.target - scrollState.current) * 0.1;
      mouseState.cx += (mouseState.tx - mouseState.cx) * 0.06;
      mouseState.cy += (mouseState.ty - mouseState.cy) * 0.06;

      const p = Math.min(1, Math.max(0, scrollState.current));
      camPosCurve.getPointAt(p, basePos);
      camLookCurve.getPointAt(p, lookTarget);

      const currentBeats = beatsRef.current;
      if (currentBeats.length > 0) {
        let activeIdx = -1;
        let nearestIdx = 0;
        for (let i = 0; i < currentBeats.length; i += 1) {
          const b = currentBeats[i];
          const from = typeof b.showFrom === 'number' ? b.showFrom : (b.camP ?? 0) - 0.06;
          const to = typeof b.showTo === 'number' ? b.showTo : (b.camP ?? 0) + 0.14;
          if (p >= from && p <= to) {
            activeIdx = i;
          }
          if (p >= from) {
            nearestIdx = i;
          }
        }
        const highlightIdx = activeIdx >= 0 ? activeIdx : nearestIdx;
        if (activeIdx !== lastActiveIdx || highlightIdx !== lastHighlightIdx) {
          lastActiveIdx = activeIdx;
          lastHighlightIdx = highlightIdx;
          if (activeBeatIdxRef.current !== highlightIdx) {
            activeBeatIdxRef.current = highlightIdx;
            if (!isDisposed) setActiveBeatIdx(highlightIdx);
          }
          if (horizonBandRef.current) {
            horizonBandRef.current.classList.toggle('is-open', activeIdx >= 0);
          }
          for (let i = 0; i < currentBeats.length; i += 1) {
            const dotEl = dotBtnRefs.current[i];
            if (dotEl) {
              dotEl.classList.toggle('is-active', i === highlightIdx);
              dotEl.classList.toggle('is-passed', i < highlightIdx);
            }
            const hEl = horizonItemRefs.current[i];
            if (hEl) {
              hEl.classList.toggle('is-active', i === activeIdx);
            }
          }
          if (eraBadgeRef.current) {
            const ab = currentBeats[highlightIdx];
            if (ab) eraBadgeRef.current.textContent = ab.era;
          }
        }
      }

      camera.position.set(
        basePos.x + mouseState.cx * 0.42,
        basePos.y - mouseState.cy * 0.18,
        basePos.z
      );

      const tilt = tiltCtrl ? tiltCtrl.update(dt) : { x: 0, y: 0, active: false };
      const tiltX = tilt.x;
      const tiltY = tilt.y;
      if (isMobile) {
        const targetYaw = Math.max(
          -MAX_LOOK_YAW,
          Math.min(MAX_LOOK_YAW, lookState.dragYaw + tiltX * 0.28)
        );
        lookState.currentYaw += (targetYaw - lookState.currentYaw) * Math.min(1, dt * 8.0);

        const fwdX = lookTarget.x - camera.position.x;
        const fwdZ = lookTarget.z - camera.position.z;
        const fwdLen = Math.hypot(fwdX, fwdZ) || 1;
        const rightX = -fwdZ / fwdLen;
        const rightZ = fwdX / fwdLen;

        if (Math.abs(tiltX) > 0.0005 || Math.abs(tiltY) > 0.0005) {
          camera.position.x += rightX * tiltX * 0.55;
          camera.position.z += rightZ * tiltX * 0.55;
          camera.position.y = Math.max(1.15, camera.position.y + tiltY * 0.42);
          lookTarget.y += tiltY * 1.15;
        }

        if (Math.abs(lookState.currentYaw) > 0.0005) {
          const rfwdX = lookTarget.x - camera.position.x;
          const rfwdZ = lookTarget.z - camera.position.z;
          const cosY = Math.cos(lookState.currentYaw);
          const sinY = Math.sin(lookState.currentYaw);
          lookTarget.x = camera.position.x + (rfwdX * cosY - rfwdZ * sinY);
          lookTarget.z = camera.position.z + (rfwdX * sinY + rfwdZ * cosY);
        }
      }

      dirLight.position.set(
        -18 + tiltX * 9.5 + mouseState.cx * 4.0,
        28 + tiltY * 5.0 - mouseState.cy * 2.5,
        22 - tiltX * 4.0
      );

      camera.lookAt(lookTarget);

      const aerialBell = Math.sin(Math.min(1, Math.max(0, (p - 0.20) / 0.30)) * Math.PI);
      const scene3Tele = Math.max(0, Math.min(1, (p - 0.68) / 0.12));
      const portraitFovBoost = computeFov(lastW, lastH) - 44;
      const targetFov = 44 + portraitFovBoost + aerialBell * 3 - scene3Tele * 8;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }

      const veil1Norm = Math.max(0, Math.min(1, (p - 0.36) / 0.14));
      const mistSwell1 = Math.sin(veil1Norm * Math.PI);

      const bendNorm = Math.max(0, Math.min(1, (p - 0.65) / 0.10));
      const sunWash = Math.sin(bendNorm * Math.PI);

      const era2Blend = Math.max(0, Math.min(1, (p - 0.41) / 0.10));
      const era3Blend = Math.max(0, Math.min(1, (p - 0.67) / 0.08));
      liveSkyColor.copy(era1SkyColor).lerp(era2SkyColor, era2Blend).lerp(era3SkyColor, era3Blend);
      scene.background = liveSkyColor;
      scene.fog.color.copy(liveSkyColor);

      const baseFog = 0.0175 - aerialBell * 0.0125 - Math.max(0, (p - 0.47) / 0.18) * 0.0112;
      const targetBaseFog = Math.max(0.0046, baseFog) * (1 - scene3Tele * 0.16);
      scene.fog.density = targetBaseFog + mistSwell1 * (isMobile ? 0.024 : 0.044) + sunWash * 0.010;

      for (let i = 0; i < billboardTrees.length; i += 1) {
        const bt = billboardTrees[i];
        const rawYaw = Math.atan2(camera.position.x - bt.x, Math.max(5.0, camera.position.z - bt.z));
        bt.obj.rotation.y = Math.max(-bt.maxYaw, Math.min(bt.maxYaw, rawYaw));
      }

      waterShaderUniforms.uTime.value = elapsed;
      for (let i = 0; i < windTargets.length; i += 1) {
        windTargets[i].uTime.value = elapsed;
      }
      for (let i = 0; i < pulsingRings.length; i += 1) {
        const pr = pulsingRings[i];
        const pulse = 1.0 + Math.sin(elapsed * 1.45 + pr.phase) * 0.07;
        for (let j = 0; j < pr.ringMeshes.length; j += 1) {
          const base = pr.ringBases[j];
          pr.ringMeshes[j].scale.set(base.sx * pulse, base.sy * pulse, 1);
        }
      }

      const forestState = forestSystem.update(elapsed, camera.position);
      const { egretFrame } = forestState;

      const fleetIn = Math.max(0, Math.min(1, (p - 0.42) / 0.08));
      const fleetOut = 1 - Math.max(0, Math.min(1, (p - 0.65) / 0.06));
      fleetSystem.update(elapsed, egretFrame, {
        egretZoneAlpha: Math.max(0, Math.min(1, (p - 0.35) / 0.09)) * fleetOut,
        fleetReveal: fleetIn * fleetOut,
        fleetProgress: Math.max(0, Math.min(1, (p - 0.41) / 0.25)),
        cameraPos: camera.position,
      });

      const villageReveal = Math.max(0, Math.min(1, (p - 0.71) / 0.05));
      const dockProgress = Math.max(0, Math.min(1, (p - 0.76) / 0.08));
      const buildProgress = Math.max(0, Math.min(1, (p - 0.85) / 0.135));
      setMountainOpacity(1 - Math.max(0, Math.min(1, (p - 0.66) / 0.08)));
      const activeHighlightId =
        openHotspotIdRef.current || hoveredHotspotIdRef.current || gazeHotspotIdRef.current;
      villageSystem.update(elapsed, buildProgress, villageReveal, dockProgress, activeHighlightId);
      soundscape.update(p, buildProgress, elapsed, forestState);

      const showAnyHotspot = p >= 0.83;
      if (showAnyHotspot !== hotspotsShown) {
        hotspotsShown = showAnyHotspot;
        if (hotspotLayerRef.current) {
          hotspotLayerRef.current.classList.toggle('is-visible', showAnyHotspot);
        }
        if (!showAnyHotspot) {
          setOpenHotspotId(null);
          gazeHotspotIdRef.current = null;
        }
      }
      if (showAnyHotspot) {
        const hsList = hotspotsRef.current;
        let closestGazeId = null;
        let closestGazeDist = 0.42;
        const canGazeFocus =
          isMobile &&
          p >= 0.88 &&
          !openHotspotIdRef.current &&
          (tilt.active || Math.abs(lookState.currentYaw) > 0.02);

        for (let i = 0; i < hsList.length; i += 1) {
          const el = hotspotRefs.current[i];
          const hsItem = hsList[i];
          const b = hsItem?.bounds;
          if (!el || !b) continue;
          const isReady = p >= (hsItem.minP ?? 0.965);
          el.classList.toggle('is-ready', isReady);
          if (!isReady) {
            el.classList.remove('is-gaze-focus');
            if (openHotspotIdRef.current === hsItem.id) setOpenHotspotId(null);
            if (hoveredHotspotIdRef.current === hsItem.id) hoveredHotspotIdRef.current = null;
            continue;
          }
          projMin.set(b[0][0], b[0][1], b[0][2]).project(camera);
          projMax.set(b[1][0], b[1][1], b[1][2]).project(camera);
          const x1 = (projMin.x * 0.5 + 0.5) * 100;
          const x2 = (projMax.x * 0.5 + 0.5) * 100;
          const y1 = (-projMin.y * 0.5 + 0.5) * 100;
          const y2 = (-projMax.y * 0.5 + 0.5) * 100;
          const left = Math.min(x1, x2);
          const top = Math.min(y1, y2);
          const w = Math.max(4, Math.abs(x2 - x1));
          const h = Math.max(6, Math.abs(y2 - y1));
          el.style.left = `${left.toFixed(2)}%`;
          el.style.top = `${top.toFixed(2)}%`;
          el.style.width = `${w.toFixed(2)}%`;
          el.style.height = `${h.toFixed(2)}%`;

          if (canGazeFocus) {
            const cxNorm = (left + w * 0.5 - 50) / 50;
            const cyNorm = (top + h * 0.5 - 46) / 50;
            const dist = Math.hypot(cxNorm, cyNorm);
            if (dist < closestGazeDist) {
              closestGazeDist = dist;
              closestGazeId = hsItem.id;
            }
          }
        }

        gazeHotspotIdRef.current = closestGazeId;
        for (let i = 0; i < hsList.length; i += 1) {
          const el = hotspotRefs.current[i];
          if (el) {
            el.classList.toggle(
              'is-gaze-focus',
              Boolean(closestGazeId && hsList[i]?.id === closestGazeId)
            );
          }
        }
      }

      renderer.render(scene, camera);

      if (!hasSignaledReady) {
        hasSignaledReady = true;
        readyTimer = window.setTimeout(() => {
          if (!isDisposed) setIsSceneReady(true);
        }, 520);
      }
    };

    let hasSignaledReady = false;
    let readyTimer = window.setTimeout(() => {
      if (!isDisposed) setIsSceneReady(true);
    }, 1800);

    startLoop();

    return () => {
      isDisposed = true;
      stopLoop();
      window.clearTimeout(readyTimer);
      window.clearTimeout(refreshTimer);
      window.clearTimeout(jumpTimerRef.current);
      if (jumpTweenRef.current) {
        jumpTweenRef.current.kill();
        jumpTweenRef.current = null;
      }
      autoPlayRef.current = false;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', syncSize);
      if (vv) vv.removeEventListener('resize', syncSize);
      window.removeEventListener('wheel', onUserInterrupt);
      window.removeEventListener('touchstart', onUserInterrupt);
      window.removeEventListener('keydown', onKeyInterrupt);
      touchTarget.removeEventListener('touchstart', onTouchStartLook);
      touchTarget.removeEventListener('touchmove', onTouchMoveLook);
      touchTarget.removeEventListener('touchend', onTouchEndLook);
      touchTarget.removeEventListener('touchcancel', onTouchEndLook);
      document.removeEventListener('visibilitychange', onVisibility);
      if (resizeObserver) resizeObserver.disconnect();
      if (viewObserver) viewObserver.disconnect();
      if (scrollerEl && onModalScroll) {
        scrollerEl.removeEventListener('scroll', onModalScroll);
      }
      ctx.revert();
      triggerRef.current = null;
      soundscape.dispose();
      soundscapeRef.current = null;
      if (tiltCtrl) {
        tiltCtrl.dispose();
        tiltCtrlRef.current = null;
      }
      disposables.forEach((fn) => fn());
      scene.traverse((obj) => {
        if (obj.geometry && typeof obj.geometry.dispose === 'function') {
          obj.geometry.dispose();
        }
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m && typeof m.dispose === 'function') m.dispose();
          });
        }
      });
      renderer.dispose();
      try {
        renderer.forceContextLoss();
      } catch {
        // Ignore if context already lost
      }
      renderer.domElement?.remove();
    };
    };

    rafInit1 = window.requestAnimationFrame(() => {
      rafInit2 = window.requestAnimationFrame(() => {
        if (!cancelled) {
          sceneCleanup = initScene();
        }
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafInit1);
      window.cancelAnimationFrame(rafInit2);
      if (typeof sceneCleanup === 'function') {
        sceneCleanup();
      }
    };
  }, [isMobile, isModal, setScrollTop]);

  if (isMobile && !isModal) {
    return (
      <section className="flp-mobile-wrap" aria-label={t('flp.mobileLabel')}>
        <FormationMobileStory diorama={mobileDiorama} />
      </section>
    );
  }

  const stageContent = (
    <section
      ref={sectionRef}
      className={`flp-section ${isModal ? 'flp-section--modal' : ''}`}
      aria-label={t('flp.modalLabel')}
    >
      <div ref={stageRef} className="flp-stage">
        <div ref={canvasWrapRef} className="flp-canvas-wrap" />

        {isModal && (
          <div className="flp-modal-topbar">
            {typeof onClose === 'function' && (
              <button
                type="button"
                className="flp-modal-back-btn"
                onClick={onClose}
                aria-label={t('flp.backLabel')}
              >
                <span aria-hidden="true">←</span>
                <span>{t('flp.back')}</span>
              </button>
            )}
            {modeSwitch}
          </div>
        )}

        {beats.length > 0 && (
          <div className="flp-hud-chrome">
            <div ref={jumpVeilRef} className="flp-jump-veil" aria-hidden="true" />

            {hotspots.length > 0 && (
              <div ref={hotspotLayerRef} className="flp-hotspot-layer">
                {hotspots.map((hs, idx) => {
                  const isOpen = openHotspotId === hs.id;
                  return (
                    <div
                      key={hs.id}
                      ref={(el) => {
                        hotspotRefs.current[idx] = el;
                      }}
                      className={`flp-hotspot ${isOpen ? 'is-open' : ''}`}
                    >
                      <button
                        type="button"
                        className="flp-hotspot-zone"
                        onMouseEnter={() => {
                          hoveredHotspotIdRef.current = hs.id;
                        }}
                        onMouseLeave={() => {
                          if (hoveredHotspotIdRef.current === hs.id) hoveredHotspotIdRef.current = null;
                        }}
                        onFocus={() => {
                          hoveredHotspotIdRef.current = hs.id;
                        }}
                        onBlur={() => {
                          if (hoveredHotspotIdRef.current === hs.id) hoveredHotspotIdRef.current = null;
                        }}
                        onClick={() => setOpenHotspotId((prev) => (prev === hs.id ? null : hs.id))}
                        aria-expanded={isOpen}
                        aria-label={t('flp.exploreHotspot', { label: hs.label })}
                      >
                        <span className="flp-hotspot-tag">{hs.label}</span>
                      </button>

                      {isOpen && (
                        <div className="flp-hotspot-popover" role="dialog" aria-label={hs.label}>
                          <div className="flp-hotspot-head">
                            <span className="flp-hotspot-era">{hs.era}</span>
                            <button
                              type="button"
                              className="flp-hotspot-close"
                              onClick={() => setOpenHotspotId(null)}
                              aria-label={t('flp.closeNote')}
                            >
                              ×
                            </button>
                          </div>
                          <h4 className="flp-hotspot-title">{hs.label}</h4>
                          <p className="flp-hotspot-detail">{hs.detail}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div ref={horizonBandRef} className="flp-horizon-band is-open" aria-live="polite">
              <div className="flp-horizon-inner">
                {beats.map((beat, idx) => (
                  <article
                    key={beat.id}
                    ref={(el) => {
                      horizonItemRefs.current[idx] = el;
                    }}
                    className={`flp-horizon-item ${idx === 0 ? 'is-active' : ''}`}
                  >
                    <div className="flp-horizon-era-mask">
                      <span className="flp-horizon-era">{beat.era}</span>
                    </div>
                    <div className="flp-horizon-rule" aria-hidden="true" />
                    <div className="flp-horizon-copy">
                      <div className="flp-horizon-title-mask">
                        <h3 className="flp-horizon-title">{beat.title}</h3>
                      </div>
                      <p className="flp-horizon-caption">{beat.caption}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <nav className="flp-dot-rail flp-dot-rail--right" aria-label={t('flp.timelineLabel')}>
              <button
                type="button"
                className={`flp-autoplay-btn ${isAutoPlaying ? 'is-playing' : ''}`}
                onClick={handleToggleAutoPlay}
                aria-label={isAutoPlaying ? t('flp.autoPauseLabel') : t('flp.autoPlayLabel')}
                title={isAutoPlaying ? t('flp.autoPauseTitle') : t('flp.autoPlayTitle')}
              >
                {isAutoPlaying ? (
                  <svg viewBox="0 0 14 14" width="11" height="11" aria-hidden="true">
                    <rect x="2.5" y="2" width="3" height="10" rx="0.8" fill="currentColor" />
                    <rect x="8.5" y="2" width="3" height="10" rx="0.8" fill="currentColor" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 14 14" width="11" height="11" aria-hidden="true">
                    <path d="M3.2 2.2 L11.8 7 L3.2 11.8 Z" fill="currentColor" />
                  </svg>
                )}
              </button>
              <button
                type="button"
                className={`flp-autoplay-btn ${isSoundOn ? 'is-playing' : ''}`}
                onClick={handleToggleSound}
                aria-label={isSoundOn ? t('flp.soundOffLabel') : t('flp.soundOnLabel')}
                title={isSoundOn ? t('flp.soundOffTitle') : t('flp.soundOnTitle')}
              >
                {isSoundOn ? (
                  <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                    <path d="M2.5 6.2v3.6h2.7l3.6 3V3.2l-3.6 3H2.5z" fill="currentColor" />
                    <path d="M11.2 5.2a3.8 3.8 0 0 1 0 5.6M13 3.4a6.4 6.4 0 0 1 0 9.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" fill="none" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                    <path d="M2.5 6.2v3.6h2.7l3.6 3V3.2l-3.6 3H2.5z" fill="currentColor" />
                    <path d="M11.2 5.6l3.4 4.8M14.6 5.6l-3.4 4.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  </svg>
                )}
              </button>
              {isMobile && tiltStatus !== 'unsupported' && (
                <button
                  type="button"
                  className={`flp-autoplay-btn ${tiltStatus === 'active' ? 'is-playing' : ''}`}
                  onClick={handleToggleTilt}
                  aria-label={
                    tiltStatus === 'active' ? t('flp.tiltOffLabel') : t('flp.tiltOnLabel')
                  }
                  title={
                    tiltStatus === 'active' ? t('flp.tiltActiveTitle') : t('flp.tiltOnLabel')
                  }
                >
                  <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                    <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.35" />
                    <polygon points="8,3.6 9.8,8 8,12.4 6.2,8" fill="currentColor" />
                  </svg>
                </button>
              )}
              <span className="flp-rail-divider" aria-hidden="true" />
              <button
                type="button"
                className="flp-step-btn"
                onClick={() => handleStepBeat(-1)}
                disabled={activeBeatIdx <= 0}
                aria-label={t('flp.prevLabel')}
                title={t('flp.prevTitle')}
              >
                <svg viewBox="0 0 14 14" width="12" height="12" aria-hidden="true">
                  <path
                    d="M8.8 3.2 L4.8 7 L8.8 10.8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <div className="flp-dot-list">
                {beats.map((beat, idx) => (
                  <button
                    key={beat.id}
                    type="button"
                    ref={(el) => {
                      dotBtnRefs.current[idx] = el;
                    }}
                    className={`flp-dot-btn ${idx === 0 ? 'is-active' : ''}`}
                    onClick={() => handleJumpToBeat(idx)}
                    aria-label={`${beat.era}: ${beat.title}`}
                    title={beat.era}
                  >
                    <span className="flp-dot-core" />
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="flp-step-btn"
                onClick={() => handleStepBeat(1)}
                disabled={activeBeatIdx >= beats.length - 1}
                aria-label={t('flp.nextLabel')}
                title={t('flp.nextTitle')}
              >
                <svg viewBox="0 0 14 14" width="12" height="12" aria-hidden="true">
                  <path
                    d="M5.2 3.2 L9.2 7 L5.2 10.8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <span ref={eraBadgeRef} className="flp-era-pill">
                {beats[0]?.era}
              </span>
            </nav>

            {isMobile && (
              <div className="flp-mobile-glide-pad" aria-label={t('flp.glidePadLabel')}>
                <button
                  type="button"
                  className={`flp-glide-btn ${holdDir > 0 ? 'is-holding' : ''}`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    startHoldScroll(1);
                  }}
                  onPointerUp={stopHoldScroll}
                  onPointerCancel={stopHoldScroll}
                  onPointerLeave={stopHoldScroll}
                  onContextMenu={(e) => e.preventDefault()}
                  aria-label={t('flp.holdForward')}
                  title={t('flp.holdForward')}
                >
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                    <path
                      d="M4.2 9.8 L8 6 L11.8 9.8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <span className="flp-glide-divider" aria-hidden="true" />
                <button
                  type="button"
                  className={`flp-glide-btn ${holdDir < 0 ? 'is-holding' : ''}`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    startHoldScroll(-1);
                  }}
                  onPointerUp={stopHoldScroll}
                  onPointerCancel={stopHoldScroll}
                  onPointerLeave={stopHoldScroll}
                  onContextMenu={(e) => e.preventDefault()}
                  aria-label={t('flp.holdBackLabel')}
                  title={t('flp.holdBackTitle')}
                >
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                    <path
                      d="M4.2 6.2 L8 10 L11.8 6.2"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flp-scroll-runway" aria-hidden="true" />
    </section>
  );

  if (isModal && typeof document !== 'undefined') {
    return createPortal(
      <div
        ref={modalScrollRef}
        className="flp-modal-overlay"
        data-lenis-prevent
        data-lenis-prevent-wheel
        data-lenis-prevent-touch
        role="dialog"
        aria-modal="true"
        aria-label={t('flp.exploreLabel')}
      >
        <div
          className={`flp-modal-loader ${isSceneReady ? 'is-ready' : ''}`}
          aria-hidden={isSceneReady}
        >
          <div className="flp-modal-loader__inner">
            <div className="flp-modal-loader__ring" aria-hidden="true" />
            <span className="flp-modal-loader__kicker">Long Sơn · 1900 – 1929</span>
            <p className="flp-modal-loader__text">{t('general.loaderText')}</p>
          </div>
        </div>
        {stageContent}
      </div>,
      document.body
    );
  }

  return stageContent;
});

export default FormationLowPoly3D;
