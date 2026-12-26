import { lazy, memo, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import BarefootTrail from './BarefootTrail';
import SplitNumber from './SplitNumber';
import FormationHistory from './FormationHistory';
import { useI18n } from '../i18n/I18nContext';
import '../styles/formation-lowpoly-3d.css';

const FormationLowPoly3D = lazy(() => import('./FormationLowPoly3D'));
const FormationPaperTheater = lazy(() => import('./FormationPaperTheater'));

const EXPLORE_MODE_KEY = 'ls-explore-mode-pref';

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

const ChapterGeneral = memo(function ChapterGeneral({
  generalInfo,
  folioPillsRef,
  onOpenDossier,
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
  const portalStageRef = useRef(null);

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
      const ch1PortalTl = gsap.timeline({
        scrollTrigger: {
          trigger: portalEl,
          start: 'top 64%',
          end: 'bottom 88%',
          scrub: true,
          invalidateOnRefresh: true,
        },
      });

      ch1PortalTl
        .fromTo('.ch1-portal-photo', { clipPath: 'inset(0% 0% 0% 0% round 4px)' }, { clipPath: 'inset(0% 54% 0% 0% round 2px)', ease: 'power2.inOut', duration: 0.72 }, 0)
        .fromTo('.ch1-portal-img', { scale: 1.12, xPercent: 0 }, { scale: 1.0, xPercent: -14, ease: 'power2.inOut', duration: 0.72 }, 0)
        .fromTo('.ch1-line-inner', { yPercent: 115, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.1, ease: 'power3.out', duration: 0.42 }, 0.24)
        .fromTo('.ch1-portal-copy', { y: 20, opacity: 0 }, { y: 0, opacity: 1, ease: 'power2.out', duration: 0.36 }, 0.38);
    }, portalEl);

    // Mobile: cùng ý "ảnh co lại nhường chỗ cho chữ", nhưng theo chiều dọc. Ảnh dính trên màn hình
    // (class is-scrub bật bố cục sticky), co từ dưới lên đúng bằng chiều cao khối chữ.
    mm.add('(max-width: 959px)', () => {
      const stickyEl = portalEl.querySelector('.ch1-portal-sticky');
      const editorialEl = portalEl.querySelector('.ch1-portal-editorial');
      portalEl.classList.add('is-scrub');

      const yieldPct = () => {
        const boxH = stickyEl?.offsetHeight || 1;
        const need = (editorialEl?.offsetHeight || 0) + 22;
        return Math.min(64, Math.max(28, (need / boxH) * 100));
      };

      const ch1PortalTlMobile = gsap.timeline({
        scrollTrigger: {
          trigger: portalEl,
          start: 'top 30%',
          end: 'bottom bottom',
          scrub: true,
          invalidateOnRefresh: true,
        },
      });

      ch1PortalTlMobile
        .fromTo('.ch1-portal-photo', { clipPath: 'inset(0% 0% 0% 0% round 4px)' }, { clipPath: () => `inset(0% 0% ${yieldPct().toFixed(2)}% 0% round 4px)`, ease: 'power2.inOut', duration: 0.72 }, 0)
        .fromTo('.ch1-portal-img', { scale: 1.12, yPercent: 0 }, { scale: 1.0, yPercent: () => -yieldPct() / 2, ease: 'power2.inOut', duration: 0.72 }, 0)
        .fromTo('.ch1-line-inner', { yPercent: 115, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.1, ease: 'power3.out', duration: 0.42 }, 0.24)
        .fromTo('.ch1-portal-copy', { y: 20, opacity: 0 }, { y: 0, opacity: 1, ease: 'power2.out', duration: 0.36 }, 0.38);

      return () => portalEl.classList.remove('is-scrub');
    }, portalEl);

    return () => mm.revert();
  }, []);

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
            <figure className="ch1-portal-photo">
              <img
                src={generalInfo.portalImage}
                alt={generalInfo.portalImageAlt}
                className="ch1-portal-img"
                decoding="async"
              />
              <figcaption className="ch1-portal-cap">{generalInfo.portalCaption}</figcaption>
            </figure>

            <div className="ch1-portal-editorial">
              <span className="chapter-time">{generalInfo.kicker}</span>
              <h2 className="ch1-portal-headline">
                {generalInfo.portalTitleLines.map((line, idx) => (
                  <span key={idx} className="ch1-line-mask">
                    <span className="ch1-line-inner">{line}</span>
                  </span>
                ))}
              </h2>
              <div className="ch1-portal-copy">
                <p className="ch1-portal-lead">{generalInfo.portalLead}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="ch1-ledger-band essay-inner">
          <p className="ch1-context-note ch1-reveal">{generalInfo.contextNote}</p>

          <dl className="general-stats-row">
            {generalInfo.stats.map((stat, idx) => (
              <div key={idx} className="general-stat-item">
                <dt>
                  <SplitNumber text={stat.value} />
                </dt>
                <dd>{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="ch1-history-shell">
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
