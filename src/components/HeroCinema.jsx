import { memo, useEffect } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { createTiltController } from './diorama/tiltController';
import HeroAtmosphereCanvas from './hero/HeroAtmosphereCanvas';
import '../styles/hero-journal.css';

// Họa phẩm khắc nét mực cổ điển cho từng ô ở dải mục lục cuối hero, đồng bộ nét in với badge-01.webp.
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
    <svg className="hj-band-badge hj-band-badge--engraved" viewBox="0 0 100 80" fill="none" aria-hidden="true">
      {/* Tia nắng sớm đất nung đứt quãng đồng bộ badge-01.webp */}
      <g className="hj-badge-accent" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round">
        <path d="M56 19v-7M56 8V5" />
        <path d="M47 21l-4-6M40 11l-1.8-2.6" />
        <path d="M65 21l4-6M72 11l1.8-2.6" />
        <path d="M39 27l-7-3.6M28 21.5l-2.8-1.4" />
        <path d="M73 27l7-3.6M84 21.5l2.8-1.4" />
        <path d="M77 35h7M88 35h3" />
      </g>
      {/* Chim hải âu cửa biển */}
      <path d="M23 19c1.8-1.8 3.6-1.4 4.8.4c1.2-1.8 3-2.2 4.8-.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M75 15.5c1.3-1.4 2.7-1.1 3.6.3c.9-1.4 2.3-1.7 3.6-.3" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      {/* Vầng mặt trời sớm sau làng bè */}
      <path d="M46 37a10.5 10.5 0 0 1 20 0" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
      {/* Thuyền ghe bầu Long Sơn với cánh buồm căng gió & nan buồm khắc mảnh */}
      <path d="M27 16v30" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M27 17.5c11.5 4.8 17.5 13.8 18.2 25.5H27" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27 24c6.6 1.2 11.4 2.4 14.4 4" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
      <path d="M27 31.5c8.4.8 13.4 1.6 16.8 2.6" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
      <path d="M27 38.5c9.6.4 14.6.8 17.8 1.2" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
      {/* Cánh buồm phụ phía mũi & dây chằng */}
      <path d="M27 19.5L17.5 39h9.5" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 45.5c2.5 5 5.4 8 10.5 8.5h22.5c5.2-.5 8-3.8 10-8.5H12Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M15.5 49.5h35.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="17.5" cy="47.6" r="1" fill="currentColor" />
      {/* Nhà bè nuôi hàu trên cọc gỗ phía hữu ngạn */}
      <path d="M62 43.5L74 36.5l12 7" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M65 42.5V54M83 42.5V54M71 45v9M77 45v9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M60.5 49.5h27" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M66.5 40.8h15" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      {/* Đường chân trời & 3 lớp sóng cửa biển */}
      <path d="M4 54.5h92" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M8 60.5q5.5-3.2 11 0t11 0t11 0t11 0t11 0t11 0t11 0t7-1.6" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
      <path d="M11 66.5q5.5-3.2 11 0t11 0t11 0t11 0t11 0t11 0t11 0" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
      <path d="M16 72.5q5.5-3 11 0t11 0t11 0t11 0t11 0t11 0" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
    </svg>
  ),
  heritage: () => (
    <svg className="hj-band-badge hj-band-badge--engraved" viewBox="0 0 100 80" fill="none" aria-hidden="true">
      {/* Tia sáng đất nung tỏa sau nóc Nhà Lớn đồng bộ badge-01.webp */}
      <g className="hj-badge-accent" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round">
        <path d="M50 15V9M50 5.5V3.5" />
        <path d="M40 17l-3.6-5.6M33.8 8.2L32 5.6" />
        <path d="M60 17l3.6-5.6M66.2 8.2L68 5.6" />
        <path d="M31 23l-6.4-3.8M20.6 17l-2.6-1.5" />
        <path d="M69 23l6.4-3.8M79.4 17l2.6-1.5" />
        <path d="M22 31h-6.5M11.5 31H9" />
        <path d="M78 31h6.5M88.5 31H91" />
      </g>
      {/* Đôi chim bay trên mái ngói */}
      <path d="M24 14.5c1.5-1.5 3-1.2 4 .3c1-1.5 2.5-1.8 4-.3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M70 14.5c1.4-1.4 2.8-1.1 3.8.3c1-1.4 2.4-1.7 3.8-.3" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      {/* Nóc mái thượng Nhà Lớn Long Sơn với đầu đao uốn cong */}
      <path d="M35 24c4.5-.8 10-2.6 15-5.8c5 3.2 10.5 5 15 5.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M31 28.5c6-1 13-3.5 19-8.2c6 4.7 13 7.2 19 8.2" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
      {/* Mái ngói âm dương tầng chính xòe rộng */}
      <path d="M16 39.5c11.5-1.8 23-6 34-12.5c11 6.5 22.5 10.7 34 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 39.5h56" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      {/* Đường sống ngói khắc mảnh */}
      <path d="M38 30.8L31 39.2M44 29.2L41 39.2M50 28.2V39.2M56 29.2L59 39.2M62 30.8L69 39.2" stroke="currentColor" strokeWidth="1.05" strokeLinecap="round" />
      {/* Hàng cột gỗ, hoành phi & gian chánh điện */}
      <path d="M27 39.5V54M37 39.5V54M63 39.5V54M73 39.5V54" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
      <path d="M43 39.5V54M57 39.5V54" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      {/* Hoành phi & cửa gỗ chính */}
      <rect x="44.5" y="42" width="11" height="3.8" rx="0.8" stroke="currentColor" strokeWidth="1.2" />
      <path d="M46.5 54v-5.5a3.5 3.5 0 0 1 7 0V54" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
      {/* Tán cây cổ thụ hai bên sân */}
      <path d="M12 54v-6.5M12 48.5c-2.5-1-3.2-3.6-1.2-5c1.4-1 3.6-.6 4.4.8c1.4-.4 2.8.8 2.4 2.4c-.3 1.4-1.8 2.2-3.2 2" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M88 54v-6.5M88 48.5c2.5-1 3.2-3.6 1.2-5c-1.4-1-3.6-.6-4.4.8c-1.4-.4-2.8.8-2.4 2.4c.3 1.4 1.8 2.2 3.2 2" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
      {/* Nền sân gạch & 3 lớp sóng bao quanh đảo */}
      <path d="M4 54.5h92" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M8 60.5q5.5-3.2 11 0t11 0t11 0t11 0t11 0t11 0t11 0t7-1.6" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
      <path d="M11 66.5q5.5-3.2 11 0t11 0t11 0t11 0t11 0t11 0t11 0" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
      <path d="M16 72.5q5.5-3 11 0t11 0t11 0t11 0t11 0t11 0" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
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
              src={hero.image}
              alt={hero.bgAlt}
              className="hero-photo hero-photo-bg"
              fetchpriority="high"
              decoding="sync"
            />
            <div className="hj-sun-shimmer" />
          </div>

          <div className="hj-top-paper-tint" aria-hidden="true" />

          <HeroAtmosphereCanvas containerRef={heroStageRef} />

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
                <span>{hero.kicker}</span>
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

              <p className="hj-script-sub">{hero.scriptSub}</p>
              <p className="hj-desc">{hero.desc}</p>

              <div className="hj-cta-row">
                <button type="button" className="hj-btn-primary" onClick={onExplore}>
                  <span>{hero.ctaStart}</span>
                  <span aria-hidden="true">→</span>
                </button>

                <span className="hj-cta-sep" aria-hidden="true" />

                <button
                  type="button"
                  className="hj-btn-secondary"
                  onClick={() => onNavigate && onNavigate('chapter-epilogue')}
                >
                  <span className="hj-btn-circle" aria-hidden="true">
                    <svg viewBox="0 0 12 12" width="10" height="10">
                      <path d="M3 2.2 L10 6 L3 9.8 Z" fill="currentColor" />
                    </svg>
                  </span>
                  <span className="hj-btn-sec-text">
                    {hero.ctaItineraryLine1}
                    <br />
                    {hero.ctaItineraryLine2}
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
                {hero.polaroids.map((photo, idx) => (
                  <figure key={idx} className={`hj-polaroid hj-polaroid--${idx === 0 ? 'top' : 'bottom'}`}>
                    <img src={photo.image} alt="" decoding="async" />
                    <figcaption className="hj-polaroid-cap">{photo.caption}</figcaption>
                  </figure>
                ))}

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
                      {hero.sealBottom}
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
