import { memo, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import SplitNumber from './SplitNumber';
import { useI18n } from '../i18n/I18nContext';

const ChapterTourism = memo(function ChapterTourism({
  tourismSection,
  tourismMetrics,
  tourismTriptych,
  dayItinerary,
  onOpenDossier,
  onOpenMap,
}) {
  const { t } = useI18n();
  const sectionRef = useRef(null);
  const [activeTriptychIdx, setActiveTriptychIdx] = useState(0);
  const userLockRef = useRef(false);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !sectionRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.tourism-metrics-rule',
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 0.9,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.tourism-metrics-row',
            start: 'top 76%',
            once: true,
          },
        }
      );

      gsap.utils.toArray('.tourism-metrics-row .digit-reel-strip').forEach((strip) => {
        const isDown = strip.dataset.dir === 'down';
        const order = Number(strip.dataset.order || 0);
        gsap.fromTo(
          strip,
          { yPercent: isDown ? -80 : 0 },
          {
            yPercent: isDown ? 0 : -80,
            duration: 1.05 + Math.min(order, 5) * 0.08,
            delay: Math.min(order, 5) * 0.05,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: '.tourism-metrics-row',
              start: 'top 76%',
              once: true,
            },
          }
        );
      });

      gsap.fromTo(
        '.tourism-metric-label',
        { y: 8, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.09,
          delay: 0.25,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.tourism-metrics-row',
            start: 'top 76%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        '.atlas-reveal',
        { y: 24, opacity: 0 },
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

      gsap.fromTo(
        '.tourism-triptych',
        { clipPath: 'inset(6% 2% 6% 2% round 4px)', opacity: 0.4 },
        {
          clipPath: 'inset(0% 0% 0% 0% round 4px)',
          opacity: 1,
          duration: 0.95,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.tourism-triptych',
            start: 'top 78%',
            once: true,
          },
        }
      );

      ScrollTrigger.create({
        trigger: '.tourism-triptych',
        start: 'top 42%',
        end: 'bottom 35%',
        onEnter: () => {
          if (!userLockRef.current) setActiveTriptychIdx(1);
        },
        onLeaveBack: () => {
          userLockRef.current = false;
          setActiveTriptychIdx(0);
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const selectPanel = (idx) => {
    userLockRef.current = true;
    setActiveTriptychIdx(idx);
  };

  return (
    <>
      <section
        ref={sectionRef}
        id="chapter-03"
        className="atlas-section"
        aria-label={t('tourism.label')}
      >
        <div className="atlas-inner">
          <header className="atlas-header atlas-reveal">
            <div>
              <span className="chapter-time">{tourismSection?.kicker}</span>
              <h2 className="atlas-title">{tourismSection?.heading}</h2>
              <p className="tourism-header-lead">{tourismSection?.lead}</p>
            </div>
          </header>

          <dl className="tourism-metrics-row" aria-label={t('tourism.metricsLabel')}>
            {tourismMetrics.map((item, idx) => (
              <div key={idx} className="tourism-metric-item">
                <dt className="tourism-metric-val">
                  <SplitNumber text={item.value} />
                </dt>
                <dd className="tourism-metric-label">{item.label}</dd>
              </div>
            ))}
            <div className="tourism-metrics-rule" aria-hidden="true" />
          </dl>

          <div
            className="tourism-triptych-controls atlas-reveal"
            role="tablist"
            aria-label={t('tourism.pillarsLabel')}
          >
            {tourismTriptych.map((panel, idx) => (
              <button
                key={panel.id}
                type="button"
                role="tab"
                aria-selected={activeTriptychIdx === idx}
                className={`tourism-triptych-tab ${activeTriptychIdx === idx ? 'is-active' : ''}`}
                onClick={() => selectPanel(idx)}
              >
                {panel.tabLabel}
              </button>
            ))}
          </div>

          <div className="tourism-triptych">
            {tourismTriptych.map((panel, idx) => {
              const isExpanded = activeTriptychIdx === idx;
              return (
                <article
                  key={panel.id}
                  className={`tourism-triptych-panel ${isExpanded ? 'is-expanded' : ''}`}
                  tabIndex={0}
                  onMouseEnter={() => selectPanel(idx)}
                  onClick={() => selectPanel(idx)}
                  onFocus={() => selectPanel(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectPanel(idx);
                    }
                  }}
                >
                  <div className="tourism-triptych-topbar" aria-hidden="true" />
                  <img
                    src={panel.image}
                    alt={panel.imageAlt}
                    className="tourism-triptych-photo"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="tourism-triptych-scrim" aria-hidden="true" />

                  <div className="tourism-triptych-content">
                    <div className="tourism-triptych-inner">
                      <div className="tourism-triptych-head">
                        <span className="tourism-triptych-num">{panel.num}</span>
                        <span className="tourism-triptych-kicker">{panel.kicker}</span>
                      </div>

                      <h3>{panel.title}</h3>

                      <div className="tourism-triptych-detail">
                        <p className="tourism-triptych-summary">{panel.summary}</p>
                        <p className="tourism-triptych-highlight">{panel.highlight}</p>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="print-timetable atlas-reveal">
            <div>
              <span className="chapter-time">{tourismSection?.itineraryKicker}</span>
              <dl className="timetable-rows">
                {dayItinerary.map((slot, idx) => (
                  <div key={idx} className="timetable-row">
                    <dt className="timetable-hour">{slot.time}</dt>
                    <dd className="timetable-desc">
                      <strong>{slot.title}</strong>
                      <span>{slot.detail}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <aside className="tourism-map-portal" aria-label={t('tourism.mapAsideLabel')}>
              {typeof onOpenMap === 'function' ? (
                <button
                  type="button"
                  className="tourism-map-portal__preview"
                  onClick={onOpenMap}
                  aria-label={t('tourism.openMap')}
                >
                  <img
                    src="/long-son-map/tiles/overview.webp"
                    alt={t('tourism.mapAlt')}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="tourism-map-portal__badge">{t('tourism.mapBadge')}</span>
                  <span className="tourism-map-portal__dot" aria-hidden="true" />
                </button>
              ) : (
                <div className="tourism-map-portal__preview">
                  <img
                    src="/long-son-map/tiles/overview.webp"
                    alt={t('tourism.mapAlt')}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              )}

              <div className="tourism-map-portal__body">
                <span className="chapter-time">{tourismSection?.portal?.kicker}</span>
                <h3 className="tourism-map-portal__title">{tourismSection?.portal?.title}</h3>
                <p className="tourism-map-portal__desc">{tourismSection?.portal?.desc}</p>
              </div>

              {typeof onOpenMap === 'function' && (
                <div className="tourism-map-portal__foot">
                  <button
                    type="button"
                    className="tourism-map-trigger-btn"
                    onClick={onOpenMap}
                  >
                    <span>{t('tourism.exploreMap')}</span>
                    <span className="tourism-map-trigger-btn__arrow" aria-hidden="true">→</span>
                  </button>
                </div>
              )}
            </aside>
          </div>
        </div>
      </section>

      <section
        id="act-sunset"
        className="sunset-section"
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
              <div className="sunset-moments">
                {(tourismSection?.sunset?.moments || []).map((m, idx) => (
                  <span key={idx}>{m}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
});

export default ChapterTourism;
