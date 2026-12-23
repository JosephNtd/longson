import { memo, useEffect } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { createTiltController } from './diorama/tiltController';
import '../styles/hero-journal.css';

// Icon cho từng ô ở dải mục lục cuối hero, chọn theo trường `badge` của HERO_DATA.highlights.
const BAND_BADGES = {
  overview: () => (
    <img
      src="/images/hero-assets/badge-01.webp"
      alt=""
      className="hj-band-badge"
      loading="eager"
      decoding="async"
    />
  ),
  river: () => (
    <svg className="hj-band-badge" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M36 28a10 10 0 0 1 16 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="hj-badge-accent" />
      <path d="M44 10v4.5M53.5 14.5l-3 3M35 14.5l2.5 2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className="hj-badge-accent" />
      <path d="M23 12v23" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
      <path d="M23 14c8.5 5 11.5 11.5 11.5 19H23" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10.5 35l3.5 6h21.5l4-6h-29Z" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" />
      <path d="M43 34h11v6M42 40h13" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 45q6-2.6 12 0t12 0t12 0t12 0" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
      <path d="M13 52q6-2.2 12 0t12 0t12 0" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" opacity="0.78" />
    </svg>
  ),
  heritage: () => (
    <svg className="hj-band-badge" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M32 10v4M22 14l2.5 2.5M42 14l-2.5 2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className="hj-badge-accent" />
      <path d="M13 20q2.2-2.2 4.4 0q2.2-2.2 4.4 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M10 31q11-2.5 22-13q11 10.5 22 13" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16 31h32" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M19 31v11M28 31v11M36 31v11M45 31v11" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
      <path d="M28 35h8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M8 42h48" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
      <path d="M11 48q6-2.4 12 0t12 0t12 0" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" className="hj-badge-accent" />
      <path d="M16 54q5.5-2 11 0t11 0t11 0" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" opacity="0.78" />
    </svg>
  ),
};

const HeroCinema = memo(function HeroCinema({ heroStageRef, hero, onExplore, onNavigate }) {
  const { t } = useI18n();

  useEffect(() => {
    const el = heroStageRef?.current;
    if (!el) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;

    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let rafId = 0;

    const tick = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      el.style.setProperty('--hj-px', cx.toFixed(4));
      el.style.setProperty('--hj-py', cy.toFixed(4));
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const startTick = () => {
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    const onMove = (e) => {
      if (el.classList.contains('is-offscreen')) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      tx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
      ty = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
      startTick();
    };

    const onLeave = () => {
      tx = 0;
      ty = 0;
      startTick();
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [heroStageRef]);

  // Máy cảm ứng (không có chuột): parallax theo độ nghiêng máy. iPhone chưa cấp quyền cảm biến,
  // hoặc máy không có cảm biến, thì các lớp tự trôi chậm để cảnh vẫn có chiều sâu.
  useEffect(() => {
    const el = heroStageRef?.current;
    if (!el) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (window.matchMedia('(pointer: fine)').matches) return undefined;

    const tilt = createTiltController();
    tilt.init();

    const startedAt = performance.now();
    let rafId = 0;
    let lastTs = 0;
    let inView = true;
    let pageVisible = !document.hidden;
    let cx = 0;
    let cy = 0;

    const tick = (now) => {
      rafId = 0;
      if (!inView || !pageVisible) return;
      const dt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 1 / 60;
      lastTs = now;

      const sample = tilt.update(dt);
      let tx;
      let ty;
      if (sample.active) {
        tx = sample.x;
        ty = sample.y;
      } else {
        const t = (now - startedAt) / 1000;
        tx = Math.sin(t * 0.34) * 0.46;
        ty = Math.sin(t * 0.23 + 1.2) * 0.32;
      }

      const k = Math.min(1, dt * 4.2);
      cx += (tx - cx) * k;
      cy += (ty - cy) * k;
      el.style.setProperty('--hj-px', cx.toFixed(4));
      el.style.setProperty('--hj-py', cy.toFixed(4));
      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (rafId || !inView || !pageVisible) return;
      lastTs = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      start();
    });
    io.observe(el);

    const onVisibility = () => {
      pageVisible = !document.hidden;
      start();
    };
    document.addEventListener('visibilitychange', onVisibility);
    start();

    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      if (rafId) window.cancelAnimationFrame(rafId);
      tilt.dispose();
      el.style.removeProperty('--hj-px');
      el.style.removeProperty('--hj-py');
    };
  }, [heroStageRef]);

  if (!hero) return null;

  return (
    <section
      ref={heroStageRef}
      className="hero-stage hero-journal"
      aria-label={t('hero.label')}
    >
      <div className="hero-cinema-layer">
        <div className="hero-cinema-enter">
          <div className="hj-bg-motion-wrap" aria-hidden="true">
            <img
              src="/images/hero-assets/hero-river.webp"
              alt={hero.bgAlt}
              className="hero-photo hero-photo-bg"
              fetchpriority="high"
              decoding="sync"
            />
            <div className="hj-sun-shimmer" />
          </div>

          <div className="hj-top-paper-tint" aria-hidden="true" />

          <img
            src="/images/hero-assets/vintage-map.webp"
            alt=""
            className="hj-vintage-map"
            aria-hidden="true"
            decoding="async"
          />

          <img
            src="/images/hero-assets/boat-etching.webp"
            alt=""
            className="hj-boat-etching"
            aria-hidden="true"
            decoding="async"
          />

          <div className="hero-title-depth hj-layout">
            <div className="hero-title-par hj-copy-col">
              <div className="hj-kicker">
                <span className="hj-kicker-line" aria-hidden="true" />
                <span>{t('hero.kicker')}</span>
                <span className="hj-kicker-line" aria-hidden="true" />
              </div>

              <h1 className="hero-title hj-title">
                <span className="hero-word-left">{hero.titleLeft}</span>{' '}
                <span className="hero-word-right hj-word-accent">
                  {hero.titleRight}
                  <svg className="hj-brush-underline" viewBox="0 0 210 18" aria-hidden="true">
                    <path
                      className="hj-brush-path"
                      pathLength="100"
                      d="M4 13 C 58 6, 132 4, 206 10"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="hj-script-sub">{t('hero.scriptSub')}</p>
              <p className="hj-desc">{t('hero.desc')}</p>

              <div className="hj-cta-row">
                <button type="button" className="hj-btn-primary" onClick={onExplore}>
                  <span>{t('hero.ctaStart')}</span>
                  <span aria-hidden="true">→</span>
                </button>

                <span className="hj-cta-sep" aria-hidden="true" />

                <button
                  type="button"
                  className="hj-btn-secondary"
                  onClick={() => onNavigate && onNavigate('chapter-03')}
                >
                  <span className="hj-btn-circle" aria-hidden="true">
                    <svg viewBox="0 0 12 12" width="10" height="10">
                      <path d="M3 2.2 L10 6 L3 9.8 Z" fill="currentColor" />
                    </svg>
                  </span>
                  <span className="hj-btn-sec-text">
                    {t('hero.ctaItineraryLine1')}
                    <br />
                    {t('hero.ctaItineraryLine2')}
                  </span>
                </button>
              </div>
            </div>

            <div className="hj-collage-col" aria-hidden="true">
              <div className="hj-route-pin">
                <svg className="hj-route-svg" viewBox="0 0 250 64" fill="none" aria-hidden="true">
                  <defs>
                    <mask id="hjRouteRevealMask">
                      <path
                        className="hj-route-mask-path"
                        pathLength="100"
                        d="M 8 46 C 34 48, 56 36, 76 26 C 92 18, 96 6, 84 6 C 72 6, 68 20, 82 28 C 98 37, 122 30, 142 26"
                        stroke="#FFFFFF"
                        strokeWidth="8"
                        strokeLinecap="round"
                        fill="none"
                      />
                    </mask>
                  </defs>
                  <path
                    d="M 8 46 C 34 48, 56 36, 76 26 C 92 18, 96 6, 84 6 C 72 6, 68 20, 82 28 C 98 37, 122 30, 142 26"
                    stroke="rgba(156, 66, 43, 0.72)"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeDasharray="2.6 4.8"
                    mask="url(#hjRouteRevealMask)"
                  />
                  <circle
                    className="hj-route-origin"
                    cx="8"
                    cy="46"
                    r="2.4"
                    fill="#F5F1E8"
                    stroke="rgba(156, 66, 43, 0.68)"
                    strokeWidth="1.25"
                  />
                  <g className="hj-route-dest">
                    <circle cx="146" cy="26" r="6.2" stroke="rgba(156, 66, 43, 0.55)" strokeWidth="1.15" />
                    <circle cx="146" cy="26" r="2.6" fill="#9C422B" />
                  </g>
                </svg>
                <span className="hj-pin-badge">Long Sơn</span>
              </div>

              <div className="hj-polaroids">
                <figure className="hj-polaroid hj-polaroid--top">
                  <img src="/images/places/nha-lon-gate.webp" alt="" decoding="async" />
                  <figcaption className="hj-polaroid-cap">{t('hero.polaroidTop')}</figcaption>
                </figure>
                <figure className="hj-polaroid hj-polaroid--bottom">
                  <img src="/images/history/history-02-ghesam.webp" alt="" decoding="async" />
                  <figcaption className="hj-polaroid-cap">{t('hero.polaroidBottom')}</figcaption>
                </figure>

                <svg viewBox="0 0 140 140" className="hj-postmark">
                  <defs>
                    <path id="hjSealTop" d="M 24,70 A 46,46 0 1,1 116,70" />
                    <path id="hjSealBot" d="M 116,70 A 46,46 0 1,1 24,70" />
                  </defs>
                  <circle cx="70" cy="70" r="64" fill="none" stroke="currentColor" strokeWidth="1.4" />
                  <circle cx="70" cy="70" r="58" fill="none" stroke="currentColor" strokeWidth="0.7" strokeDasharray="2 3" />
                  <circle cx="70" cy="70" r="34" fill="none" stroke="currentColor" strokeWidth="0.9" />
                  <text fontSize="10" letterSpacing="2.4" fill="currentColor" fontWeight="600">
                    <textPath href="#hjSealTop" startOffset="50%" textAnchor="middle">
                      LONG SƠN
                    </textPath>
                  </text>
                  <text fontSize="8.5" letterSpacing="1.8" fill="currentColor">
                    <textPath href="#hjSealBot" startOffset="50%" textAnchor="middle">
                      {t('hero.sealBottom')}
                    </textPath>
                  </text>
                  <path
                    d="M52 74 Q70 82 88 74 L84 78 Q70 84 56 78 Z M70 55 L70 73 M70 57 L81 71 L70 71 Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>

          <div className="hj-torn-corner hj-torn-corner--left" aria-hidden="true">
            <img
              src="/images/hero-assets/torn-left.webp"
              alt=""
              className="hj-torn-svg"
              decoding="async"
            />
            <img
              src="/images/hero-assets/sampan-etching.webp"
              alt=""
              className="hj-sampan-etching"
              decoding="async"
            />
          </div>

          <div className="hj-torn-corner hj-torn-corner--right" aria-hidden="true">
            <img
              src="/images/hero-assets/torn-right.webp"
              alt=""
              className="hj-torn-svg"
              decoding="async"
            />
          </div>
        </div>

        <div className="hero-intro-footer hj-scroll-footer">
          <button type="button" className="hj-scroll-cue" onClick={onExplore}>
            <span className="hj-mouse-icon" aria-hidden="true">
              <span className="hj-mouse-wheel" />
            </span>
            <span className="hj-scroll-label--desktop">{t('hero.scrollDesktop')}</span>
            <span className="hj-scroll-arrow--desktop" aria-hidden="true">↓</span>
            <span className="hj-scroll-arrow--mobile" aria-hidden="true">↑</span>
            <span className="hj-scroll-label--mobile">{t('hero.scrollMobile')}</span>
          </button>
        </div>

        <div className="hero-expanded-stage hj-torn-index-stage">
          <img
            src="/images/hero-assets/torn-band-full.webp"
            alt=""
            className="hj-torn-band-bg"
            aria-hidden="true"
            decoding="async"
          />

          <img
            src="/images/hero-assets/boat-etching.webp"
            alt=""
            className="hj-band-boat"
            aria-hidden="true"
            decoding="async"
          />

          <div className="hj-band-grid">
            {(hero.highlights || []).map((item) => {
              const BadgeIcon = BAND_BADGES[item.badge] || BAND_BADGES.overview;
              return (
                <button
                  key={item.num}
                  type="button"
                  className="hj-band-col"
                  onClick={() => onNavigate(item.target)}
                >
                  <span className="hj-band-badge-wrap">
                    <BadgeIcon />
                  </span>
                  <span className="hj-band-body">
                    <span className="hj-band-kicker">
                      {item.num} · {item.kicker || t('hero.bandKickerFallback')}
                    </span>
                    <strong className="hj-band-title">{item.title}</strong>
                    <span className="hj-band-sub">{item.sub}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="hero-paper-rise" aria-hidden="true" />
      </div>
    </section>
  );
});

export default HeroCinema;
