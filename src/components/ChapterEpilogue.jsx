import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { parseSlotHour } from './tourism/estuaryTime';
import { useI18n } from '../i18n/I18nContext';
import '../styles/chapter-epilogue.css';

function progressToMomentIdx(progress, count) {
  if (count <= 1) return 0;
  if (progress >= 0.72) return Math.min(2, count - 1);
  if (progress >= 0.34) return Math.min(1, count - 1);
  return 0;
}

function getDayPhase(hour) {
  if (hour < 9) return { key: 'morning', labelKey: 'epilogue.phaseMorning' };
  if (hour < 11.25) return { key: 'midMorning', labelKey: 'epilogue.phaseMidMorning' };
  if (hour < 14.25) return { key: 'midday', labelKey: 'epilogue.phaseMidday' };
  return { key: 'afternoon', labelKey: 'epilogue.phaseAfternoon' };
}

// Chặng Kết — đặt sau Chương 04 (Nhà Lớn) và ngay trước Footer ("Long Sơn lúc này").
// Sau khi hiểu đảo, nếm ẩm thực và đi qua nghi lễ Nhà Lớn, người đọc mới nhận lại
// lộ trình 1 ngày chậm trên đảo, cổng mở bản đồ và khép ngày bên sông Chà Và.
const ChapterEpilogue = memo(function ChapterEpilogue({
  tourismSection,
  dayItinerary,
  onOpenMap,
}) {
  const { t } = useI18n();
  const sectionRef = useRef(null);
  const sunsetRef = useRef(null);

  const safeItinerary = Array.isArray(dayItinerary) ? dayItinerary : [];
  const sunsetMoments = Array.isArray(tourismSection?.sunset?.moments)
    ? tourismSection.sunset.moments
    : [];

  const [activeItineraryIdx, setActiveItineraryIdx] = useState(0);
  const [activeSunsetMomentIdx, setActiveSunsetMomentIdx] = useState(0);

  const manualItineraryUntilRef = useRef(0);
  const manualSunsetScrollYRef = useRef(null);
  const stopRefs = useRef([]);

  const itineraryHours = useMemo(
    () => safeItinerary.map((slot, idx) => parseSlotHour(slot?.time, 7.5 + idx * 2.5)),
    [safeItinerary]
  );

  const clampedItineraryIdx =
    safeItinerary.length > 0 ? Math.min(activeItineraryIdx, safeItinerary.length - 1) : 0;
  const activeSlot = safeItinerary[clampedItineraryIdx] || null;
  const activeHour = itineraryHours[clampedItineraryIdx] ?? 9.5;
  const activePhase = getDayPhase(activeHour);

  // Scroll-synchronized sunset moment (ZERO GSAP pin, ZERO fake canvas orbs)
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setActiveSunsetMomentIdx(progressToMomentIdx(0.54, sunsetMoments.length));
      return undefined;
    }

    const ctx = gsap.context(() => {
      if (sectionRef.current) {
        gsap.fromTo(
          '.epilogue-reveal',
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 76%',
              once: true,
            },
          }
        );
      }

      if (sunsetRef.current) {
        ScrollTrigger.create({
          trigger: sunsetRef.current,
          start: 'top 78%',
          end: 'bottom 28%',
          onUpdate: (self) => {
            if (manualSunsetScrollYRef.current !== null) {
              if (Math.abs(window.scrollY - manualSunsetScrollYRef.current) > 48) {
                manualSunsetScrollYRef.current = null;
              } else {
                return;
              }
            }
            const nextMomentIdx = progressToMomentIdx(self.progress, sunsetMoments.length);
            setActiveSunsetMomentIdx((prev) => (prev === nextMomentIdx ? prev : nextMomentIdx));
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [sunsetMoments.length]);

  // Persistent IntersectionObserver map across all itinerary stops (2–8 stops)
  useEffect(() => {
    if (safeItinerary.length === 0 || typeof IntersectionObserver === 'undefined') return undefined;
    const nodes = stopRefs.current.slice(0, safeItinerary.length).filter(Boolean);
    if (nodes.length === 0) return undefined;

    const ratios = new Map();
    const io = new IntersectionObserver(
      (entries) => {
        for (let i = 0; i < entries.length; i += 1) {
          const entry = entries[i];
          const idx = Number(entry.target.dataset.stopIndex);
          if (Number.isInteger(idx)) {
            if (entry.isIntersecting) ratios.set(idx, entry.intersectionRatio);
            else ratios.delete(idx);
          }
        }
        if (performance.now() < manualItineraryUntilRef.current) return;
        let bestIdx = -1;
        let bestRatio = 0;
        ratios.forEach((ratio, idx) => {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestIdx = idx;
          }
        });
        if (bestIdx >= 0) setActiveItineraryIdx(bestIdx);
      },
      { rootMargin: '-28% 0px -42% 0px', threshold: [0.05, 0.25, 0.5, 0.85] }
    );

    nodes.forEach((node) => io.observe(node));
    return () => io.disconnect();
  }, [safeItinerary.length]);

  const selectItineraryStop = useCallback((idx) => {
    manualItineraryUntilRef.current = performance.now() + 1200;
    setActiveItineraryIdx(idx);
  }, []);

  const selectSunsetMoment = useCallback((idx) => {
    manualSunsetScrollYRef.current = window.scrollY;
    setActiveSunsetMomentIdx(idx);
  }, []);

  return (
    <>
      <section
        ref={sectionRef}
        id="chapter-epilogue"
        className={`epilogue-section epilogue-phase--${activePhase.key}`}
        aria-label={t('epilogue.label')}
      >
        <div className="atlas-inner">
          {/* Giữ class .print-timetable để khung xem thử /admin cuộn đúng đích */}
          <div className="print-timetable epilogue-ledger epilogue-reveal">
            <div className="epilogue-lead-col">
              <span className="chapter-time">{tourismSection?.itineraryKicker}</span>
              {activeSlot && (
                <div className="epilogue-hour-stage" aria-live="polite">
                  <span className="epilogue-hour-big">{activeSlot.time}</span>
                  <span className="epilogue-phase-name">{t(activePhase.labelKey)}</span>
                  <p className="epilogue-active-title">{activeSlot.title}</p>
                </div>
              )}
            </div>

            <ol className="epilogue-stops-list" aria-label={t('tourism.itineraryLabel')}>
              {safeItinerary.map((slot, idx) => {
                const isActive = clampedItineraryIdx === idx;
                return (
                  <li
                    key={slot.id || idx}
                    ref={(el) => {
                      stopRefs.current[idx] = el;
                    }}
                    data-stop-index={idx}
                    className="epilogue-stop-item"
                  >
                    <button
                      type="button"
                      className={`epilogue-stop-btn ${isActive ? 'is-active' : ''}`}
                      aria-current={isActive ? 'step' : undefined}
                      onClick={() => selectItineraryStop(idx)}
                    >
                      <span className="epilogue-stop-time">{slot.time}</span>
                      <span className="epilogue-stop-body">
                        <strong className="epilogue-stop-title">{slot.title}</strong>
                        <span className="epilogue-stop-detail">{slot.detail}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Cổng mở Bản đồ 3D — dải biên tập phẳng với kẻ chỉ mảnh trên/dưới */}
          <aside
            className="tourism-map-portal epilogue-map-band epilogue-reveal"
            aria-label={t('tourism.mapAsideLabel')}
          >
            {typeof onOpenMap === 'function' ? (
              <button
                type="button"
                className="tourism-map-portal__preview epilogue-map-band__preview"
                onClick={onOpenMap}
                aria-label={t('tourism.openMap')}
              >
                <img
                  src="/long-son-map/tiles/overview.webp"
                  alt={t('tourism.mapAlt')}
                  loading="lazy"
                  decoding="async"
                />
              </button>
            ) : (
              <div className="tourism-map-portal__preview epilogue-map-band__preview">
                <img
                  src="/long-son-map/tiles/overview.webp"
                  alt={t('tourism.mapAlt')}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            )}

            <div className="epilogue-map-band__body">
              <span className="chapter-time">{tourismSection?.portal?.kicker}</span>
              <h3 className="epilogue-map-band__title">{tourismSection?.portal?.title}</h3>
              <p className="epilogue-map-band__desc">{tourismSection?.portal?.desc}</p>
            </div>

            {typeof onOpenMap === 'function' && (
              <div className="epilogue-map-band__foot">
                <button
                  type="button"
                  className="epilogue-map-link"
                  onClick={onOpenMap}
                >
                  <span>{t('tourism.exploreMap')}</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            )}
          </aside>
        </div>
      </section>

      {/* Hoàng hôn sông Chà Và (#act-sunset) — khép lại một ngày trước ô cửa "Long Sơn lúc này" */}
      <section
        ref={sunsetRef}
        id="act-sunset"
        className={`sunset-section sunset-moment--${activeSunsetMomentIdx}`}
        aria-label={t('tourism.sunsetLabel')}
      >
        <div className="sunset-frame">
          <img
            src={tourismSection?.sunset?.image}
            alt={tourismSection?.sunset?.alt}
            className="sunset-photo"
            loading="lazy"
            decoding="async"
          />
          <div className="sunset-grade" aria-hidden="true" />
          <div className="sunset-vignette" aria-hidden="true" />

          <div className="sunset-overlay sunset-caption-reveal">
            <div className="sunset-overlay__left">
              <span className="sunset-kicker">{tourismSection?.sunset?.kicker}</span>
              <h2>
                {(tourismSection?.sunset?.headlineLines || []).map((line, idx) => (
                  <span key={idx}>
                    {idx > 0 && <br />}
                    {line}
                  </span>
                ))}
              </h2>
            </div>

            <div className="sunset-overlay__right">
              <p>{tourismSection?.sunset?.prose}</p>
              <div
                className="sunset-moments"
                role="group"
                aria-label={t('tourism.sunsetMomentsLabel')}
              >
                {sunsetMoments.map((m, idx) => {
                  const isActive = idx === activeSunsetMomentIdx;
                  const isPassed = idx < activeSunsetMomentIdx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`sunset-moment-btn ${isActive ? 'is-active' : ''} ${
                        isPassed ? 'is-passed' : ''
                      }`}
                      aria-pressed={isActive}
                      onClick={() => selectSunsetMoment(idx)}
                    >
                      <span>{m}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
});

export default ChapterEpilogue;
