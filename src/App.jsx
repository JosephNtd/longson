import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import Navbar from './components/Navbar';
import HeroCinema from './components/HeroCinema';
import ChapterGeneral from './components/ChapterGeneral';
import ChapterTourism from './components/ChapterTourism';
import ChapterCulinary from './components/ChapterCulinary';
import ChapterCustoms from './components/ChapterCustoms';
import ChapterEpilogue from './components/ChapterEpilogue';
import LongSonNow from './components/footer/LongSonNow';
import ChapterDrawer from './components/ChapterDrawer';
import SocialRail from './components/SocialRail';
import EstuaryTidePreloaderRing from './components/EstuaryTidePreloaderRing';
import { useI18n } from './i18n/I18nContext';
import { restoreReadingPosition } from './i18n/readingPosition';

const loadMapModal = () => import('./components/LongSonMapModal');
const LongSonMapModal = lazy(loadMapModal);

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

// LanguageRoot dựng lại App mỗi khi đổi ngôn ngữ. Khi đó màn chờ vòng la bàn chạy lại như lúc vừa
// mở trang; restorePointRef giữ đoạn đang đọc, được khôi phục ngay trước khi màn chờ tan.
// onLangReady báo màn chờ mới đã che kín trang để LanguageRoot gỡ màn giấy chuyển tiếp.
// skipIntro (giảm chuyển động, hoặc khung xem thử của trang quản trị): không có màn chờ, khôi phục vị trí đọc ngay.
// story phải có đủ từ lúc dựng App: effect GSAP chạy một lần nên nội dung về sau sẽ làm ô số hiện sai.
// Muốn đổi nội dung thì dựng lại App bằng key mới, như lúc đổi ngôn ngữ.
export default function App({ story, skipIntro = false, restorePointRef = null, onLangReady = null }) {
  const { lang, t } = useI18n();
  const rootRef = useRef(null);
  const lenisRef = useRef(null);
  const heroStageRef = useRef(null);
  const navBrandRef = useRef(null);
  const folioPillsRef = useRef([]);
  const heroProgressRef = useRef(0);

  const lastNavBrandRef = useRef(false);
  const lastScrolledRef = useRef(false);
  const tourStopRef = useRef(null);

  const [isAssetsReady, setIsAssetsReady] = useState(skipIntro);
  const [isSiteReady, setIsSiteReady] = useState(skipIntro);
  const [isPreloaderMounted, setIsPreloaderMounted] = useState(!skipIntro);
  const finishRevealRef = useRef(null);
  const [showNavBrand, setShowNavBrand] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isTwilight, setIsTwilight] = useState(false);
  const [isRitualDark, setIsRitualDark] = useState(false);
  const [activeNavId, setActiveNavId] = useState('chapter-01');
  const [activeDossierId, setActiveDossierId] = useState(null);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [isJumpingTop, setIsJumpingTop] = useState(false);
  const progressRingRef = useRef(null);

  const handleOpenMap = useCallback(() => setIsMapOpen(true), []);
  const handleCloseMap = useCallback(() => setIsMapOpen(false), []);

  useEffect(() => {
    const trigger = () => {
      loadMapModal().catch(() => {});
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(trigger, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(trigger, 1800);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (isMapOpen) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [isMapOpen]);

  const activeDossier = activeDossierId ? story.chapterDossiers?.[activeDossierId] : null;

  const scrollToSection = useCallback((sectionId, options = {}) => {
    tourStopRef.current?.();
    const duration = options.duration ?? 1.2;
    if (typeof sectionId === 'number') {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(sectionId, { duration });
      } else {
        window.scrollTo({ top: sectionId, behavior: 'smooth' });
      }
      return;
    }
    if (sectionId === 'top') {
      const currentY = lenisRef.current ? lenisRef.current.scroll : window.scrollY;
      if (currentY > window.innerHeight * 2.5) {
        setIsJumpingTop(true);
        window.setTimeout(() => {
          if (lenisRef.current) {
            lenisRef.current.scrollTo(0, { immediate: true });
          } else {
            window.scrollTo({ top: 0, behavior: 'instant' });
          }
          window.requestAnimationFrame(() => {
            window.setTimeout(() => setIsJumpingTop(false), 60);
          });
        }, 180);
      } else if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { duration: 0.65 });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const target = document.getElementById(sectionId);
    if (!target) return;

    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, {
        duration,
        offset: -64,
        ...(options.easing ? { easing: options.easing } : {}),
      });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleOpenDossier = useCallback((chapterId) => {
    setActiveDossierId(chapterId);
  }, []);

  const handleHeroExplore = useCallback(() => {
    tourStopRef.current?.();

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      scrollToSection('chapter-01');
      return;
    }

    let rafId = null;
    let startTs = null;
    let lastTs = null;
    let active = true;
    let currentY = lenisRef.current ? lenisRef.current.scroll : window.scrollY;

    const onKeyInterrupt = (e) => {
      if (
        ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Escape'].includes(
          e.key
        )
      ) {
        stopTour();
      }
    };

    const stopTour = () => {
      if (!active) return;
      active = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      window.removeEventListener('wheel', stopTour);
      window.removeEventListener('touchstart', stopTour);
      window.removeEventListener('keydown', onKeyInterrupt);
      if (tourStopRef.current === stopTour) {
        tourStopRef.current = null;
      }
    };

    tourStopRef.current = stopTour;
    window.addEventListener('wheel', stopTour, { passive: true });
    window.addEventListener('touchstart', stopTour, { passive: true });
    window.addEventListener('keydown', onKeyInterrupt, { passive: true });

    const step = (ts) => {
      if (!active) return;
      if (startTs === null) {
        startTs = ts;
        lastTs = ts;
      }
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const remaining = maxY - currentY;
      if (remaining <= 1) {
        stopTour();
        return;
      }

      const elapsed = (ts - startTs) / 1000;
      const startEase = Math.min(1, elapsed / 0.35);
      const heroZone = window.innerHeight * 0.95;
      const blendZone = 280;
      let heroBoost = 1;
      if (currentY < heroZone) {
        heroBoost = 1.9;
      } else if (currentY < heroZone + blendZone) {
        const blendT = (currentY - heroZone) / blendZone;
        heroBoost = 1.9 - 0.9 * blendT;
      }

      const endEase = remaining < 180 ? Math.max(0.25, remaining / 180) : 1;
      const speed = 225 * (0.45 + 0.55 * startEase) * heroBoost * endEase;

      currentY = Math.min(maxY, currentY + speed * dt);

      if (lenisRef.current) {
        lenisRef.current.scrollTo(currentY, { immediate: true });
      } else {
        window.scrollTo(0, currentY);
        ScrollTrigger.update();
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
  }, [scrollToSection]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches;

    let lenis = null;
    let rafCallback = null;

    if (!prefersReducedMotion && isFinePointer) {
      lenis = new Lenis({
        duration: 0.78,
        lerp: 0.13,
        smoothWheel: true,
      });
      lenisRef.current = lenis;

      lenis.on('scroll', ScrollTrigger.update);
      rafCallback = (time) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(rafCallback);
      gsap.ticker.lagSmoothing(500, 33);
    }

    const setBrandVisible = (val) => {
      if (val !== lastNavBrandRef.current) {
        lastNavBrandRef.current = val;
        setShowNavBrand(val);
      }
    };

    const setScrolledGuarded = (val) => {
      if (val !== lastScrolledRef.current) {
        lastScrolledRef.current = val;
        setIsScrolled(val);
      }
    };

    let cleanupMouseMove = null;
    let heroCancelled = false;
    let ambientUnlockTimer = null;
    let hardSafetyReveal = null;

    const ctx = gsap.context(() => {
      ['chapter-01', 'chapter-03', 'chapter-04', 'chapter-05', 'chapter-epilogue'].forEach((chapId) => {
        const el = document.getElementById(chapId);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: 'top 46%',
          end: 'bottom 46%',
          onEnter: () => setActiveNavId(chapId),
          onEnterBack: () => setActiveNavId(chapId),
        });
      });

      ScrollTrigger.create({
        trigger: '.hero-stage',
        start: 'top bottom',
        end: 'bottom top',
        onLeave: () => heroStageRef.current?.classList.add('is-offscreen'),
        onEnterBack: () => heroStageRef.current?.classList.remove('is-offscreen'),
      });

      // Đồng bộ vùng tối Hoàng hôn (.sunset-section) và Chánh điện Nhà Lớn:
      // .cr-gate cao 330svh (desktop) / 300svh (mobile) với stage sticky 100svh; mốc 93% bottom
      // khớp chính xác tiến độ p = 0.90 khi khung mở toàn màn hình và lớp nền tối #0F0B08 bắt đầu phủ.
      // Với reduced-motion, .cr-gate giữ nền giấy sáng (height: auto) nên chỉ bật tối từ .cr-hall.
      ScrollTrigger.create({
        trigger: '.sunset-section',
        start: 'top 64px',
        end: 'bottom 42%',
        onToggle: (self) => setIsTwilight(self.isActive),
      });

      const crGateEl = rootRef.current?.querySelector('.cr-gate');
      const crHallEl = rootRef.current?.querySelector('.cr-hall');
      const crDawnEl = rootRef.current?.querySelector('.cr-dawn');
      const ritualStartEl = prefersReducedMotion ? crHallEl : crGateEl;
      if (ritualStartEl) {
        ScrollTrigger.create({
          trigger: ritualStartEl,
          start: prefersReducedMotion ? 'top 64px' : '93% bottom',
          endTrigger: crDawnEl || '.cr-wax',
          end: crDawnEl ? '45% 64px' : 'bottom 64px',
          onToggle: (self) => setIsRitualDark(self.isActive),
        });
      }

      if (prefersReducedMotion) {
        setBrandVisible(true);
        setIsSiteReady(true);
        setIsPreloaderMounted(false);
        return;
      }

      const stageEl = heroStageRef.current;
      let hasStartedBloom = false;

      const finishSetupAndReveal = () => {
        if (heroCancelled || hasStartedBloom || !stageEl) return;
        hasStartedBloom = true;
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
        // Vừa đổi ngôn ngữ: về đoạn đang đọc lúc màn chờ còn che kín. Mở trang lần đầu thì không có mốc.
        restoreReadingPosition(restorePointRef?.current, lenisRef.current);
        setIsSiteReady(true);

        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            if (heroCancelled || !stageEl) return;
            stageEl.classList.add('is-entering', 'is-revealed');
            ambientUnlockTimer = window.setTimeout(() => {
              stageEl.classList.remove('is-entering', 'is-revealed');
              stageEl.classList.add('is-settled');
              setIsPreloaderMounted(false);
            }, 1450);
          });
        });
      };

      if (skipIntro) {
        // Hero vào thẳng trạng thái cuối, không chạy vòng tròn nở.
        hasStartedBloom = true;
        stageEl?.classList.add('is-settled');
      } else {
        finishRevealRef.current = finishSetupAndReveal;

        const heroImgs = stageEl ? Array.from(stageEl.querySelectorAll('img.hero-photo')) : [];
        const decodePromises = heroImgs.map((img) => {
          if (img.complete && img.naturalWidth > 0) {
            return typeof img.decode === 'function' ? img.decode().catch(() => { }) : Promise.resolve();
          }
          return new Promise((resolve) => {
            const done = () => resolve();
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
          });
        });

        const fontsReady =
          document.fonts && document.fonts.ready
            ? document.fonts.ready.catch(() => { })
            : Promise.resolve();

        const minCurtain = new Promise((resolve) => window.setTimeout(resolve, 1100));
        const maxAssetsTimeout = new Promise((resolve) => window.setTimeout(resolve, 2600));
        hardSafetyReveal = window.setTimeout(() => {
          setIsAssetsReady(true);
          finishSetupAndReveal();
        }, 4200);

        Promise.race([
          Promise.all([...decodePromises, fontsReady, minCurtain]),
          maxAssetsTimeout,
        ]).then(() => {
          setIsAssetsReady(true);
        });
      }

      gsap.fromTo(
        '.ch1-reveal',
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.08,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.ch1-ledger-band',
            start: 'top 76%',
            once: true,
          },
        }
      );

      gsap.utils.toArray('.general-stats-row .digit-reel-strip').forEach((strip) => {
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
              trigger: '.general-stats-row',
              start: 'top 76%',
              once: true,
            },
          }
        );
      });

      gsap.fromTo(
        '.general-stat-item dd',
        { y: 8, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.08,
          delay: 0.25,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.general-stats-row',
            start: 'top 76%',
            once: true,
          },
        }
      );

      const mm = gsap.matchMedia();

      mm.add('(max-width: 959px)', () => {
        ScrollTrigger.create({
          start: 24,
          end: 'max',
          onUpdate: (self) => {
            const s = self.scroll();
            setScrolledGuarded(s > 20);
            setBrandVisible(s > 130);
          },
        });

        // Mobile cũng pin hero như desktop: chữ nhích lên, collage lui đi, dải mục lục trượt lên.
        // Không tween transform của .hj-collage-col, .hj-bg-motion-wrap, .hero-title-par:
        // các lớp này đang dịch theo độ nghiêng máy bằng CSS var.
        const heroTlMobile = gsap.timeline({
          scrollTrigger: {
            trigger: '.hero-stage',
            start: 'top top',
            end: '+=80%',
            pin: true,
            scrub: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              heroProgressRef.current = self.progress;
            },
          },
        });

        heroTlMobile
          .fromTo('.hero-title-depth', { y: 0 }, { y: -12, ease: 'power2.out', duration: 0.45, immediateRender: false }, 0.08)
          .fromTo('.hj-collage-col', { opacity: 1 }, { opacity: 0, ease: 'power1.in', duration: 0.3, immediateRender: false }, 0.14)
          .fromTo('.hj-polaroids', { y: 0 }, { y: -36, ease: 'power1.in', duration: 0.3, immediateRender: false }, 0.14)
          .fromTo('.hj-torn-corner', { opacity: 1, y: 0 }, { opacity: 0, y: 18, ease: 'power1.in', duration: 0.22, immediateRender: false }, 0.08)
          .fromTo('.hero-intro-footer', { y: 0, opacity: 1 }, { y: -20, opacity: 0, ease: 'power1.in', duration: 0.2, immediateRender: false }, 0.06)
          .fromTo('.hero-expanded-stage', { autoAlpha: 1, yPercent: 100 }, { autoAlpha: 1, yPercent: 0, ease: 'power2.out', duration: 0.44 }, 0.12)
          .fromTo('.hj-band-col', { opacity: 0, y: 16 }, { opacity: 1, y: 0, stagger: 0.05, ease: 'power2.out', duration: 0.28 }, 0.22)
          .fromTo('.hero-paper-rise', { yPercent: 100, opacity: 0.85 }, { yPercent: 0, opacity: 1, ease: 'power2.in', duration: 0.22 }, 0.78);
      });

      mm.add('(min-width: 960px)', () => {
        ScrollTrigger.create({
          start: 20,
          end: 'max',
          onUpdate: (self) => {
            setScrolledGuarded(self.scroll() > 20);
          },
        });

        const bgParX = gsap.quickTo('.hero-photo-bg', 'x', { duration: 0.9, ease: 'power3.out' });
        const bgParY = gsap.quickTo('.hero-photo-bg', 'y', { duration: 0.9, ease: 'power3.out' });
        const titleParX = gsap.quickTo('.hero-title-par', 'x', { duration: 0.85, ease: 'power3.out' });
        const titleParY = gsap.quickTo('.hero-title-par', 'y', { duration: 0.85, ease: 'power3.out' });

        const onHeroMouseMove = (e) => {
          if (heroProgressRef.current > 0.12) {
            bgParX(0); bgParY(0);
            titleParX(0); titleParY(0);
            return;
          }
          const nx = (e.clientX / window.innerWidth - 0.5) * 2;
          const ny = (e.clientY / window.innerHeight - 0.5) * 2;
          bgParX(nx * -4);
          bgParY(ny * -3);
          titleParX(nx * -10);
          titleParY(ny * -6);
        };

        window.addEventListener('mousemove', onHeroMouseMove, { passive: true });
        cleanupMouseMove = () => window.removeEventListener('mousemove', onHeroMouseMove);

        const heroTl = gsap.timeline({
          scrollTrigger: {
            trigger: '.hero-stage',
            start: 'top top',
            end: '+=90%',
            pin: true,
            scrub: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              heroProgressRef.current = self.progress;
              setBrandVisible(self.progress >= 0.36);
              if (self.progress > 0.12) {
                bgParX(0); bgParY(0);
                titleParX(0); titleParY(0);
              }
            },
            onLeave: () => setBrandVisible(true),
            onLeaveBack: () => setBrandVisible(false),
          },
        });

        heroTl
          .fromTo('.hero-title-depth', { yPercent: 0, opacity: 1 }, { yPercent: -5, opacity: 1, ease: 'power2.out', duration: 0.45, immediateRender: false }, 0.08)
          .fromTo('.hero-photo-bg', { scale: 1.01 }, { scale: 1.05, ease: 'none', duration: 0.9 }, 0)
          .fromTo('.hj-torn-corner', { opacity: 1, y: 0 }, { opacity: 0, y: 18, ease: 'power1.in', duration: 0.22, immediateRender: false }, 0.08)
          .fromTo('.hero-intro-footer', { y: 0, opacity: 1 }, { y: -20, opacity: 0, ease: 'power1.in', duration: 0.2, immediateRender: false }, 0.06)
          .fromTo('.hero-expanded-stage', { autoAlpha: 1, yPercent: 100 }, { autoAlpha: 1, yPercent: 0, ease: 'power2.out', duration: 0.44 }, 0.12)
          .fromTo('.hj-band-col', { opacity: 0, y: 16 }, { opacity: 1, y: 0, stagger: 0.05, ease: 'power2.out', duration: 0.28 }, 0.22)
          .fromTo('.hero-paper-rise', { yPercent: 100, opacity: 0.85 }, { yPercent: 0, opacity: 1, ease: 'power2.in', duration: 0.22 }, 0.78);
      });

      gsap.fromTo(
        '.sunset-frame',
        { clipPath: 'inset(10% 8% 10% 8% round 4px)' },
        {
          clipPath: 'inset(0% 0% 0% 0% round 0px)',
          ease: 'none',
          scrollTrigger: {
            trigger: '.sunset-section',
            start: 'top 82%',
            end: 'top 18%',
            scrub: true,
          },
        }
      );

      gsap.fromTo(
        '.sunset-photo',
        { scale: 1.1 },
        {
          scale: 1.0,
          ease: 'none',
          scrollTrigger: {
            trigger: '.sunset-section',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );

      gsap.fromTo(
        '.sunset-caption-reveal',
        { y: 26, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.sunset-section',
            start: 'top 42%',
            once: true,
          },
        }
      );
    }, rootRef);

    let layoutSyncTimer = 0;
    let lastObservedHeight = rootRef.current?.scrollHeight || 0;
    let layoutObserver = null;

    const updateProgressRing = () => {
      const ringEl = progressRingRef.current;
      if (!ringEl) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const circ = 119.38; // 2 * pi * 19
      ringEl.style.strokeDashoffset = (circ * (1 - ratio)).toFixed(2);
    };
    window.addEventListener('scroll', updateProgressRing, { passive: true });
    updateProgressRing();

    let restoreRaf = 0;
    if (skipIntro) {
      // Đợi 2 frame cho layout mới ổn định (pin hero, ảnh có kích thước) rồi mới đo và cuộn.
      restoreRaf = window.requestAnimationFrame(() => {
        restoreRaf = window.requestAnimationFrame(() => {
          restoreRaf = 0;
          ScrollTrigger.sort();
          ScrollTrigger.refresh();
          restoreReadingPosition(restorePointRef?.current, lenisRef.current);
          updateProgressRing();
          onLangReady?.();
        });
      });
    } else {
      // Màn chờ đã vẽ và che kín trang: gỡ màn giấy chuyển tiếp để lộ vòng la bàn.
      restoreRaf = window.requestAnimationFrame(() => {
        restoreRaf = 0;
        onLangReady?.();
      });
    }

    if (rootRef.current && typeof ResizeObserver !== 'undefined') {
      layoutObserver = new ResizeObserver(() => {
        const nextHeight = rootRef.current?.scrollHeight || 0;
        if (Math.abs(nextHeight - lastObservedHeight) < 2) return;
        lastObservedHeight = nextHeight;
        if (layoutSyncTimer) window.clearTimeout(layoutSyncTimer);
        layoutSyncTimer = window.setTimeout(() => {
          ScrollTrigger.sort();
          ScrollTrigger.refresh();
          updateProgressRing();
        }, 140);
      });
      layoutObserver.observe(rootRef.current);
    }

    return () => {
      heroCancelled = true;
      if (restoreRaf) window.cancelAnimationFrame(restoreRaf);
      window.removeEventListener('scroll', updateProgressRing);
      if (hardSafetyReveal) window.clearTimeout(hardSafetyReveal);
      if (ambientUnlockTimer) window.clearTimeout(ambientUnlockTimer);
      if (layoutSyncTimer) window.clearTimeout(layoutSyncTimer);
      layoutObserver?.disconnect();
      tourStopRef.current?.();
      if (cleanupMouseMove) cleanupMouseMove();
      ctx.revert();
      if (rafCallback) gsap.ticker.remove(rafCallback);
      if (lenis) lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const isDarkAtmosphere = isTwilight || isRitualDark;
  const isNavLight = isDarkAtmosphere;

  return (
    <div
      ref={rootRef}
      className={`island-story ${isTwilight ? 'is-twilight' : ''} ${isRitualDark ? 'is-ritual-dark' : ''}`}
    >
      {isPreloaderMounted && (
        <div
          className={`site-preloader ${isSiteReady ? 'is-done' : ''}`}
          aria-hidden={isSiteReady}
        >
          <div className="site-preloader__frame" aria-hidden="true">
            <span className="preloader-corner preloader-corner--tl" />
            <span className="preloader-corner preloader-corner--tr" />
            <span className="preloader-corner preloader-corner--bl" />
            <span className="preloader-corner preloader-corner--br" />
          </div>
          <div className="site-preloader__inner">
            <EstuaryTidePreloaderRing
              isDone={isAssetsReady}
              onRingComplete={() => finishRevealRef.current?.()}
            >
              <img
                className="site-preloader__emblem"
                src="/images/brand/loading.webp"
                alt={t('app.preloaderAlt')}
                width="320"
                height="320"
                loading="eager"
                decoding="sync"
              />
            </EstuaryTidePreloaderRing>
          </div>
        </div>
      )}

      <Navbar
        navBrandRef={navBrandRef}
        brand={story.brand}
        navChapters={story.navChapters}
        isNavLight={isNavLight}
        isScrolled={isScrolled}
        showNavBrand={showNavBrand}
        activeNavId={activeNavId}
        onNavigate={scrollToSection}
        onOpenMap={handleOpenMap}
      />

      <HeroCinema
        heroStageRef={heroStageRef}
        hero={story.hero}
        onExplore={handleHeroExplore}
        onNavigate={scrollToSection}
      />

      <ChapterGeneral
        generalInfo={story.generalInfo}
        folioPillsRef={folioPillsRef}
        onOpenDossier={handleOpenDossier}
      />

      <ChapterTourism
        tourismSection={story.tourismSection}
        tourismMetrics={story.tourismMetrics}
        tourismTriptych={story.tourismTriptych}
        onScrollTo={scrollToSection}
      />

      <ChapterCulinary
        culinaryShowcase={story.culinaryShowcase}
        onScrollTo={scrollToSection}
      />

      <ChapterCustoms
        customsSection={story.customsSection}
        heritageQuote={story.heritageQuote}
        customsPillars={story.customsPillars}
        customsRitual={story.customsRitual}
        siteFooter={story.siteFooter}
      />

      <ChapterEpilogue
        tourismSection={story.tourismSection}
        dayItinerary={story.dayItinerary}
        onOpenMap={handleOpenMap}
      />

      <footer className="monograph-footer">
        <LongSonNow
          festivals={story.siteFooter?.festivals}
          message={story.siteFooter?.shipMessage}
        />

        <div className="monograph-footer__inner monograph-footer__base">
          <div className="monograph-colophon">
            <span>
              {/* NBSP trước dấu "·" để dấu không rơi xuống đầu dòng khi xuống hàng */}
              {[story.siteFooter?.colophonLeft, story.siteFooter?.colophonRight]
                .filter(Boolean)
                .join('\u00A0· ')}
            </span>
            {story.siteFooter?.copyright && (
              <span className="monograph-colophon__copyright">{story.siteFooter.copyright}</span>
            )}
          </div>
        </div>
      </footer>

      <ChapterDrawer dossier={activeDossier} onClose={() => setActiveDossierId(null)} />

      {isMapOpen && (
        <Suspense
          fallback={
            <div className="ls-map-modal-shell ls-map-modal-shell--booting" aria-hidden="true">
              <span className="ls-map-modal-boot-label">{t('app.mapLoading')}</span>
            </div>
          }
        >
          <LongSonMapModal onClose={handleCloseMap} lang={lang} />
        </Suspense>
      )}

      <div className={`page-top-veil ${isJumpingTop ? 'is-active' : ''}`} aria-hidden="true" />

      <button
        type="button"
        className={`floating-back-to-top ${isScrolled ? 'is-visible' : ''}`}
        onClick={() => scrollToSection('top')}
        aria-label={t('app.backToTop')}
        title={t('app.backToTop')}
      >
        <svg className="back-to-top-ring" viewBox="0 0 44 44" aria-hidden="true">
          <circle className="back-to-top-track" cx="22" cy="22" r="19" fill="none" strokeWidth="1.5" />
          <circle
            ref={progressRingRef}
            className="back-to-top-fill"
            cx="22"
            cy="22"
            r="19"
            fill="none"
            strokeWidth="1.75"
            strokeDasharray="119.38"
            strokeDashoffset="119.38"
          />
        </svg>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 19V5" />
          <path d="M5 12l7-7 7 7" />
        </svg>
      </button>
      {!isMapOpen && <SocialRail links={story.socialLinks} isDark={isDarkAtmosphere} />}
    </div>
  );
}
