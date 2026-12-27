import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import SplitNumber from './SplitNumber';
import { useI18n } from '../i18n/I18nContext';
import '../styles/chapter-tourism.css';

// Chương 02 (#chapter-03): Hành Lang Không Gian Ngang Bất Đối Xứng (90° Horizontal Spatial Corridor).
// Folio 00 (Trang bìa mở hành lang + 3 dòng số liệu kẻ chỉ dọc) nằm ngay trong băng ngang,
// hé tự nhiên mép Chặng 01 ở rìa phải ngay khi vừa cuộn tới — xóa hẳn khoảng trống chết và dải KPI rời.
// Sau đó người đọc đi xuyên ngang 3 lớp thực địa: 01 Cửa ngõ Nhà Lớn → 02 Đồng muối & làng bè
// → 03 Rừng đước vùng đệm xanh, rồi rẽ góc 90° đỏ son xuống Chương 03 (Ẩm thực).
// TUYỆT ĐỐI KHÔNG dùng GSAP pin: true (chỉ dùng CSS position: sticky) và 0 đồ họa hoạt hình / card SaaS.
function getOffsetLeftInTrack(el, container) {
  let x = 0;
  let cur = el;
  while (cur && cur !== container) {
    x += cur.offsetLeft || 0;
    cur = cur.offsetParent;
  }
  return x;
}

const ChapterTourism = memo(function ChapterTourism({
  tourismSection,
  tourismMetrics,
  tourismTriptych,
  onScrollTo,
}) {
  const { t } = useI18n();
  const sectionRef = useRef(null);
  const corridorRef = useRef(null);
  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const slidesRef = useRef(null);
  const watermarkRef = useRef(null);
  const elbowRef = useRef(null);
  const imgRefs = useRef([]);
  const stopElsRef = useRef([]);
  const navRef = useRef(null);
  const tabRefs = useRef([]);
  const scrollTriggerRef = useRef(null);

  const safeMetrics = Array.isArray(tourismMetrics) ? tourismMetrics : [];
  const safeTriptych = Array.isArray(tourismTriptych) ? tourismTriptych : [];
  const count = safeTriptych.length;

  const initialIdx = () => (typeof window !== 'undefined' && window.innerWidth < 960 ? 0 : -1);
  const [activeIdx, setActiveIdx] = useState(initialIdx);
  const activeIdxRef = useRef(activeIdx);

  const watermarkText = useMemo(() => {
    if (!safeTriptych.length) return '';
    return safeTriptych
      .map((p) => (p.tabLabel || p.title || '').replace(/^\d+\s*·\s*/, '').trim())
      .filter(Boolean)
      .join('  ·  ');
  }, [safeTriptych]);

  // Entrance animations + Horizontal Spatial Corridor scroll scrub (ZERO GSAP pin)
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
            start: 'top 84%',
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
              start: 'top 84%',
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
            start: 'top 84%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        '.corridor-intro__head, .corridor-intro__metrics',
        { y: 28, opacity: 0.2 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.08,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 92%',
            end: 'top 42%',
            scrub: 0.35,
          },
        }
      );
    }, sectionRef);

    const mm = gsap.matchMedia();

    // Desktop (>= 960px): hành lang 4 nhịp (step 0 = Folio 00 mở đầu, step 1..count = 3 chặng thực địa)
    // cuộn nhẹ tự bắt nhịp (shown + lead + beatTween như FormationHistory.jsx, ZERO GSAP pin).
    mm.add('(min-width: 960px)', () => {
      const corridorEl = corridorRef.current;
      const stageEl = stageRef.current;
      const trackEl = trackRef.current;
      if (!corridorEl || !stageEl || !trackEl || count === 0) return undefined;

      const BEAT_S = 0.78;
      const LEAD_FACTOR = 0.055;
      const lastStep = Math.max(1, count);

      const shown = { step: 0 };
      const lead = { step: 0 };
      let target = 0;
      let beatTween = null;
      let stageW = stageEl.clientWidth || window.innerWidth;

      const syncStageWidth = () => {
        const nextW = stageEl.clientWidth || window.innerWidth;
        if (nextW > 0) {
          stageW = nextW;
          corridorEl.style.setProperty('--stage-w', `${stageW}px`);
        }
      };

      const getStopXs = (maxShift) => {
        const xs = [0]; // step 0: Folio 00
        for (let i = 0; i < count; i += 1) {
          if (i === count - 1) {
            xs.push(maxShift);
          } else {
            const el = stopElsRef.current[i];
            xs.push(
              el
                ? Math.max(0, Math.min(maxShift, getOffsetLeftInTrack(el, trackEl)))
                : ((i + 1) / lastStep) * maxShift
            );
          }
        }
        return xs;
      };

      const draw = () => {
        const pos = Math.max(0, Math.min(lastStep, shown.step + lead.step));
        const maxShift = Math.max(0, trackEl.scrollWidth - stageW);
        const stopXs = getStopXs(maxShift);
        const lo = Math.min(lastStep, Math.floor(pos));
        const hi = Math.min(lastStep, Math.ceil(pos));
        const frac = pos - lo;
        const shiftX = stopXs[lo] + (stopXs[hi] - stopXs[lo]) * frac;

        trackEl.style.transform = `translate3d(${(-shiftX).toFixed(1)}px, 0, 0)`;

        if (watermarkRef.current) {
          watermarkRef.current.style.transform = `translate3d(${(-shiftX * 0.28).toFixed(1)}px, 0, 0)`;
        }

        if (elbowRef.current) {
          const elbowP = Math.max(0, Math.min(1, (pos - (lastStep - 0.16)) / 0.16));
          elbowRef.current.style.strokeDashoffset = (100 * (1 - elbowP)).toFixed(1);
          elbowRef.current.style.opacity = elbowP > 0.02 ? '1' : '0';
        }

        const stageCenter = stageW * 0.5;
        for (let i = 0; i < count; i += 1) {
          const img = imgRefs.current[i];
          const stop = stopElsRef.current[i];
          if (!img || !stop) continue;
          const stopLeft = getOffsetLeftInTrack(stop, trackEl);
          const stopCenter = stopLeft + stop.offsetWidth * 0.5 - shiftX;
          const norm = Math.max(-1.2, Math.min(1.2, (stopCenter - stageCenter) / Math.max(1, stageW)));
          img.style.transform = `translate3d(${(norm * 24).toFixed(1)}px, 0, 0) scale(1.07)`;
        }
      };

      const onScroll = (progress) => {
        const clamped = Math.max(0, Math.min(1, progress));
        const exact = clamped * lastStep;
        const nextStep = Math.min(count, Math.round(exact));
        const nextTabIdx = nextStep - 1; // -1 on Folio 00, 0..count-1 on Stops 01..03
        const ahead = exact - nextStep;
        const nextLead = { step: Math.max(-0.5, Math.min(0.5, ahead)) * LEAD_FACTOR };
        const changed = nextStep !== target;

        if (changed) {
          target = nextStep;
          shown.step += lead.step - nextLead.step;
          beatTween?.kill();
          beatTween = gsap.to(shown, {
            step: nextStep,
            duration: BEAT_S,
            ease: 'power2.inOut',
            onUpdate: draw,
          });
          activeIdxRef.current = nextTabIdx;
          setActiveIdx(nextTabIdx);
        }
        lead.step = nextLead.step;
        draw();
      };

      syncStageWidth();
      // Sync initial tab highlight accurately on desktop mount
      activeIdxRef.current = -1;
      setActiveIdx(-1);
      draw();

      const ro = typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncStageWidth();
            draw();
          })
        : null;
      ro?.observe(stageEl);

      const st = ScrollTrigger.create({
        trigger: corridorEl,
        start: 'top top',
        end: 'bottom bottom',
        invalidateOnRefresh: true,
        onUpdate: (self) => onScroll(self.progress),
        onRefresh: (self) => {
          syncStageWidth();
          onScroll(self.progress);
        },
      });
      scrollTriggerRef.current = st;
      onScroll(st.progress || 0);

      return () => {
        scrollTriggerRef.current = null;
        beatTween?.kill();
        ro?.disconnect();
        st.kill();
        corridorEl.style.removeProperty('--stage-w');
        if (trackEl) trackEl.style.transform = '';
        if (watermarkRef.current) watermarkRef.current.style.transform = '';
        if (elbowRef.current) {
          elbowRef.current.style.strokeDashoffset = '';
          elbowRef.current.style.opacity = '';
        }
        imgRefs.current.forEach((img) => {
          if (img) img.style.transform = '';
        });
        if (window.innerWidth < 960 && activeIdxRef.current < 0) {
          activeIdxRef.current = 0;
          setActiveIdx(0);
        }
      };
    });

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, [count]);

  // Mobile (< 960px): sync active tab when user swipes full-width slide deck (.corridor-slides)
  useEffect(() => {
    const slidesEl = slidesRef.current;
    if (!slidesEl || count <= 1) return undefined;

    let timer = 0;
    const onScroll = () => {
      if (window.innerWidth >= 960) return;
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const slideW = Math.max(1, slidesEl.clientWidth);
        const bestIdx = Math.max(0, Math.min(count - 1, Math.round(slidesEl.scrollLeft / slideW)));
        if (bestIdx !== activeIdxRef.current) {
          activeIdxRef.current = bestIdx;
          setActiveIdx(bestIdx);
        }
      }, 60);
    };

    slidesEl.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (timer) window.clearTimeout(timer);
      slidesEl.removeEventListener('scroll', onScroll);
    };
  }, [count]);

  // Mobile (< 960px): keep active tab centered horizontally inside .corridor-nav without jolting page scroll
  useEffect(() => {
    if (window.innerWidth >= 960 || activeIdx < 0) return;
    const navEl = navRef.current;
    const tabEl = tabRefs.current[activeIdx];
    if (!navEl || !tabEl) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const targetLeft = Math.max(
      0,
      tabEl.offsetLeft - (navEl.clientWidth - tabEl.offsetWidth) * 0.5
    );
    navEl.scrollTo({ left: targetLeft, behavior: reduced ? 'auto' : 'smooth' });
  }, [activeIdx]);

  const jumpToStop = useCallback(
    (idx) => {
      if (count === 0) return;
      const clamped = Math.max(0, Math.min(count - 1, idx));
      activeIdxRef.current = clamped;
      setActiveIdx(clamped);

      const isDesktop = window.innerWidth >= 960;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (isDesktop && !reduced) {
        const st = scrollTriggerRef.current;
        if (st && typeof st.start === 'number' && typeof st.end === 'number' && st.end > st.start) {
          const targetP = count <= 0 ? 0 : (clamped + 1) / count;
          const y = st.start + (st.end - st.start) * targetP;
          if (typeof onScrollTo === 'function') {
            onScrollTo(y, { duration: 0.9 });
          } else {
            window.scrollTo({ top: y, behavior: 'smooth' });
          }
          return;
        }
      }

      const stop = stopElsRef.current[clamped];
      const slidesEl = slidesRef.current;
      if (!stop) return;

      if (!isDesktop && slidesEl) {
        const left = clamped * slidesEl.clientWidth;
        slidesEl.scrollTo({ left, behavior: reduced ? 'auto' : 'smooth' });
        return;
      }

      stop.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    },
    [count, onScrollTo]
  );

  const handleTabKeyDown = useCallback(
    (e, idx) => {
      if (count === 0) return;
      let nextIdx = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % count;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + count) % count;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = count - 1;
      else if (e.key === 'Enter' || e.key === ' ') nextIdx = idx;

      if (nextIdx !== null) {
        e.preventDefault();
        jumpToStop(nextIdx);
        tabRefs.current[nextIdx]?.focus();
      }
    },
    [count, jumpToStop]
  );

  const mobileSlideIdx = Math.max(0, Math.min(Math.max(0, count - 1), activeIdx));

  return (
    <section
      ref={sectionRef}
      id="chapter-03"
      className="atlas-section tourism-corridor-section"
      aria-label={t('tourism.label')}
    >
      {(tourismSection || count > 0) && (
        <div ref={corridorRef} className="tourism-corridor">
          <div ref={stageRef} className="tourism-corridor__stage">
            {/* Dải chữ nền IN HOA — chạy xuyên suốt sau đoạn thân bài & giữa bức ảnh */}
            <div className="tourism-corridor__watermark-band" aria-hidden="true">
              <div className="tourism-corridor__watermark" ref={watermarkRef}>
                <span>{watermarkText}</span>
                <span>{watermarkText}</span>
              </div>
            </div>

            <div ref={trackRef} className="tourism-corridor__track">
              {/* Folio 00 — Trang bìa mở hành lang hợp nhất tiêu đề & 3 dòng số liệu kẻ chỉ dọc */}
              <div className="corridor-stop corridor-stop--intro">
                <header className="atlas-header corridor-intro__head atlas-reveal">
                  <span className="chapter-time">{tourismSection?.kicker}</span>
                  <h2 className="atlas-title">{tourismSection?.heading}</h2>
                  <p className="tourism-header-lead">{tourismSection?.lead}</p>
                </header>

                <dl
                  className="tourism-metrics-row corridor-intro__metrics"
                  aria-label={t('tourism.metricsLabel')}
                >
                  <div className="tourism-metrics-rule" aria-hidden="true" />
                  {safeMetrics.map((item, idx) => (
                    <div key={idx} className="tourism-metric-item">
                      <dt className="tourism-metric-val">
                        <SplitNumber text={item.value} />
                      </dt>
                      <dd className="tourism-metric-label">{item.label}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* 3 chặng thực địa (trên mobile tách thành băng vuốt ngang scroll-snap độc lập) */}
              <div ref={slidesRef} className="corridor-slides">
                {safeTriptych.map((panel, idx) => (
                  <article
                    key={panel.id || idx}
                    ref={(el) => {
                      stopElsRef.current[idx] = el;
                    }}
                    className={`corridor-stop corridor-stop--${idx}`}
                  >
                    {idx === 0 && (
                      <>
                        <div className="corridor-copy corridor-copy--lead">
                          <span className="corridor-num">{panel.num}</span>
                          <span className="corridor-kicker">{panel.kicker}</span>
                          <h3 className="corridor-title">{panel.title}</h3>
                          <p className="corridor-summary">{panel.summary}</p>
                          <p className="corridor-highlight">{panel.highlight}</p>
                        </div>
                        <figure className="corridor-frame corridor-frame--gate">
                          <img
                            ref={(el) => {
                              imgRefs.current[idx] = el;
                            }}
                            src={panel.image}
                            alt={panel.imageAlt || panel.title}
                            loading="eager"
                            decoding="async"
                          />
                        </figure>
                      </>
                    )}

                    {idx === 1 && (
                      <div className="corridor-spread">
                        <figure className="corridor-frame corridor-frame--wide">
                          <img
                            ref={(el) => {
                              imgRefs.current[idx] = el;
                            }}
                            src={panel.image}
                            alt={panel.imageAlt || panel.title}
                            loading="lazy"
                            decoding="async"
                          />
                        </figure>
                        <div className="corridor-copy corridor-copy--side">
                          <span className="corridor-num">{panel.num}</span>
                          <span className="corridor-kicker">{panel.kicker}</span>
                          <h3 className="corridor-title">{panel.title}</h3>
                          <p className="corridor-summary">{panel.summary}</p>
                          <p className="corridor-highlight">{panel.highlight}</p>
                        </div>
                      </div>
                    )}

                    {idx >= 2 && (
                      <>
                        <div className="corridor-copy corridor-copy--exit">
                          <span className="corridor-num">{panel.num}</span>
                          <span className="corridor-kicker">{panel.kicker}</span>
                          <h3 className="corridor-title">{panel.title}</h3>
                          <p className="corridor-summary">{panel.summary}</p>
                          <p className="corridor-highlight">{panel.highlight}</p>
                        </div>
                        <figure className="corridor-frame corridor-frame--edge">
                          <img
                            ref={(el) => {
                              imgRefs.current[idx] = el;
                            }}
                            src={panel.image}
                            alt={panel.imageAlt || panel.title}
                            loading="lazy"
                            decoding="async"
                          />
                        </figure>

                        {/* Nét mực đỏ son rẽ góc 90° đổ thẳng xuống đầu sợi sông Chương 03 */}
                        <svg
                          className="corridor-elbow"
                          viewBox="0 0 120 220"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            ref={elbowRef}
                            d="M 0 12 L 72 12 Q 96 12 96 36 L 96 220"
                            stroke="#9C422B"
                            strokeWidth="1.6"
                            strokeDasharray="100"
                            strokeDashoffset="100"
                            pathLength="100"
                          />
                        </svg>
                      </>
                    )}
                  </article>
                ))}
              </div>
            </div>

            {/* Thanh neo 3 chặng tối giản (giữ .tourism-triptych / .tourism-triptych-panel cho /admin) */}
            {count > 0 && (
              <div className="corridor-nav-bar">
                <div
                  ref={navRef}
                  className="tourism-triptych corridor-nav"
                  role="tablist"
                  aria-label={t('tourism.pillarsLabel')}
                >
                  {safeTriptych.map((panel, idx) => {
                    const isExpanded = activeIdx === idx;
                    return (
                      <button
                        key={panel.id || idx}
                        ref={(el) => {
                          tabRefs.current[idx] = el;
                        }}
                        type="button"
                        role="tab"
                        tabIndex={isExpanded || (activeIdx < 0 && idx === 0) ? 0 : -1}
                        aria-selected={isExpanded}
                        className={`tourism-triptych-panel corridor-nav__btn ${
                          isExpanded ? 'is-expanded' : ''
                        }`}
                        onClick={() => jumpToStop(idx)}
                        onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      >
                        <span className="corridor-nav__label">{panel.tabLabel}</span>
                        <span className="corridor-nav__rule" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>

                {/* Nút chuyển slide mảnh trên di động (ẩn hoàn toàn trên desktop) */}
                <div className="corridor-slide-arrows">
                  <button
                    type="button"
                    className="corridor-slide-arrow"
                    aria-label={t('tourism.prevSlide')}
                    disabled={mobileSlideIdx <= 0}
                    onClick={() => jumpToStop(mobileSlideIdx - 1)}
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path
                        d="M10 3.5L5.5 8L10 12.5"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="corridor-slide-arrow"
                    aria-label={t('tourism.nextSlide')}
                    disabled={mobileSlideIdx >= count - 1}
                    onClick={() => jumpToStop(mobileSlideIdx + 1)}
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path
                        d="M6 3.5L10.5 8L6 12.5"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
});

export default ChapterTourism;
