import { lazy, memo, Suspense, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import BarefootTrail from './BarefootTrail';
import SplitNumber from './SplitNumber';
import FormationHistory from './FormationHistory';
import { useI18n } from '../i18n/I18nContext';
import '../styles/formation-lowpoly-3d.css';

const FormationDiorama = lazy(() => import('./FormationDiorama'));
const FormationLowPoly3D = lazy(() => import('./FormationLowPoly3D'));

gsap.registerPlugin(ScrollTrigger);

const ChapterGeneral = memo(function ChapterGeneral({
  generalInfo,
  folioPillsRef,
  onOpenDossier,
}) {
  const { t } = useI18n();
  const [historyMode, setHistoryMode] = useState('editorial'); // 'editorial' | 'ink2d'
  const [isImmersiveOpen, setIsImmersiveOpen] = useState(false);
  const portalStageRef = useRef(null);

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
                {generalInfo.portalTitleLines.map((line) => (
                  <span key={line} className="ch1-line-mask">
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
            {generalInfo.stats.map((stat) => (
              <div key={stat.value} className="general-stat-item">
                <dt>
                  <SplitNumber text={stat.value} />
                </dt>
                <dd>{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="ch1-history-shell">
          <div className="flp-view-switcher-bar" role="region" aria-label={t('general.historyLabel')}>
            <span className="flp-view-switcher-label">{t('general.historyLabel')}</span>
            <div className="flp-view-switcher-pills" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={historyMode === 'editorial'}
                className={`flp-view-pill ${historyMode === 'editorial' ? 'is-active' : ''}`}
                onClick={() => setHistoryMode('editorial')}
              >
                1
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={historyMode === 'ink2d'}
                className={`flp-view-pill ${historyMode === 'ink2d' ? 'is-active' : ''}`}
                onClick={() => setHistoryMode('ink2d')}
              >
                2
              </button>
            </div>
          </div>

          {historyMode === 'editorial' ? (
            <FormationHistory
              beats={generalInfo.formationLowPoly?.beats}
              dossierLabel={generalInfo.dossierCtaLabel}
              onOpenDossier={onOpenDossier}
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
          ) : (
            <Suspense fallback={<div style={{ minHeight: '60vh', background: '#F5F1E8' }} />}>
              <FormationDiorama diorama={generalInfo.formationDiorama} />
            </Suspense>
          )}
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
            <FormationLowPoly3D
              storyData={generalInfo.formationLowPoly}
              mobileDiorama={generalInfo.formationDiorama}
              isModal
              onClose={() => setIsImmersiveOpen(false)}
            />
          </Suspense>
        )}
      </section>
    </div>
  );
});

export default ChapterGeneral;
