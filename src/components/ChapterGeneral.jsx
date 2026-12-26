import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import BarefootTrail from './BarefootTrail';
import SplitNumber from './SplitNumber';
import FormationHistory from './FormationHistory';
import LongSonCartographyPlate from './general/LongSonCartographyPlate';
import ChronicleRewindSpread from './general/ChronicleRewindSpread';
import { CHRONICLE_START_YEAR, DEFAULT_HISTORY_END_YEAR } from './general/chronicleRewindData';
import { useI18n } from '../i18n/I18nContext';
import '../styles/formation-lowpoly-3d.css';
import '../styles/ch1-booklet.css';
import '../styles/ch1-chrono-spread.css';

const FormationLowPoly3D = lazy(() => import('./FormationLowPoly3D'));
const FormationPaperTheater = lazy(() => import('./FormationPaperTheater'));

const EXPLORE_MODE_KEY = 'ls-explore-mode-pref';

const TERRAIN_TIERS = {
  vi: [
    { roman: 'I', name: 'Đỉnh Núi Nứa', meta: '138 m · Chắn gió Đông' },
    { roman: 'II', name: 'Đai rừng đước', meta: 'Rạch triều ngập mặn' },
    { roman: 'III', name: 'Ba nhánh sông', meta: 'Chà Và · Rạng · Dinh' },
  ],
  en: [
    { roman: 'I', name: 'Núi Nứa Ridge', meta: '138 m · Windward shield' },
    { roman: 'II', name: 'Mangrove Belt', meta: 'Intertidal creek network' },
    { roman: 'III', name: 'Three Rivers', meta: 'Chà Và · Rạng · Dinh' },
  ],
};

function readSavedExploreMode() {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.sessionStorage.getItem(EXPLORE_MODE_KEY);
    return saved === '2d' || saved === '3d' ? saved : null;
  } catch {
    return null;
  }
}

function saveExploreMode(mode) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(EXPLORE_MODE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}

gsap.registerPlugin(ScrollTrigger);

const SaddleStitchSpine = memo(function SaddleStitchSpine() {
  return (
    <div className="ch1-spine-binding" aria-hidden="true">
      <div className="ch1-spine-crease" />
      <svg className="ch1-spine-stitches" viewBox="0 0 24 720" fill="none" preserveAspectRatio="none">
        {/* Đường rãnh gấp giấy dọc chính giữa gáy */}
        <line x1="12" y1="0" x2="12" y2="720" stroke="rgba(78, 62, 44, 0.22)" strokeWidth="1" />

        {/* 3 mũi khâu chỉ đỏ son thủ công (saddle-stitch) */}
        {[
          [92, 168],
          [316, 404],
          [552, 628],
        ].map(([y1, y2], idx) => (
          <g key={idx}>
            <circle cx="12" cy={y1} r="2.1" fill="rgba(52, 34, 22, 0.52)" />
            <circle cx="12" cy={y2} r="2.1" fill="rgba(52, 34, 22, 0.52)" />
            <path
              d={`M 12 ${y1} C 10.6 ${(y1 + y2) * 0.5}, 13.4 ${(y1 + y2) * 0.5}, 12 ${y2}`}
              stroke="#8F3720"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              d={`M 12 ${y1 + 2} L 12 ${y2 - 2}`}
              stroke="#D89A82"
              strokeWidth="0.65"
              strokeDasharray="2.5 2.5"
              opacity="0.7"
            />
          </g>
        ))}
      </svg>

      {/* Đuôi sợi chỉ khâu thừa thả nhẹ dưới chân gáy sổ */}
      <svg className="ch1-spine-thread-tail" viewBox="0 0 28 46" fill="none">
        <path
          d="M 14 0 C 14 12, 9 22, 12 34 C 13.5 39, 17 42, 15.5 45"
          stroke="#8F3720"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M 14 0 C 15 10, 19 19, 17 29"
          stroke="#A6462C"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.82"
        />
      </svg>
    </div>
  );
});

const EntryPostmarkStamp = memo(function EntryPostmarkStamp({
  isEn,
  dateLabel,
  stampBtnRef,
  onRestamp,
}) {
  return (
    <button
      ref={stampBtnRef}
      type="button"
      className="ch1-entry-stamp"
      onClick={onRestamp}
      title={isEn ? 'Click to stamp again' : 'Bấm để đóng lại dấu lưu niệm'}
      aria-label={isEn ? 'Restamp Long Son arrival postmark' : 'Đóng lại dấu lưu niệm đặt chân lên đảo Long Sơn'}
    >
      <svg viewBox="0 0 168 168" fill="none" aria-hidden="true">
        <defs>
          <path id="ch1StampTopArc" d="M 24,84 A 60,60 0 1,1 144,84" />
          <path id="ch1StampBotArc" d="M 18,84 A 66,66 0 0,0 150,84" />
          {/* Mặt nạ hạt mực in khắc gỗ/cao su tự nhiên trên giấy thô */}
          <mask id="ch1StampInkGrain">
            <rect width="168" height="168" fill="#FFFFFF" />
            <circle cx="34" cy="46" r="1.4" fill="#000000" opacity="0.45" />
            <circle cx="128" cy="38" r="1.8" fill="#000000" opacity="0.4" />
            <circle cx="142" cy="96" r="1.5" fill="#000000" opacity="0.48" />
            <circle cx="48" cy="126" r="1.7" fill="#000000" opacity="0.42" />
            <circle cx="96" cy="24" r="1.3" fill="#000000" opacity="0.38" />
            <circle cx="114" cy="136" r="1.6" fill="#000000" opacity="0.44" />
            <path d="M 18 72 L 32 68 M 132 112 L 149 108 M 62 146 L 76 149" stroke="#000000" strokeWidth="1.1" opacity="0.34" />
          </mask>
        </defs>

        <g mask="url(#ch1StampInkGrain)">
          <circle cx="84" cy="84" r="77" stroke="currentColor" strokeWidth="2.35" />
          <circle cx="84" cy="84" r="71.5" stroke="currentColor" strokeWidth="0.95" strokeDasharray="3.2 2.8" />
          <circle cx="84" cy="84" r="47.5" stroke="currentColor" strokeWidth="1.25" />

          <text fontSize="9.8" fontWeight="600" letterSpacing="2.3" fill="currentColor">
            <textPath href="#ch1StampTopArc" startOffset="50%" textAnchor="middle">
              {isEn ? 'LONG SƠN ISLAND · ESTUARY' : 'XÃ ĐẢO LONG SƠN · CỬA BIỂN'}
            </textPath>
          </text>
          <text fontSize="8.6" fontWeight="500" letterSpacing="1.9" fill="currentColor">
            <textPath href="#ch1StampBotArc" startOffset="50%" textAnchor="middle">
              {isEn ? 'CHÀ VÀ GATEWAY · 10°27′N' : 'CỬA SÔNG CHÀ VÀ · 10°27′B'}
            </textPath>
          </text>

          {/* Ký hiệu mũi ghe & sóng cửa sông nhỏ chính giữa trên dòng chữ */}
          <path
            d="M 73 56 Q 84 60 95 56 M 84 46 L 84 56 M 84 47.5 L 91 54.5 L 84 54.5"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <line x1="43" y1="69" x2="125" y2="69" stroke="currentColor" strokeWidth="1" opacity="0.78" />
          <text x="84" y="85.5" textAnchor="middle" fontSize="11.6" fontWeight="700" letterSpacing="1.7" fill="currentColor">
            {isEn ? 'ARRIVED' : 'ĐÃ ĐẶT CHÂN'}
          </text>
          <line x1="43" y1="93" x2="125" y2="93" stroke="currentColor" strokeWidth="1" opacity="0.78" />
          <text x="84" y="107.5" textAnchor="middle" fontSize="8.3" fontWeight="600" letterSpacing="1.15" fill="currentColor">
            {dateLabel}
          </text>
        </g>
      </svg>
    </button>
  );
});

const HankoWoodblockSeal = memo(function HankoWoodblockSeal() {
  return (
    <span className="ch1-hanko-stamp" aria-hidden="true">
      <svg viewBox="0 0 56 56" fill="none">
        <defs>
          <mask id="ch1HankoGrain">
            <rect width="56" height="56" fill="#FFFFFF" />
            <circle cx="11" cy="14" r="1.1" fill="#000000" opacity="0.42" />
            <circle cx="44" cy="39" r="1.3" fill="#000000" opacity="0.38" />
            <path d="M 6 31 L 13 29 M 39 11 L 48 13" stroke="#000000" strokeWidth="0.9" opacity="0.32" />
          </mask>
        </defs>
        <g mask="url(#ch1HankoGrain)">
          <rect x="3" y="3" width="50" height="50" rx="2.5" stroke="currentColor" strokeWidth="2.3" />
          <rect x="6.5" y="6.5" width="43" height="43" rx="1.2" stroke="currentColor" strokeWidth="0.8" opacity="0.72" />
          <line x1="6.5" y1="28" x2="49.5" y2="28" stroke="currentColor" strokeWidth="0.75" opacity="0.55" />
          <text x="28" y="22.5" textAnchor="middle" className="ch1-hanko-svg-txt">LONG</text>
          <text x="28" y="42" textAnchor="middle" className="ch1-hanko-svg-txt">SƠN</text>
        </g>
      </svg>
    </span>
  );
});

const ChapterGeneral = memo(function ChapterGeneral({
  generalInfo,
  folioPillsRef,
  onOpenDossier,
  onNavigate,
  onOpenMap,
}) {
  const { t, lang } = useI18n();
  const isEn = lang === 'en';
  const [isImmersiveOpen, setIsImmersiveOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    const mode = new URLSearchParams(window.location.search).get('history');
    return mode === '2d' || mode === '3d';
  });
  const [immersiveMode, setImmersiveMode] = useState(() => {
    if (typeof window === 'undefined') return '3d';
    const mode = new URLSearchParams(window.location.search).get('history');
    if (mode === '2d' || mode === '3d') return mode;
    return readSavedExploreMode() || '3d';
  });
  const [showModePrompt, setShowModePrompt] = useState(false);
  const [isMobileBook, setIsMobileBook] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 959px)').matches : false
  );
  const [activeStat, setActiveStat] = useState(null);

  const portalStageRef = useRef(null);
  const historyShellRef = useRef(null);
  const bookSceneRef = useRef(null);
  const stampBtnRef = useRef(null);
  const scrollTriggerRef = useRef(null);
  const chronoSpreadRef = useRef(null);
  const replayChronoRef = useRef(null);

  const stampDateLabel = useMemo(() => {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    return `${dd} · ${mm} · ${yyyy}`;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-width: 959px)');
    const onChange = (e) => setIsMobileBook(e.matches);
    setIsMobileBook(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!showModePrompt) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setShowModePrompt(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [showModePrompt]);

  // Ánh sáng đèn bàn giấy di chuyển mượt theo chuột trên mặt trang mở
  useEffect(() => {
    const sceneEl = bookSceneRef.current;
    if (!sceneEl || isMobileBook) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;

    let tx = 0.5;
    let ty = 0.38;
    let cx = 0.5;
    let cy = 0.38;
    let rafId = 0;

    const tick = () => {
      cx += (tx - cx) * 0.09;
      cy += (ty - cy) * 0.09;
      sceneEl.style.setProperty('--book-lx', `${(cx * 100).toFixed(1)}%`);
      sceneEl.style.setProperty('--book-ly', `${(cy * 100).toFixed(1)}%`);
      if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const onMove = (e) => {
      const r = sceneEl.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      tx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      ty = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    const onLeave = () => {
      tx = 0.5;
      ty = 0.38;
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    sceneEl.addEventListener('pointermove', onMove, { passive: true });
    sceneEl.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      sceneEl.removeEventListener('pointermove', onMove);
      sceneEl.removeEventListener('pointerleave', onLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isMobileBook]);

  // Nhảy mượt tới mốc tiến độ cuốn sổ khi bấm nút "Mở tờ gấp" hoặc "Lật trang 02 / Về trang 01"
  const scrollToBookProgress = useCallback((targetProgress) => {
    const st = scrollTriggerRef.current;
    if (!st || typeof window === 'undefined') return;
    const targetY = st.start + (st.end - st.start) * targetProgress;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, []);

  const scrollToHistory = useCallback(() => {
    const el = historyShellRef.current;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const jumpToHistoryBeat = useCallback((beatProgress) => {
    const shell = historyShellRef.current;
    if (!shell || typeof window === 'undefined') return;
    const fhx = shell.querySelector('.fhx') || shell;
    const rect = fhx.getBoundingClientRect();
    const topAbs = rect.top + window.scrollY;
    const scrollable = Math.max(0, fhx.offsetHeight - window.innerHeight);
    const targetY = topAbs + scrollable * beatProgress;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, []);

  const handleRequestChronoReplay = useCallback(() => {
    if (typeof replayChronoRef.current === 'function') {
      replayChronoRef.current();
    }
  }, []);

  // Tương tác đóng lại con dấu đặt chân
  const handleRestamp = useCallback(() => {
    const el = stampBtnRef.current;
    if (!el) return;
    const nextAngle = -14 + Math.random() * 6;
    gsap.killTweensOf(el);
    gsap.fromTo(
      el,
      { scale: 1.34, opacity: 0.42, rotate: nextAngle - 8 },
      {
        scale: 0.94,
        opacity: 0.92,
        rotate: nextAngle,
        duration: 0.14,
        ease: 'power3.in',
        onComplete: () => {
          gsap.to(el, { scale: 1, opacity: 0.86, duration: 0.2, ease: 'back.out(2.2)' });
        },
      }
    );
    try {
      const sfx = new Audio('/audio/paper-theater/page-turn.mp3');
      sfx.volume = 0.18;
      sfx.play().catch(() => {});
    } catch {
      // Ignore audio restrictions
    }
  }, []);

  const selectImmersiveMode = useCallback((mode) => {
    saveExploreMode(mode);
    setImmersiveMode(mode);
  }, []);

  const chooseModeAndOpen = useCallback((mode) => {
    saveExploreMode(mode);
    setImmersiveMode(mode);
    setShowModePrompt(false);
    setIsImmersiveOpen(true);
  }, []);

  useEffect(() => {
    const portalEl = portalStageRef.current;
    if (!portalEl) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 960px)', () => {
      // One-shot ink & stamp reveals triggered on entering each spread
      let p1Activated = false;
      let p2Activated = false;

      const p1StampTl = gsap.timeline({ paused: true });
      p1StampTl
        .fromTo(
          '.ch1-headline-brush-path',
          { strokeDashoffset: 102 },
          { strokeDashoffset: 0, duration: 0.62, ease: 'power2.out' },
          0
        )
        .fromTo(
          '.ch1-entry-stamp',
          { scale: 1.48, opacity: 0, rotate: -22 },
          { scale: 0.95, opacity: 0.92, rotate: -11, duration: 0.2, ease: 'power3.in' },
          0.14
        )
        .to(
          '.ch1-entry-stamp',
          { scale: 1, opacity: 0.85, duration: 0.24, ease: 'back.out(2.2)' },
          0.34
        );

      const p2RevealTl = gsap.timeline({ paused: true });
      p2RevealTl
        .fromTo(
          '.ch1-p2-reveal',
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, stagger: 0.06, duration: 0.48, ease: 'power2.out' },
          0
        )
        .fromTo(
          '.ch1-hanko-stamp',
          { scale: 1.45, opacity: 0, rotate: -16 },
          { scale: 0.95, opacity: 0.92, rotate: -4, duration: 0.18, ease: 'power3.in' },
          0.26
        )
        .to(
          '.ch1-hanko-stamp',
          { scale: 1, opacity: 0.88, duration: 0.22, ease: 'back.out(2)' },
          0.44
        );

      // Keep Spread 01 typography crisp and unclipped during scroll
      gsap.set(['.ch1-portal-kicker', '.ch1-line-inner', '.ch1-portal-copy'], {
        opacity: 1,
        y: 0,
        yPercent: 0,
      });

      const bookEl = portalEl.querySelector('.ch1-book');
      const dissolveProxy = { v: 0 };
      const applyBookDissolve = () => {
        if (bookEl) bookEl.style.setProperty('--p3-dissolve', dissolveProxy.v.toFixed(4));
      };

      const getChronoBounds = () => ({
        start: chronoSpreadRef.current?.startYear ?? CHRONICLE_START_YEAR,
        end: chronoSpreadRef.current?.endYear ?? DEFAULT_HISTORY_END_YEAR,
      });

      const yearObj = { val: CHRONICLE_START_YEAR };

      replayChronoRef.current = () => {
        const { start, end } = getChronoBounds();
        yearObj.val = start;
        chronoSpreadRef.current?.resetStart();
        gsap.to(yearObj, {
          val: end,
          duration: 0.95,
          ease: 'power2.inOut',
          onUpdate: () => chronoSpreadRef.current?.setYear(yearObj.val),
        });
      };

      const syncOneShotStamps = (tlP) => {
        if (tlP >= 0.2 && !p1Activated) {
          p1Activated = true;
          p1StampTl.timeScale(1).play();
        } else if (tlP < 0.14 && p1Activated) {
          p1Activated = false;
          p1StampTl.timeScale(1.6).reverse();
        }

        if (tlP >= 0.48 && !p2Activated) {
          p2Activated = true;
          p2RevealTl.timeScale(1).play();
        } else if (tlP < 0.42 && p2Activated) {
          p2Activated = false;
          p2RevealTl.timeScale(1.6).reverse();
        }
      };

      // Unified single scroll timeline with magnetic snap across [Cover, Spread 01, Spread 02, Spread 03]
      const ch1BookTl = gsap.timeline({
        onUpdate: () => syncOneShotStamps(ch1BookTl.progress()),
        scrollTrigger: {
          trigger: portalEl,
          start: 'top 84%',
          end: 'bottom 90%',
          scrub: 0.32,
          invalidateOnRefresh: true,
          snap: {
            snapTo: [0, 0.3, 0.58, 0.95],
            directional: false,
            inertia: false,
            delay: 0.14,
            duration: { min: 0.72, max: 1.35 },
            ease: 'power1.inOut',
          },
          onRefresh: () => syncOneShotStamps(ch1BookTl.progress()),
        },
      });

      scrollTriggerRef.current = ch1BookTl.scrollTrigger;

      // 0.00-0.06 Cover settle | 0.06-0.20 Spread 01 | 0.36-0.48 Spread 02 | 0.64-0.94 Spread 03 rewind & dissolve
      ch1BookTl
        .fromTo(
          '.ch1-book',
          { xPercent: -25, y: 20, scale: 0.98 },
          { xPercent: -25, y: 0, scale: 1, ease: 'power2.out', duration: 0.06 },
          0
        )
        .to(
          '.ch1-book',
          { xPercent: 0, ease: 'power2.inOut', duration: 0.14 },
          0.06
        )
        .fromTo(
          '.ch1-book-shadow',
          { scaleX: 0.5 },
          { scaleX: 1, ease: 'power2.inOut', duration: 0.14 },
          0.06
        )
        .fromTo(
          '.ch1-flat-cover',
          { scaleX: 1, filter: 'brightness(1)' },
          { scaleX: 0, filter: 'brightness(0.93)', ease: 'power2.in', duration: 0.07 },
          0.06
        )
        .fromTo(
          '.ch1-turn-shadow--p1',
          { opacity: 0.34, xPercent: -18 },
          { opacity: 0, xPercent: 36, ease: 'power2.out', duration: 0.1 },
          0.115
        )
        .set('.ch1-flat-cover', { autoAlpha: 0 }, 0.13)
        .fromTo(
          '.ch1-p1-left',
          { scaleX: 0, filter: 'brightness(0.93)' },
          { scaleX: 1, filter: 'brightness(1)', ease: 'power2.out', duration: 0.07 },
          0.13
        )
        .fromTo(
          '.ch1-spine-binding',
          { opacity: 0 },
          { opacity: 1, ease: 'power2.out', duration: 0.07 },
          0.13
        )
        .fromTo(
          '.ch1-spine-thread-tail',
          { scaleY: 0, rotate: -8 },
          { scaleY: 1, rotate: 0, ease: 'back.out(1.7)', duration: 0.07 },
          0.155
        )
        // Lật sang Cặp Trang 02
        .fromTo(
          '.ch1-p1-right',
          { scaleX: 1, filter: 'brightness(1)' },
          { scaleX: 0, filter: 'brightness(0.92)', ease: 'power2.in', duration: 0.06 },
          0.36
        )
        .to(
          '.ch1-spine-thread-tail',
          { rotate: 10, duration: 0.04, yoyo: true, repeat: 1, ease: 'sine.inOut' },
          0.395
        )
        .set('.ch1-p1-right', { autoAlpha: 0 }, 0.42)
        .fromTo(
          '.ch1-p2-left',
          { scaleX: 0, filter: 'brightness(0.92)' },
          { scaleX: 1, filter: 'brightness(1)', ease: 'power2.out', duration: 0.06 },
          0.42
        )
        .fromTo(
          '.ch1-turn-shadow--p2',
          { opacity: 0.3, xPercent: 18 },
          { opacity: 0, xPercent: -32, ease: 'power2.out', duration: 0.09 },
          0.42
        )
        // Lật sang Cặp Trang 03 (0.64 → 0.72)
        .fromTo(
          '.ch1-p2-right',
          { scaleX: 1, filter: 'brightness(1)' },
          { scaleX: 0, filter: 'brightness(0.92)', ease: 'power2.in', duration: 0.04 },
          0.64
        )
        .to(
          '.ch1-spine-thread-tail',
          { rotate: -9, duration: 0.035, yoyo: true, repeat: 1, ease: 'sine.inOut' },
          0.665
        )
        .set('.ch1-p2-right', { autoAlpha: 0 }, 0.68)
        .fromTo(
          '.ch1-p3-left',
          { scaleX: 0, filter: 'brightness(0.92)' },
          { scaleX: 1, filter: 'brightness(1)', ease: 'power2.out', duration: 0.04 },
          0.68
        )
        .fromTo(
          '.ch1-turn-shadow--p3',
          { opacity: 0.28, xPercent: 18 },
          { opacity: 0, xPercent: -32, ease: 'power2.out', duration: 0.065 },
          0.68
        )
        .set(['.ch1-p1-left', '.ch1-p2-left'], { autoAlpha: 0 }, 0.722)
        // NHỊP 5 (0.725 → 0.935) nằm TRỰC TIẾP trong cùng 1 timeline (mượt tuyệt đối cả 2 chiều xuôi–ngược, không bao giờ chớp)
        .to(
          ['.ch1-p3-surface', '.ch1-p3-chrome', '.ch1-p3-flyleaf'],
          { opacity: 0, duration: 0.065, ease: 'power1.inOut' },
          0.725
        )
        .to(
          dissolveProxy,
          { v: 1, duration: 0.065, ease: 'power1.inOut', onUpdate: applyBookDissolve },
          0.725
        )
        .fromTo(
          '.ch1-p3-chrono-stage',
          { xPercent: 0 },
          { xPercent: 50, duration: 0.11, ease: 'power2.inOut' },
          0.74
        )
        .fromTo(
          '.ch1-p3-chrono-top',
          { y: 112 },
          { y: 0, duration: 0.11, ease: 'power2.inOut' },
          0.74
        )
        .to(
          yearObj,
          {
            val: () => getChronoBounds().end,
            duration: 0.13,
            ease: 'power2.inOut',
            onUpdate: () => chronoSpreadRef.current?.setYear(yearObj.val),
          },
          0.74
        )
        .fromTo(
          '.ch1-p3-chrono-tail',
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.015 },
          0.865
        )
        .fromTo(
          '.ch1-chrono-meridian-top',
          { scaleY: 0 },
          { scaleY: 1, duration: 0.032, ease: 'power2.out' },
          0.87
        )
        .fromTo(
          '.ch1-chrono-quote-line',
          { yPercent: 105, opacity: 0 },
          { yPercent: 0, opacity: 1, stagger: 0.012, duration: 0.04, ease: 'power2.out' },
          0.88
        )
        .fromTo(
          '.ch1-chrono-stops',
          { y: 8, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.032, ease: 'power2.out' },
          0.905
        )
        .fromTo(
          '.ch1-chrono-meridian-bottom',
          { scaleY: 0 },
          { scaleY: 1, duration: 0.025, ease: 'power2.out' },
          0.915
        )
        // Khoảng dừng ổn định (Snap 3 = 0.95) trước khi trôi xuống FormationHistory
        .to({}, { duration: 0.06 }, 0.94);

      return () => {
        if (bookEl) bookEl.style.removeProperty('--p3-dissolve');
        p1StampTl.kill();
        p2RevealTl.kill();
        replayChronoRef.current = null;
        scrollTriggerRef.current = null;
      };
    }, portalEl);

    mm.add('(max-width: 959px)', () => {
      gsap.fromTo(
        '.ch1-entry-stamp',
        { scale: 1.45, opacity: 0, rotate: -20 },
        {
          scale: 1,
          opacity: 0.85,
          rotate: -10,
          duration: 0.65,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: portalEl,
            start: 'top 62%',
            once: true,
          },
        }
      );
      gsap.fromTo(
        '.ch1-headline-brush-path',
        { strokeDashoffset: 102 },
        {
          strokeDashoffset: 0,
          duration: 0.75,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: portalEl,
            start: 'top 68%',
            once: true,
          },
        }
      );
    }, portalEl);

    return () => mm.revert();
  }, []);

  const tiers = isEn ? TERRAIN_TIERS.en : TERRAIN_TIERS.vi;

  const immersiveModeSwitch = (
    <div className="pt-mode-switch" role="tablist" aria-label={isEn ? 'History viewing mode' : 'Chế độ xem lịch sử'}>
      <button
        type="button"
        role="tab"
        aria-selected={immersiveMode === '3d'}
        className={`pt-mode-pill ${immersiveMode === '3d' ? 'is-active' : ''}`}
        onClick={() => selectImmersiveMode('3d')}
      >
        3D
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={immersiveMode === '2d'}
        className={`pt-mode-pill ${immersiveMode === '2d' ? 'is-active' : ''}`}
        onClick={() => selectImmersiveMode('2d')}
      >
        2D
      </button>
    </div>
  );

  return (
    <div className="journey-walk-stage">
      <BarefootTrail variant="journey" stageSelector=".journey-walk-stage" />

      <section
        id="chapter-01"
        className="opening-essay ch1-section"
        aria-label={t('general.label')}
      >
        <div ref={portalStageRef} className="ch1-portal-stage">
          <div className="ch1-portal-sticky">
            <div ref={bookSceneRef} className="ch1-book-scene">
              <div className="ch1-book">
                <div className="ch1-book-shadow" aria-hidden="true" />
                <SaddleStitchSpine />

                {/* ================= BÌA ẤN BẢN ĐIỀN DÃ BẤT ĐỐI XỨNG (PAPERSKY / D DESIGN TRAVEL) ================= */}
                <div className="ch1-sheet ch1-flat-cover">
                  <img
                    src="/images/hero-assets/vintage-map.webp"
                    alt=""
                    className="ch1-cover-map-bleed"
                    aria-hidden="true"
                    decoding="async"
                  />

                  <div className="ch1-cover-spine-strip" aria-hidden="true">
                    <span className="ch1-cover-spine-stitch ch1-cover-spine-stitch--top" />
                    <span className="ch1-cover-spine-text">
                      {isEn
                        ? 'LONG SƠN FIELD MONOGRAPH · ISSUE NO. 01'
                        : 'ẤN PHẨM ĐIỀN DÃ XÃ ĐẢO LONG SƠN · SỐ 01'}
                    </span>
                    <span className="ch1-cover-spine-stitch ch1-cover-spine-stitch--bot" />
                  </div>

                  <div className="ch1-cover-main">
                    <header className="ch1-cover-masthead" aria-hidden="true">
                      <span className="ch1-cover-issue">
                        {isEn ? 'ISLAND FIELD GUIDE' : 'CẨM NANG XÃ ĐẢO'}
                      </span>
                      <span className="ch1-cover-coords">
                        {isEn ? 'Chà Và Estuary' : 'Cửa sông Chà Và'}
                      </span>
                    </header>

                    <div className="ch1-cover-editorial">
                      <div className="ch1-cover-title-group">
                        <span className="ch1-cover-rubric">{generalInfo.kicker}</span>
                        <span className="ch1-cover-title">Long Sơn</span>
                        <svg className="ch1-cover-brush" viewBox="0 0 184 12" aria-hidden="true">
                          <path
                            d="M 3 9 C 54 3, 128 2.5, 181 7.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="ch1-cover-sub">
                          {isEn ? 'Estuary & Island Field Pamphlet' : 'Du ký miền cửa sông'}
                        </span>
                      </div>

                      <div className="ch1-cover-plate-wrap" aria-hidden="true">
                        <div className="ch1-cover-tipped-photo">
                          <span className="ch1-washi-tape" />
                          <img
                            src={generalInfo.portalImage}
                            alt=""
                            decoding="async"
                          />
                          <div className="ch1-cover-plate-meta">
                            <span>{isEn ? 'PLATE I' : 'BẢN ẢNH I'}</span>
                            <span>{isEn ? 'Mangrove Estuary' : 'Đai rừng ngập mặn'}</span>
                          </div>
                        </div>

                        <img
                          src="/images/hero-assets/sampan-etching.webp"
                          alt=""
                          className="ch1-cover-etching"
                          decoding="async"
                        />
                      </div>
                    </div>

                    <footer className="ch1-cover-colophon">
                      <span className="ch1-cover-colophon-note" aria-hidden="true">
                        {isEn
                          ? 'Chà Và · Rạng · Dinh · Núi Nứa 138 m'
                          : 'Sông Chà Và · Sông Rạng · Sông Dinh · Núi Nứa 138 m'}
                      </span>
                      <button
                        type="button"
                        className="ch1-cover-open-btn"
                        onClick={() => scrollToBookProgress(0.3)}
                      >
                        {isEn ? 'Unfold pamphlet' : 'Mở tờ gấp'}
                      </button>
                    </footer>
                  </div>
                </div>

                {/* ================= CẶP TRANG 01: BẢN ẢNH & MẶT CẮT ĐỊA HÌNH 3 TẦNG + BÀI MỞ ĐẦU ================= */}
                {!isMobileBook && (
                  <div className="ch1-sheet ch1-sheet--left ch1-p1-left">
                    <div className="ch1-sheet-head" aria-hidden="true">
                      <span>{isEn ? 'LONG SƠN · FIELD PHOTO' : 'XÃ ĐẢO LONG SƠN · ẢNH TƯ LIỆU'}</span>
                      <span>{isEn ? 'Chà Và Estuary' : 'Cửa sông Chà Và'}</span>
                    </div>

                    <figure className="ch1-portal-photo">
                      <div className="ch1-photo-mat">
                        <div className="ch1-photo-window">
                          <img
                            src={generalInfo.portalImage}
                            alt={generalInfo.portalImageAlt}
                            className="ch1-portal-img"
                            decoding="async"
                          />
                        </div>
                      </div>
                      <figcaption className="ch1-portal-cap">
                        <span>{generalInfo.portalCaption}</span>
                      </figcaption>
                    </figure>

                    <div className="ch1-sheet-foot" aria-hidden="true">
                      <span className="ch1-foot-note">
                        {isEn ? 'Long Sơn — Gò Găng coastal mangrove belt' : 'Vành đai rừng ngập mặn xã đảo Long Sơn'}
                      </span>
                      <span className="ch1-foot-num">i</span>
                    </div>
                  </div>
                )}

                <div className="ch1-sheet ch1-sheet--right ch1-p1-right">
                  {!isMobileBook && <div className="ch1-turn-shadow ch1-turn-shadow--p1" aria-hidden="true" />}

                  {!isMobileBook && (
                    <div className="ch1-sheet-head" aria-hidden="true">
                      <span>{isEn ? 'LONG SƠN FIELD MONOGRAPH' : 'CẨM NANG ĐỊA CHÍ XÃ ĐẢO LONG SƠN'}</span>
                      <span>01 / 03</span>
                    </div>
                  )}

                  {isMobileBook && (
                    <div className="ch1-mobile-photo-slot">
                      <figure className="ch1-portal-photo">
                        <img
                          src={generalInfo.portalImage}
                          alt={generalInfo.portalImageAlt}
                          className="ch1-portal-img"
                          decoding="async"
                        />
                        <figcaption className="ch1-portal-cap">{generalInfo.portalCaption}</figcaption>
                      </figure>
                    </div>
                  )}

                  <EntryPostmarkStamp
                    isEn={isEn}
                    dateLabel={stampDateLabel}
                    stampBtnRef={stampBtnRef}
                    onRestamp={handleRestamp}
                  />

                  <div className="ch1-portal-editorial">
                    <span className="chapter-time ch1-portal-kicker">{generalInfo.kicker}</span>
                    <h2 className="ch1-portal-headline">
                      {generalInfo.portalTitleLines.map((line, idx) => (
                        <span key={idx} className="ch1-line-mask">
                          <span className="ch1-line-inner">{line}</span>
                        </span>
                      ))}
                      <svg className="ch1-headline-brush" viewBox="0 0 206 14" aria-hidden="true">
                        <path
                          className="ch1-headline-brush-path"
                          pathLength="100"
                          d="M 3 10.5 C 58 4, 138 3, 203 8.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </h2>

                    <div className="ch1-portal-copy">
                      <p className="ch1-portal-lead">{generalInfo.portalLead}</p>

                      {/* Tóm tắt cấu trúc 3 tầng sinh thái – địa hình */}
                      <dl className="ch1-tier-strip" aria-label={isEn ? 'Three terrain layers' : 'Ba tầng địa hình xã đảo'}>
                        {tiers.map((tier) => (
                          <div key={tier.roman} className="ch1-tier-cell">
                            <dt>
                              <span className="ch1-tier-roman">{tier.roman}.</span> {tier.name}
                            </dt>
                            <dd>{tier.meta}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>

                  {!isMobileBook && (
                    <div className="ch1-sheet-foot ch1-sheet-foot--right">
                      <button
                        type="button"
                        className="ch1-page-turn-btn"
                        onClick={() => scrollToBookProgress(0.58)}
                      >
                        {isEn ? 'Page 02 · Map & figures' : 'Sang trang 02'}
                      </button>
                      <span className="ch1-foot-num" aria-hidden="true">tr. 01</span>
                    </div>
                  )}
                </div>

                {/* ================= CẶP TRANG 02: BẢN ĐỒ THỦY VĂN THỰC TƯƠNG TÁC & SỔ ĐỊA CHÍ 4 CON SỐ ================= */}
                {!isMobileBook && (
                  <div className="ch1-sheet ch1-sheet--left ch1-p2-left ch1-ledger-band">
                    <div className="ch1-turn-shadow ch1-turn-shadow--p2" aria-hidden="true" />

                    <div className="ch1-sheet-head" aria-hidden="true">
                      <span>{isEn ? 'GEOGRAPHY & HYDROGRAPHY' : 'VỊ TRÍ & THỦY VĂN CỬA SÔNG'}</span>
                      <span>LONG SƠN · GÒ GĂNG</span>
                    </div>

                    <div className="ch1-p2-left-body">
                      <p className="ch1-context-note ch1-reveal">{generalInfo.contextNote}</p>

                      <LongSonCartographyPlate
                        activeStat={activeStat}
                        onSelectStat={setActiveStat}
                        onOpenMap={onOpenMap}
                        isEn={isEn}
                      />
                    </div>

                    <div className="ch1-sheet-foot" aria-hidden="true">
                      <span className="ch1-foot-note">
                        {isEn
                          ? 'Hover any figure or pin (01–04) to inspect on chart'
                          : 'Rê chuột vào từng con số hoặc ghim (01–04) để soi trên bản đồ'}
                      </span>
                      <span className="ch1-foot-num">ii</span>
                    </div>
                  </div>
                )}

                {!isMobileBook && (
                  <div className="ch1-sheet ch1-sheet--right ch1-p2-right">
                    <div className="ch1-sheet-head" aria-hidden="true">
                      <span>{isEn ? 'ISLAND GAZETTEER · KEY FIGURES' : 'SỔ ĐỊA CHÍ · BỐN THÔNG SỐ CỐT LÕI'}</span>
                      <span>02 / 03</span>
                    </div>

                    <dl
                      className="general-stats-row"
                      onPointerLeave={() => setActiveStat(null)}
                    >
                      {generalInfo.stats.map((stat, idx) => {
                        const isFocused = activeStat === idx;
                        return (
                          <div
                            key={idx}
                            className={`general-stat-item ch1-p2-reveal ${isFocused ? 'is-focused' : ''}`}
                            onPointerEnter={() => setActiveStat(idx)}
                            onClick={() => setActiveStat(isFocused ? null : idx)}
                          >
                            <span className="ch1-stat-idx" aria-hidden="true">0{idx + 1}</span>
                            <dt>
                              <SplitNumber text={stat.value} />
                            </dt>
                            <dd>{stat.label}</dd>
                          </div>
                        );
                      })}
                    </dl>

                    <div className="ch1-p2-colophon-row">
                      <HankoWoodblockSeal />
                    </div>

                    <div className="ch1-sheet-foot ch1-sheet-foot--right">
                      <button
                        type="button"
                        className="ch1-page-turn-btn"
                        onClick={() => scrollToBookProgress(0.3)}
                      >
                        {isEn ? 'Back to page 01' : 'Về trang 01'}
                      </button>
                      <button
                        type="button"
                        className="ch1-page-turn-btn"
                        onClick={() => scrollToBookProgress(0.95)}
                      >
                        {isEn ? 'Page 03 · Rewind to 1900' : 'Sang trang 03'}
                      </button>
                    </div>
                  </div>
                )}

                {/* ================= CẶP TRANG 03: CUỘN NGƯỢC DÒNG SÔNG KÝ ỨC (CHRONICLE REWIND SPREAD) ================= */}
                {!isMobileBook && (
                  <ChronicleRewindSpread
                    ref={chronoSpreadRef}
                    beats={generalInfo.formationLowPoly?.beats}
                    isEn={isEn}
                    onBackToPage2={() => scrollToBookProgress(0.58)}
                    onEnterHistory={scrollToHistory}
                    onJumpHistoryBeat={jumpToHistoryBeat}
                    onRequestReplay={handleRequestChronoReplay}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {isMobileBook && (
          <>
            <div className="ch1-ledger-band ch1-mobile-p2-sheet">
              <p className="ch1-context-note ch1-reveal">{generalInfo.contextNote}</p>

              <LongSonCartographyPlate
                activeStat={activeStat}
                onSelectStat={setActiveStat}
                onOpenMap={onOpenMap}
                isEn={isEn}
              />

              <dl className="general-stats-row">
                {generalInfo.stats.map((stat, idx) => (
                  <div
                    key={idx}
                    className={`general-stat-item ${activeStat === idx ? 'is-focused' : ''}`}
                    onClick={() => setActiveStat(activeStat === idx ? null : idx)}
                  >
                    <dt>
                      <SplitNumber text={stat.value} />
                    </dt>
                    <dd>{stat.label}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="ch1-mobile-chrono" aria-hidden="true">
              <span className="ch1-chrono-kicker">
                {isEn ? 'REWINDING MORE THAN A CENTURY' : 'LẦN NGƯỢC HƠN MỘT THẾ KỶ'}
              </span>
              <div className="ch1-chrono-year-wrap is-settled">
                <span className="ch1-chrono-prefix">{isEn ? 'Before' : 'Trước năm'}</span>
                <span className="ch1-chrono-year">1900</span>
              </div>
              <p className="ch1-chrono-quote">
                {isEn
                  ? 'To understand why this island still keeps its unhurried tide, turn the page back to the mangrove wilderness.'
                  : 'Để hiểu vì sao xã đảo vẫn giữ được nhịp sống chậm giữa ba nhánh sông, hãy lật ngược dòng thời gian về thuở rừng đước hoang vu.'}
              </p>
            </div>
          </>
        )}

        <div ref={historyShellRef} className="ch1-history-shell">
          <FormationHistory
            beats={generalInfo.formationLowPoly?.beats}
            onOpenAltView={() => {
              try {
                if (
                  typeof window !== 'undefined' &&
                  typeof window.DeviceMotionEvent !== 'undefined' &&
                  typeof window.DeviceMotionEvent.requestPermission === 'function'
                ) {
                  window.DeviceMotionEvent.requestPermission()
                    .then((res) => {
                      if (res === 'granted') window.__lsTiltPermGranted = true;
                    })
                    .catch(() => {});
                }
              } catch {
              }
              const savedMode = readSavedExploreMode();
              if (savedMode) {
                setImmersiveMode(savedMode);
                setIsImmersiveOpen(true);
              } else {
                setShowModePrompt(true);
              }
            }}
          />
        </div>

        {isImmersiveOpen && (
          <Suspense
            fallback={
              <div className="flp-modal-loader" role="status" aria-live="polite">
                <div className="flp-modal-loader__inner">
                  <div className="flp-modal-loader__ring" aria-hidden="true" />
                  <span className="flp-modal-loader__kicker">Long Sơn · 1900 – 1929</span>
                  <p className="flp-modal-loader__text">{t('general.loaderText')}</p>
                </div>
              </div>
            }
          >
            {immersiveMode === '3d' ? (
              <FormationLowPoly3D
                storyData={generalInfo.formationLowPoly}
                mobileDiorama={generalInfo.formationDiorama}
                isModal
                modeSwitch={immersiveModeSwitch}
                onClose={() => setIsImmersiveOpen(false)}
              />
            ) : (
              <FormationPaperTheater
                storyData={generalInfo.formationLowPoly}
                modeSwitch={immersiveModeSwitch}
                onClose={() => setIsImmersiveOpen(false)}
              />
            )}
          </Suspense>
        )}
        {showModePrompt &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              className="ls-gate-backdrop"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ls-gate-title"
              onClick={() => setShowModePrompt(false)}
            >
              <div className="ls-gate-card ls-gate-card--choice" onClick={(e) => e.stopPropagation()}>
                <div className="ls-gate-head">
                  <span className="ls-gate-kicker">
                    {isEn ? 'Before you start' : 'Trước khi xem'}
                  </span>
                  <button
                    type="button"
                    className="ls-gate-close"
                    onClick={() => setShowModePrompt(false)}
                    aria-label={isEn ? 'Close' : 'Đóng'}
                  >
                    ×
                  </button>
                </div>

                <h3 id="ls-gate-title" className="ls-gate-title">
                  {isEn
                    ? 'For the best experience'
                    : 'Để có trải nghiệm tốt nhất'}
                </h3>
                <p className="ls-gate-desc">
                  {isEn
                    ? 'Do changing light or moving scenes ever tire your eyes or make you dizzy?'
                    : 'Bạn có hay mỏi mắt khi ánh sáng thay đổi hoặc dễ chóng mặt với cảnh chuyển động không?'}
                </p>

                <div className="ls-gate-choices">
                  <button
                    type="button"
                    className="ls-gate-choice"
                    onClick={() => chooseModeAndOpen('3d')}
                  >
                    <span className="ls-gate-choice__head">
                      <strong>{isEn ? 'Floating island view' : 'Không gian nổi'}</strong>
                    </span>
                    <span className="ls-gate-choice__desc">
                      {isEn
                        ? "I'm comfortable with motion. Scroll to glide through each chapter."
                        : 'Mình xem bình thường. Cuộn trang để góc nhìn lướt qua từng mốc lịch sử.'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="ls-gate-choice ls-gate-choice--gentle"
                    onClick={() => chooseModeAndOpen('2d')}
                  >
                    <span className="ls-gate-choice__head">
                      <strong>{isEn ? 'Paper-cut scenes' : 'Tranh giấy cắt'}</strong>
                    </span>
                    <span className="ls-gate-choice__desc">
                      {isEn
                        ? 'I prefer a gentler view. Step through flat paper scenes at your own pace.'
                        : 'Mình dễ mỏi mắt hoặc chóng mặt. Bấm chuyển từng khung tranh phẳng cho nhẹ nhàng.'}
                    </span>
                  </button>
                </div>

                <p className="ls-gate-note">
                  {isEn
                    ? 'You can switch views anytime from the top bar.'
                    : 'Bạn vẫn có thể đổi cách xem ở góc trên bất cứ lúc nào.'}
                </p>
              </div>
            </div>,
            document.body
          )}
      </section>
    </div>
  );
});

export default ChapterGeneral;
