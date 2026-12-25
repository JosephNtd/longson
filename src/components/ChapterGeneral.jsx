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

const UNLOCK_2D_KEY = 'ls-2d-unlocked';
const UNLOCK_2D_SHA256 = '771a093862052568969fe530d59ffa0137211244d7fdf43f1a180611ee56dca3';

function readUnlocked2D() {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(UNLOCK_2D_KEY) === '1';
  } catch {
    return false;
  }
}

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

gsap.registerPlugin(ScrollTrigger);

const ChapterGeneral = memo(function ChapterGeneral({
  generalInfo,
  folioPillsRef,
  onOpenDossier,
}) {
  const { t } = useI18n();
  const [is2DUnlocked, setIs2DUnlocked] = useState(() => readUnlocked2D());
  const [isImmersiveOpen, setIsImmersiveOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    const mode = new URLSearchParams(window.location.search).get('history');
    return mode === '2d' || mode === '3d';
  });
  const [immersiveMode, setImmersiveMode] = useState(() => {
    if (typeof window === 'undefined') return '3d';
    const mode = new URLSearchParams(window.location.search).get('history');
    return mode === '2d' && readUnlocked2D() ? '2d' : '3d';
  });
  const [show2DGate, setShow2DGate] = useState(() => {
    if (typeof window === 'undefined') return false;
    const mode = new URLSearchParams(window.location.search).get('history');
    return mode === '2d' && !readUnlocked2D();
  });
  const [gatePwd, setGatePwd] = useState('');
  const [gateError, setGateError] = useState('');
  const [gateChecking, setGateChecking] = useState(false);
  const gateInputRef = useRef(null);
  const portalStageRef = useRef(null);

  useEffect(() => {
    if (!show2DGate) return undefined;
    const timer = window.setTimeout(() => gateInputRef.current?.focus(), 40);
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setShow2DGate(false);
        setGateError('');
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [show2DGate]);

  const request2DMode = useCallback(() => {
    if (is2DUnlocked) {
      setImmersiveMode('2d');
      return;
    }
    setGatePwd('');
    setGateError('');
    setShow2DGate(true);
  }, [is2DUnlocked]);

  const handleGateSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (gateChecking) return;
      const normalized = gatePwd.trim().toLowerCase();
      if (!normalized) {
        setGateError('Vui lòng nhập mật khẩu.');
        return;
      }
      setGateChecking(true);
      try {
        const hash = await sha256Hex(normalized);
        if (hash === UNLOCK_2D_SHA256) {
          try {
            window.sessionStorage.setItem(UNLOCK_2D_KEY, '1');
          } catch {
            // Ignore storage errors
          }
          setIs2DUnlocked(true);
          setShow2DGate(false);
          setGatePwd('');
          setGateError('');
          setImmersiveMode('2d');
        } else {
          setGateError('Mật khẩu chưa đúng, thử lại nhé.');
          gateInputRef.current?.select();
        }
      } catch {
        setGateError('Trình duyệt không hỗ trợ xác thực. Hãy thử HTTPS.');
      } finally {
        setGateChecking(false);
      }
    },
    [gatePwd, gateChecking]
  );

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
    <div className="pt-mode-switch" role="tablist" aria-label="Chế độ xem lịch sử">
      <button
        type="button"
        role="tab"
        aria-selected={immersiveMode === '3d'}
        className={`pt-mode-pill ${immersiveMode === '3d' ? 'is-active' : ''}`}
        onClick={() => setImmersiveMode('3d')}
      >
        3D
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={immersiveMode === '2d'}
        className={`pt-mode-pill ${immersiveMode === '2d' ? 'is-active' : ''}`}
        onClick={request2DMode}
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
              setIsImmersiveOpen(true);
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
        {show2DGate &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              className="ls-gate-backdrop"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ls-gate-title"
              onClick={() => {
                setShow2DGate(false);
                setGateError('');
              }}
            >
              <form
                className="ls-gate-card"
                onSubmit={handleGateSubmit}
                onClick={(e) => e.stopPropagation()}
              >
                <span className="ls-gate-kicker">Chế độ 2D · Bản thử nghiệm</span>
                <h3 id="ls-gate-title" className="ls-gate-title">
                  Nhập mật khẩu để mở 2D
                </h3>
                <p className="ls-gate-desc">
                  Không gian tranh giấy 2D đang được hoàn thiện. Mặc định hiển thị bản 3D ổn định.
                </p>
                <input
                  ref={gateInputRef}
                  type="password"
                  className="ls-gate-input"
                  placeholder="Nhập mật khẩu..."
                  value={gatePwd}
                  onChange={(e) => {
                    setGatePwd(e.target.value);
                    if (gateError) setGateError('');
                  }}
                  autoComplete="off"
                />
                {gateError && <p className="ls-gate-error">{gateError}</p>}
                <div className="ls-gate-actions">
                  <button
                    type="button"
                    className="ls-gate-btn ls-gate-btn--ghost"
                    onClick={() => {
                      setShow2DGate(false);
                      setGateError('');
                    }}
                  >
                    Ở lại 3D
                  </button>
                  <button
                    type="submit"
                    className="ls-gate-btn ls-gate-btn--primary"
                    disabled={gateChecking}
                  >
                    {gateChecking ? 'Đang kiểm tra...' : 'Mở 2D'}
                  </button>
                </div>
              </form>
            </div>,
            document.body
          )}
      </section>
    </div>
  );
});

export default ChapterGeneral;
