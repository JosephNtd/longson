import { memo, useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import '../styles/economy-scroll.css';

gsap.registerPlugin(ScrollTrigger);

const PANEL_TINTS = ['#F5F1E8', '#F3F0E7', '#F2EFE8'];

const ChapterEconomy = memo(function ChapterEconomy({
  economySection,
  economyChapters,
  onNavigate,
  onOpenDossier,
}) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const progressFillRef = useRef(null);
  const scrollTriggerRef = useRef(null);

  const [activeIdx, setActiveIdx] = useState(0);

  const total = economyChapters.length || 3;
  const activeTint = PANEL_TINTS[activeIdx] || PANEL_TINTS[0];

  const handleJumpToPanel = useCallback(
    (idx) => {
      const st = scrollTriggerRef.current;
      if (st && window.matchMedia('(min-width: 960px)').matches) {
        const progress = total > 1 ? idx / (total - 1) : 0;
        const targetY = st.start + progress * (st.end - st.start);
        if (typeof onNavigate === 'function') onNavigate(targetY);
        else window.scrollTo({ top: targetY, behavior: 'smooth' });
        return;
      }
      const panelEl = trackRef.current?.children[idx];
      if (panelEl) panelEl.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    },
    [onNavigate, total]
  );

  useEffect(() => {
    const stageEl = stageRef.current;
    const trackEl = trackRef.current;
    if (!stageEl || !trackEl || total < 2) return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 960px)', () => {
        const photoImgs = gsap.utils.toArray('.econ-photo-img', trackEl);
        const getMaxShift = () => Math.max(0, trackEl.scrollWidth - stageEl.clientWidth);

        const tween = gsap.to(trackEl, {
          x: () => -getMaxShift(),
          ease: 'none',
          scrollTrigger: {
            trigger: stageEl,
            start: 'top top',
            end: () => `+=${Math.max(stageEl.clientWidth * (total - 1) * 0.92, 1380)}`,
            pin: true,
            scrub: 0.65,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const prog = self.progress;
              const nextIdx = Math.min(total - 1, Math.max(0, Math.round(prog * (total - 1))));
              setActiveIdx((prev) => (prev === nextIdx ? prev : nextIdx));

              if (progressFillRef.current) {
                progressFillRef.current.style.transform = `scaleX(${prog.toFixed(4)})`;
              }

              for (let i = 0; i < photoImgs.length; i += 1) {
                const rel = prog - (total > 1 ? i / (total - 1) : 0);
                photoImgs[i].style.transform = `scale(1.06) translate3d(${(rel * 10).toFixed(2)}%, 0, 0)`;
              }
            },
          },
        });

        scrollTriggerRef.current = tween.scrollTrigger;

        return () => {
          scrollTriggerRef.current = null;
          gsap.set(photoImgs, { clearProps: 'transform' });
        };
      });
    }, sectionRef);

    return () => {
      scrollTriggerRef.current = null;
      ctx.revert();
    };
  }, [total]);

  useEffect(() => {
    const trackEl = trackRef.current;
    if (!trackEl) return undefined;
    const onMobileScroll = () => {
      if (window.matchMedia('(min-width: 960px)').matches) return;
      const maxScroll = Math.max(1, trackEl.scrollWidth - trackEl.clientWidth);
      const prog = Math.min(1, Math.max(0, trackEl.scrollLeft / maxScroll));
      const nextIdx = Math.min(total - 1, Math.max(0, Math.round(prog * (total - 1))));
      setActiveIdx((prev) => (prev === nextIdx ? prev : nextIdx));
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleX(${prog.toFixed(4)})`;
      }
    };
    trackEl.addEventListener('scroll', onMobileScroll, { passive: true });
    return () => trackEl.removeEventListener('scroll', onMobileScroll);
  }, [total]);

  return (
    <section
      ref={sectionRef}
      id="chapter-02"
      className="econ-scroll-section"
      style={{ '--econ-paper-tint': activeTint }}
      aria-label="Kinh tế và xã hội Long Sơn"
    >
      <div ref={stageRef} className="econ-stage">
        <header className="econ-head">
          <div className="econ-head-copy">
            <span className="chapter-time">{economySection?.kicker}</span>
            <h2 className="econ-heading">{economySection?.heading}</h2>
          </div>

          <nav className="econ-pager" aria-label="3 vùng sinh kế Long Sơn">
            {economyChapters.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                className={`econ-pager-btn ${activeIdx === idx ? 'is-active' : ''}`}
                onClick={() => handleJumpToPanel(idx)}
              >
                {ch.shortLabel}
              </button>
            ))}
          </nav>
        </header>

        <div ref={trackRef} className="econ-track">
          {economyChapters.map((chapter, idx) => {
            const numBig = `0${idx + 1}`;
            const isLast = idx === economyChapters.length - 1;

            return (
              <article
                key={chapter.id}
                id={`economy-${chapter.id}`}
                className={`econ-panel ${activeIdx === idx ? 'is-active' : ''}`}
              >
                <div className="econ-panel-inner">
                  <figure className="econ-figure">
                    <div className="econ-photo-viewport">
                      <img
                        src={chapter.image}
                        alt={chapter.title}
                        className="econ-photo-img"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>

                    <figcaption className="econ-figcap">
                      <span className="econ-cap-index">Hình {numBig}.</span>{' '}
                      <span>{chapter.imageCaption}</span>
                    </figcaption>
                  </figure>

                  <div className="econ-copy-col">
                    <div className="econ-meta-row">
                      <span>{chapter.num}</span>
                      <span className="econ-meta-sep" aria-hidden="true" />
                      <span>{chapter.tide}</span>
                    </div>
                    <p className="econ-place">{chapter.place}</p>
                    <h3 className="econ-title">{chapter.title}</h3>
                    <div className="econ-prose-group">
                      {chapter.paragraphs.map((para, pIdx) => (
                        <p key={pIdx} className="econ-prose">
                          {para}
                        </p>
                      ))}
                    </div>
                    <p className="econ-footnote">{chapter.footnote}</p>

                    {isLast && typeof onOpenDossier === 'function' && (
                      <button
                        type="button"
                        className="econ-dossier-btn"
                        onClick={() => onOpenDossier('chapter-02')}
                      >
                        <span>{economySection?.dossierCtaLabel || 'Đọc hồ sơ chi tiết'}</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="econ-progress-bar" aria-hidden="true">
          <div className="econ-progress-track">
            <div ref={progressFillRef} className="econ-progress-fill" />
          </div>
        </div>

        <div className="econ-mobile-bar">
          <span className="econ-mobile-swipe-cue" aria-hidden="true">
            ← Vuốt ngang để xem tiếp →
          </span>
          {typeof onOpenDossier === 'function' && (
            <button
              type="button"
              className="econ-dossier-btn"
              onClick={() => onOpenDossier('chapter-02')}
            >
              <span>{economySection?.dossierCtaLabel || 'Đọc hồ sơ chi tiết'}</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
});

export default ChapterEconomy;
