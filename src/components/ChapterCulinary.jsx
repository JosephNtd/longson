import { memo, useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import CulinaryInkSketches from './culinary/CulinaryInkSketches.jsx';
import CulinaryLandSpread from './culinary/CulinaryLandSpread.jsx';
import { useI18n } from '../i18n/I18nContext';

const STEP_THRESHOLDS = [0, 0.22, 0.44, 0.66];
const STEP_TARGETS = [0.06, 0.36, 0.58, 0.92];

function stepIndexFromProgress(progress) {
  if (progress >= 0.66) return 3;
  if (progress >= 0.44) return 2;
  if (progress >= 0.22) return 1;
  return 0;
}

// Chỉ thay đổi opacity thuần (GPU compositor) — không dùng clip-path, box-shadow hay setState trong rAF để luôn mượt 60fps.
function applyFramesOpacity(frameEls, progress, tiltEl) {
  if (!frameEls) return;
  for (let i = 1; i <= 3; i += 1) {
    const imgEl = frameEls[i];
    if (!imgEl) continue;
    const localP = Math.max(0, Math.min(1, (progress - STEP_THRESHOLDS[i]) / 0.14));
    imgEl.style.opacity = localP.toFixed(3);
  }
  if (tiltEl) {
    const step = String(stepIndexFromProgress(progress) + 1);
    if (tiltEl.getAttribute('aria-valuenow') !== step) {
      tiltEl.setAttribute('aria-valuenow', step);
    }
  }
}

const RIVER_BOAT_STAGES = [
  { id: 'boat-1', min: 0.14, max: 0.5, mirror: false },
  { id: 'boat-2', min: 0.5, max: 0.8, mirror: true },
  { id: 'boat-3', min: 0.8, max: 1.01, mirror: false },
];

function RiverBoatSketch({ mirror = false }) {
  return (
    <svg
      className={`culinary-river-boat-svg ${mirror ? 'is-mirrored' : ''}`}
      viewBox="0 0 76 34"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M 8 19 Q 36 25.5 67 16.5 L 61.5 23.5 Q 36 27.5 14 23 Z"
        className="culinary-boat-hull"
      />
      <path d="M 11 20.5 Q 36 25.5 63.5 18.2" className="culinary-boat-ink" />
      <path d="M 25 19.8 Q 31 12.5 41 13.5 L 43 19.5" className="culinary-boat-ink" />
      <path d="M 29 19.5 L 30.5 14.5" className="culinary-boat-ink-thin" />
      <path d="M 46 19.5 L 55 9" className="culinary-boat-accent" />
      <path d="M 6 28 Q 22 26 37 28 T 68 27.5" className="culinary-boat-wave" />
      <path d="M 18 31.2 Q 33 29.8 49 31.2" className="culinary-boat-wave-soft" />
    </svg>
  );
}

const ChapterCulinary = memo(function ChapterCulinary({ culinaryShowcase, onScrollTo }) {
  const { t } = useI18n();
  const sectionRef = useRef(null);
  const dishFrameRefs = useRef({});
  const dishTiltRefs = useRef({});
  const dishRotateRefs = useRef({});
  const dishOrbitRefs = useRef({});
  const dishStateRef = useRef({});
  const ensureTickRef = useRef(() => {});

  const dishes = culinaryShowcase?.featuredDishes || [];
  const landSpread = culinaryShowcase?.landSpread || null;

  const handleSelectStep = useCallback((dishId, stepIdx) => {
    const clamped = Math.max(0, Math.min(3, stepIdx));
    const targetP = STEP_TARGETS[clamped];
    const st = dishStateRef.current[dishId];
    const prefersReducedMotion =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !st) {
      applyFramesOpacity(dishFrameRefs.current[dishId], targetP, dishTiltRefs.current[dishId]);
      return;
    }

    st.lockedP = targetP;
    st.targetP = targetP;
    ensureTickRef.current();
  }, []);

  // Preload 4 ảnh bước nấu khi sắp cuộn tới chương Ẩm thực (~800px), tránh tải eager lúc mở Hero.
  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl || !dishes.length) return undefined;

    let loaded = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || loaded) return;
        loaded = true;
        dishes.forEach((d) => {
          (d.frames || []).forEach((f) => {
            if (!f?.image) return;
            const img = new Image();
            img.decoding = 'async';
            img.src = f.image;
          });
        });
        io.disconnect();
      },
      { rootMargin: '800px 0px' }
    );
    io.observe(sectionEl);
    return () => io.disconnect();
  }, [dishes]);

  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl) return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      dishes.forEach((d) => {
        applyFramesOpacity(dishFrameRefs.current[d.id], STEP_TARGETS[3], dishTiltRefs.current[d.id]);
      });
      return undefined;
    }

    let riverMM = null;
    const dishState = {};
    dishes.forEach((d) => {
      dishState[d.id] = {
        scrollP: 0,
        lockedP: null,
        hoverActive: false,
        hoverBlend: 0,
        targetP: 0,
        currentP: 0,
        cx: 0,
        cy: 0,
        tx: 0,
        ty: 0,
      };
    });
    dishStateRef.current = dishState;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.culinary-par-stage',
        { backgroundColor: '#F5F1E8' },
        {
          backgroundColor: '#ECE5D6',
          ease: 'none',
          scrollTrigger: {
            trigger: '.culinary-par-stage',
            start: 'top 60%',
            end: 'bottom 40%',
            scrub: true,
          },
        }
      );

      const bridgePath = sectionEl.querySelector('.culinary-bridge-ink-path');
      const bridgeEcho = sectionEl.querySelector('.culinary-bridge-echo-path');
      const bridgeStop = sectionEl.querySelector('.culinary-bridge-stop');
      if (bridgePath) {
        gsap.to([bridgePath, bridgeEcho].filter(Boolean), {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: '.culinary-river-bridge',
            // Bắt đầu đúng lúc nét sông phía trên (end: 'bottom 42%') vừa chạm đáy, tránh nét đỏ chạy trước thuyền.
            start: 'top 42%',
            end: 'top 18%',
            scrub: true,
          },
        });
      }
      if (bridgeStop) {
        gsap.fromTo(
          bridgeStop,
          { opacity: 0, y: -6 },
          {
            opacity: 1,
            y: 0,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: '.culinary-river-bridge',
              start: 'top 36%',
              end: 'top 22%',
              scrub: true,
            },
          }
        );
      }

      const riverSvg = sectionEl.querySelector('.culinary-river-thread');
      const riverGhostPath = sectionEl.querySelector('.culinary-river-ghost-path');
      const riverInkPath = sectionEl.querySelector('.culinary-river-ink-path');
      const riverEchoPath = sectionEl.querySelector('.culinary-river-echo-path');
      const riverMarker = sectionEl.querySelector('.culinary-river-marker');
      const rowsContainer = sectionEl.querySelector('.culinary-par-rows');
      const riverStops = gsap.utils.toArray('.culinary-river-stop', sectionEl);
      const riverBoats = gsap.utils.toArray('.culinary-river-boat', sectionEl);
      const bridgeInner = sectionEl.querySelector('.culinary-bridge-inner');
      const bridgePaths = gsap.utils.toArray(
        '.culinary-bridge-ghost-path, .culinary-bridge-echo-path, .culinary-bridge-ink-path',
        sectionEl
      );

      // Sợi sông mực: desktop uốn qua lại giữa các món (path viết sẵn trong JSX).
      // Mobile các món xếp một cột nên sông chảy dọc lề trái (dựng path theo vị trí từng món),
      // con thuyền đi theo đầu nét mực, hai trạm dừng nằm ở khe giữa các món.
      const createRiverTweens = (getTotalLen, onTip) => {
        if (riverEchoPath) {
          gsap.fromTo(
            riverEchoPath,
            { strokeDashoffset: 1000 },
            {
              strokeDashoffset: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: rowsContainer,
                start: 'top 76%',
                end: 'bottom 40%',
                scrub: true,
              },
            }
          );
        }

        gsap.fromTo(
          riverInkPath,
          { strokeDashoffset: 1000 },
          {
            strokeDashoffset: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: rowsContainer,
              start: 'top 74%',
              end: 'bottom 42%',
              scrub: true,
              onUpdate: (self) => {
                const p = self.progress;
                const totalLen = getTotalLen();
                if (totalLen > 0) {
                  const pt = riverInkPath.getPointAtLength(p * totalLen);
                  if (riverMarker) {
                    const ptAhead = riverInkPath.getPointAtLength(Math.min(totalLen, p * totalLen + 4));
                    const angle = (Math.atan2(ptAhead.y - pt.y, ptAhead.x - pt.x) * 180) / Math.PI;
                    riverMarker.setAttribute(
                      'transform',
                      `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${angle.toFixed(1)})`
                    );
                    riverMarker.style.opacity = p > 0.015 && p < 0.985 ? '1' : '0';
                  }
                  if (onTip) onTip(pt);
                }

                riverStops.forEach((stopEl) => {
                  const threshold = Number(stopEl.getAttribute('data-at') || 0.5);
                  stopEl.classList.toggle('is-reached', p >= threshold);
                });

                riverBoats.forEach((boatEl) => {
                  const min = Number(boatEl.getAttribute('data-min') || 0);
                  const max = Number(boatEl.getAttribute('data-max') || 1);
                  boatEl.classList.toggle('is-active', p >= min && p < max);
                });
              },
            },
          }
        );
      };

      if (riverInkPath && rowsContainer && riverSvg) {
        riverMM = gsap.matchMedia();

        riverMM.add('(min-width: 960px)', () => {
          const totalLen = riverInkPath.getTotalLength();
          createRiverTweens(() => totalLen);
        });

        riverMM.add('(max-width: 959px)', () => {
          const RAIL_X = 15; // px, tính từ mép trái khung các món (nằm trong lề 40px)
          const riverPaths = [riverGhostPath, riverEchoPath, riverInkPath].filter(Boolean);
          const saved = {
            viewBox: riverSvg.getAttribute('viewBox'),
            paths: riverPaths.map((el) => el.getAttribute('d')),
            bridge: bridgePaths.map((el) => el.getAttribute('d')),
            stops: riverStops.map((el) => {
              const text = el.querySelector('text');
              return {
                transform: el.getAttribute('transform'),
                at: el.getAttribute('data-at'),
                x: text?.getAttribute('x'),
                anchor: text?.getAttribute('text-anchor'),
              };
            }),
          };
          let totalLen = 0;

          // Đường cong mượt (Catmull-Rom → Bézier bậc ba) qua các điểm cho trước.
          const smoothPath = (pts) => {
            let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
            for (let i = 0; i < pts.length - 1; i += 1) {
              const p0 = pts[Math.max(0, i - 1)];
              const p1 = pts[i];
              const p2 = pts[i + 1];
              const p3 = pts[Math.min(pts.length - 1, i + 2)];
              const c1x = p1[0] + (p2[0] - p0[0]) / 6;
              const c1y = p1[1] + (p2[1] - p0[1]) / 6;
              const c2x = p2[0] - (p3[0] - p1[0]) / 6;
              const c2y = p2[1] - (p3[1] - p1[1]) / 6;
              d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
            }
            return d;
          };

          // Độ dài path tại độ cao y (path đi xuống đơn điệu nên tìm nhị phân được).
          const lengthAtY = (y) => {
            let lo = 0;
            let hi = totalLen;
            for (let k = 0; k < 22; k += 1) {
              const mid = (lo + hi) / 2;
              if (riverInkPath.getPointAtLength(mid).y < y) lo = mid;
              else hi = mid;
            }
            return (lo + hi) / 2;
          };

          const build = () => {
            const W = rowsContainer.clientWidth;
            const H = rowsContainer.clientHeight;
            const rows = Array.from(rowsContainer.querySelectorAll('.culinary-par-row'));
            if (W < 40 || H < 40 || rows.length === 0) return;

            riverSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);

            // Lượn nhẹ ±4px quanh trục, mỗi nhịp ~170px, từ trên món đầu tới đáy khung.
            const top = Math.max(0, rows[0].offsetTop - 14);
            const steps = Math.max(2, Math.round((H - top) / 170));
            const pts = [];
            for (let i = 0; i <= steps; i += 1) {
              const y = top + ((H - top) * i) / steps;
              const x = RAIL_X + (i === 0 || i === steps ? 0 : i % 2 === 0 ? -4 : 4);
              pts.push([x, y]);
            }
            const d = smoothPath(pts);
            if (riverGhostPath) riverGhostPath.setAttribute('d', d);
            riverInkPath.setAttribute('d', d);
            if (riverEchoPath) riverEchoPath.setAttribute('d', smoothPath(pts.map(([x, y]) => [x + 3, y])));
            totalLen = riverInkPath.getTotalLength();

            // Trạm dừng: giữa khe hai món liền nhau, chữ nằm bên phải chấm.
            riverStops.forEach((stopEl, k) => {
              const a = rows[k];
              const b = rows[k + 1];
              if (!a || !b) return;
              const gapY = (a.offsetTop + a.offsetHeight + b.offsetTop) / 2;
              const len = lengthAtY(gapY);
              const pt = riverInkPath.getPointAtLength(len);
              stopEl.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${gapY.toFixed(1)})`);
              stopEl.setAttribute('data-at', (len / Math.max(1, totalLen)).toFixed(3));
              const text = stopEl.querySelector('text');
              if (text) {
                text.setAttribute('x', '13');
                text.setAttribute('text-anchor', 'start');
              }
            });

            // Cầu nối xuống mâm xoay: bắt đầu đúng chỗ sông kết thúc, cong về giữa màn.
            if (bridgeInner && bridgePaths.length) {
              const innerRect = bridgeInner.getBoundingClientRect();
              const rowsRect = rowsContainer.getBoundingClientRect();
              if (innerRect.width > 0) {
                const sx = Math.max(0, ((rowsRect.left + RAIL_X - innerRect.left) / innerRect.width) * 1000);
                const bd = `M ${sx.toFixed(1)} 0 C ${sx.toFixed(1)} 88, 500 72, 500 148`;
                bridgePaths.forEach((el) => el.setAttribute('d', bd));
              }
            }
          };

          build();
          createRiverTweens(
            () => totalLen,
            (pt) => {
              riverBoats.forEach((boatEl) => {
                boatEl.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
              });
            }
          );

          let roRaf = 0;
          const ro = new ResizeObserver(() => {
            if (roRaf) return;
            roRaf = window.requestAnimationFrame(() => {
              roRaf = 0;
              build();
            });
          });
          ro.observe(rowsContainer);

          return () => {
            ro.disconnect();
            if (roRaf) window.cancelAnimationFrame(roRaf);
            if (saved.viewBox) riverSvg.setAttribute('viewBox', saved.viewBox);
            riverPaths.forEach((el, i) => el.setAttribute('d', saved.paths[i]));
            bridgePaths.forEach((el, i) => el.setAttribute('d', saved.bridge[i]));
            riverStops.forEach((el, i) => {
              const s = saved.stops[i];
              el.setAttribute('transform', s.transform);
              el.setAttribute('data-at', s.at);
              const text = el.querySelector('text');
              if (text && s.x != null) text.setAttribute('x', s.x);
              if (text) {
                if (s.anchor) text.setAttribute('text-anchor', s.anchor);
                else text.removeAttribute('text-anchor');
              }
            });
            riverBoats.forEach((boatEl) => {
              boatEl.style.transform = '';
            });
          };
        });
      }

      gsap.utils.toArray('.culinary-par-row', sectionEl).forEach((rowEl, rIdx) => {
        const plateScrollEl = rowEl.querySelector('.culinary-par-plate-scroll');
        const orbitEl = rowEl.querySelector('.culinary-plate-orbit-ring');
        const printBackEl = rowEl.querySelector('.culinary-field-print--back');
        const printFrontEl = rowEl.querySelector('.culinary-field-print--front');
        const inkA = rowEl.querySelector('.culinary-ink-item--a');
        const inkB = rowEl.querySelector('.culinary-ink-item--b');
        const inkC = rowEl.querySelector('.culinary-ink-item--c');
        const inkD = rowEl.querySelector('.culinary-ink-item--d');
        const rowBgTypeEl = rowEl.querySelector('.culinary-row-bg-type');
        const copyEl = rowEl.querySelector('.culinary-par-copy');
        const dishId = rowEl.getAttribute('data-dish-id');
        const frameEls = dishFrameRefs.current[dishId] || [];

        const isEven = rIdx % 2 === 0;
        const plateYStart = isEven ? 70 : 90;
        const plateYEnd = isEven ? -70 : -84;
        const drift = () => (window.matchMedia('(max-width: 959px)').matches ? 0.5 : 1);
        const rotStart = isEven ? -18 : 20;
        const rotEnd = isEven ? 22 : -20;

        if (rowBgTypeEl) {
          gsap.fromTo(
            rowBgTypeEl,
            { xPercent: isEven ? 3 : -11 },
            {
              xPercent: isEven ? -11 : 3,
              ease: 'none',
              scrollTrigger: {
                trigger: rowEl,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        }

        if (printBackEl) {
          gsap.fromTo(
            printBackEl,
            { y: 54, rotate: isEven ? -5 : 4.5 },
            {
              y: -56,
              rotate: isEven ? -2 : 2,
              ease: 'none',
              scrollTrigger: {
                trigger: rowEl,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        }
        if (printFrontEl) {
          gsap.fromTo(
            printFrontEl,
            { y: 78, rotate: isEven ? 4 : -4 },
            {
              y: -76,
              rotate: isEven ? 1.5 : -1.5,
              ease: 'none',
              scrollTrigger: {
                trigger: rowEl,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        }

        const inkAnimations = [
          { el: inkA, yStart: 64, yEnd: -68, rStart: isEven ? -10 : 10, rEnd: isEven ? 12 : -12 },
          { el: inkB, yStart: 72, yEnd: -76, rStart: isEven ? 8 : -8, rEnd: isEven ? -12 : 12 },
          { el: inkC, yStart: 56, yEnd: -62, rStart: isEven ? -8 : 8, rEnd: isEven ? 10 : -10 },
          { el: inkD, yStart: 60, yEnd: -66, rStart: isEven ? 9 : -9, rEnd: isEven ? -11 : 11 },
        ];
        inkAnimations.forEach(({ el, yStart, yEnd, rStart, rEnd }) => {
          if (!el) return;
          gsap.fromTo(
            el,
            { y: yStart, rotate: rStart },
            {
              y: yEnd,
              rotate: rEnd,
              ease: 'none',
              scrollTrigger: {
                trigger: rowEl,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        });

        if (plateScrollEl) {
          gsap.fromTo(
            plateScrollEl,
            { y: () => plateYStart * drift(), rotate: rotStart },
            {
              y: () => plateYEnd * drift(),
              rotate: rotEnd,
              ease: 'none',
              scrollTrigger: {
                trigger: rowEl,
                start: 'top 95%',
                end: 'bottom 5%',
                scrub: true,
                invalidateOnRefresh: true,
                onUpdate: (self) => {
                  const st = dishState[dishId];
                  if (!st) return;
                  st.scrollP = self.progress;
                  if (st.lockedP === null && !st.hoverActive && st.hoverBlend < 0.01) {
                    applyFramesOpacity(frameEls, self.progress, dishTiltRefs.current[dishId]);
                  }
                },
              },
            }
          );
        }

        if (orbitEl) {
          gsap.fromTo(
            orbitEl,
            { y: () => plateYStart * 0.65 * drift(), rotate: isEven ? 14 : -14 },
            {
              y: () => plateYEnd * 0.65 * drift(),
              rotate: isEven ? -16 : 16,
              ease: 'none',
              scrollTrigger: {
                trigger: rowEl,
                start: 'top 95%',
                end: 'bottom 5%',
                scrub: true,
                invalidateOnRefresh: true,
              },
            }
          );
        }

        if (copyEl) {
          gsap.fromTo(
            copyEl,
            { y: 26 },
            {
              y: -22,
              ease: 'none',
              scrollTrigger: {
                trigger: rowEl,
                start: 'top 92%',
                end: 'bottom 12%',
                scrub: true,
              },
            }
          );
        }

        const clusterEl = rowEl.querySelector('.culinary-field-cluster');
        const metaEl = rowEl.querySelector('.culinary-par-meta');
        const titleEl = rowEl.querySelector('.culinary-par-title');
        const descEl = rowEl.querySelector('.culinary-par-desc');
        const seasonEl = rowEl.querySelector('.culinary-par-season');

        const revealTl = gsap.timeline({
          scrollTrigger: {
            trigger: rowEl,
            start: 'top 78%',
            once: true,
          },
        });

        if (plateScrollEl) {
          revealTl.fromTo(
            plateScrollEl,
            { scale: 0.84, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.95, ease: 'power3.out' },
            0
          );
        }
        if (orbitEl) {
          revealTl.fromTo(
            orbitEl,
            { scale: 0.78, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.85, ease: 'power2.out' },
            0.12
          );
        }
        if (clusterEl) {
          revealTl.fromTo(
            clusterEl,
            { x: isEven ? 34 : -34, scale: 0.88, opacity: 0 },
            { x: 0, scale: 1, opacity: 1, duration: 0.85, ease: 'power3.out' },
            0.22
          );
        }
        if (metaEl) {
          revealTl.fromTo(
            metaEl,
            { y: 14, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.55, ease: 'power2.out' },
            0.12
          );
        }
        if (titleEl) {
          revealTl.fromTo(
            titleEl,
            { y: 24, opacity: 0, clipPath: 'inset(0 0 100% 0)' },
            { y: 0, opacity: 1, clipPath: 'inset(0 0 0% 0)', duration: 0.78, ease: 'power3.out' },
            0.18
          );
        }
        if (descEl) {
          revealTl.fromTo(
            descEl,
            { y: 18, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.68, ease: 'power2.out' },
            0.32
          );
        }
        if (seasonEl) {
          revealTl.fromTo(
            seasonEl,
            { x: -16, opacity: 0 },
            { x: 0, opacity: 1, duration: 0.65, ease: 'power2.out' },
            0.44
          );
        }
      });
    }, sectionRef);

    const canHover = window.matchMedia('(min-width: 960px) and (hover: hover)').matches;
    // Màn cảm ứng: chạm rồi kéo ngang trên đĩa để tua món chín dần, nghiêng và xoay đĩa
    // (thay cho rê chuột). CSS đặt touch-action: pan-y nên vuốt dọc vẫn cuộn trang;
    // trình duyệt nhận đó là cuộn thì gửi pointercancel và đĩa trở về theo cuộn.
    const canTouch = !canHover && window.matchMedia('(hover: none), (pointer: coarse)').matches;
    const interactive = canHover || canTouch;
    let isVisible = false;
    let rafId = 0;

    const cleanups = [];

    const ensureTick = () => {
      if (isVisible && !rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    ensureTickRef.current = ensureTick;

    if (interactive) {
      dishes.forEach((d) => {
        const tiltEl = dishTiltRefs.current[d.id];
        const plateWrap = tiltEl?.closest('.culinary-par-plate-wrap');
        if (!tiltEl || !plateWrap) return;

        let cachedRect = null;
        let touchId = null;

        const updateFromPointer = (e) => {
          const rect = cachedRect || tiltEl.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
          const st = dishState[d.id];
          if (!st) return;

          st.hoverActive = true;
          st.lockedP = null;
          st.targetP = px;
          st.tx = (px - 0.5) * 2;
          st.ty = (py - 0.5) * 2;
          ensureTick();
        };

        const onEnter = (e) => {
          cachedRect = tiltEl.getBoundingClientRect();
          plateWrap.classList.add('is-inspecting');
          updateFromPointer(e);
        };

        const onMove = (e) => {
          updateFromPointer(e);
        };

        const onLeave = () => {
          cachedRect = null;
          plateWrap.classList.remove('is-inspecting');
          const st = dishState[d.id];
          if (!st) return;
          st.hoverActive = false;
          st.tx = 0;
          st.ty = 0;
          ensureTick();
        };

        if (canHover) {
          tiltEl.addEventListener('pointerenter', onEnter, { passive: true });
          tiltEl.addEventListener('pointermove', onMove, { passive: true });
          tiltEl.addEventListener('pointerleave', onLeave, { passive: true });

          cleanups.push(() => {
            tiltEl.removeEventListener('pointerenter', onEnter);
            tiltEl.removeEventListener('pointermove', onMove);
            tiltEl.removeEventListener('pointerleave', onLeave);
          });
          return;
        }

        const onTouchDown = (e) => {
          if (e.pointerType === 'mouse' || touchId !== null) return;
          touchId = e.pointerId;
          onEnter(e);
        };
        const onTouchMove = (e) => {
          if (e.pointerId === touchId) updateFromPointer(e);
        };
        const onTouchEnd = (e) => {
          if (e.pointerId !== touchId) return;
          touchId = null;
          onLeave();
        };

        tiltEl.addEventListener('pointerdown', onTouchDown, { passive: true });
        tiltEl.addEventListener('pointermove', onTouchMove, { passive: true });
        tiltEl.addEventListener('pointerup', onTouchEnd, { passive: true });
        tiltEl.addEventListener('pointercancel', onTouchEnd, { passive: true });

        cleanups.push(() => {
          tiltEl.removeEventListener('pointerdown', onTouchDown);
          tiltEl.removeEventListener('pointermove', onTouchMove);
          tiltEl.removeEventListener('pointerup', onTouchEnd);
          tiltEl.removeEventListener('pointercancel', onTouchEnd);
        });
      });
    }

    function tick() {
      if (!isVisible) {
        rafId = 0;
        return;
      }

      let needsNextFrame = false;

      dishes.forEach((d) => {
        const st = dishState[d.id];
        const tiltEl = dishTiltRefs.current[d.id];
        const rotEl = dishRotateRefs.current[d.id];
        const orbitDot = dishOrbitRefs.current[d.id];
        const frameEls = dishFrameRefs.current[d.id];
        if (!st || !tiltEl || !rotEl) return;

        const hasManualTarget = st.hoverActive || st.lockedP !== null;
        const targetBlend = st.hoverActive ? 1 : 0;
        st.hoverBlend += (targetBlend - st.hoverBlend) * 0.12;

        const goalP = st.hoverActive ? st.targetP : st.lockedP !== null ? st.lockedP : st.scrollP;
        const diffP = goalP - st.currentP;
        if (Math.abs(diffP) > 0.002) {
          st.currentP += diffP * (st.hoverActive ? 0.16 : 0.14);
          needsNextFrame = true;
        } else {
          st.currentP = goalP;
        }

        st.cx += (st.tx - st.cx) * 0.12;
        st.cy += (st.ty - st.cy) * 0.12;

        const activeTilt =
          st.hoverActive ||
          st.hoverBlend > 0.003 ||
          Math.abs(st.cx) > 0.003 ||
          Math.abs(st.cy) > 0.003;

        if (activeTilt) {
          needsNextFrame = true;
          const rx = (-st.cy * 4.5).toFixed(2);
          const ry = (st.cx * 5.2).toFixed(2);
          tiltEl.style.transform = `perspective(960px) rotateX(${rx}deg) rotateY(${ry}deg)`;
        } else if (tiltEl.style.transform !== '') {
          tiltEl.style.transform = '';
        }

        if (hasManualTarget || st.hoverBlend > 0.003) {
          const effectiveP =
            st.lockedP !== null
              ? st.currentP
              : st.scrollP * (1 - st.hoverBlend) + st.currentP * st.hoverBlend;
          const hoverRotDeg = ((st.currentP - 0.5) * 64 * (st.hoverActive ? st.hoverBlend : 0)).toFixed(2);
          rotEl.style.transform = `rotate(${hoverRotDeg}deg)`;
          if (orbitDot) {
            orbitDot.style.transform = `rotate(${(effectiveP * 360 * st.hoverBlend).toFixed(1)}deg)`;
          }
          applyFramesOpacity(frameEls, effectiveP, tiltEl);
        } else {
          if (rotEl.style.transform !== '') rotEl.style.transform = '';
          if (orbitDot && orbitDot.style.transform !== '') orbitDot.style.transform = '';
        }
      });

      if (needsNextFrame) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        sectionEl.classList.toggle('is-offscreen', !isVisible); // cuộn qua rồi thì con thuyền thôi bập bềnh
        if (isVisible) ensureTick();
      },
      { rootMargin: '80px 0px' }
    );
    io.observe(sectionEl);

    return () => {
      isVisible = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      io.disconnect();
      cleanups.forEach((fn) => fn());
      riverMM?.revert();
      ctx.revert();
    };
  }, [dishes]);

  return (
    <section
      ref={sectionRef}
      id="chapter-04"
      className="culinary-section"
      aria-label={t('culinary.label')}
    >
      <div className="culinary-par-stage">
        <div className="culinary-par-inner">
          <header className="culinary-par-header">
            <div>
              <span className="chapter-time">{culinaryShowcase.sectionKicker}</span>
              <h2 className="culinary-heading">{culinaryShowcase.sectionTitle}</h2>
            </div>
          </header>

          <div className="culinary-par-rows">
            <svg
              className="culinary-river-thread"
              viewBox="0 0 1000 1200"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                className="culinary-river-ghost-path"
                d="M 240 165 C 240 375, 760 390, 760 600 C 760 810, 240 825, 240 1035"
                fill="none"
              />
              <path
                className="culinary-river-echo-path"
                d="M 254 165 C 266 370, 774 396, 746 600 C 734 804, 254 830, 246 1035"
                fill="none"
                pathLength="1000"
                strokeDasharray="1000"
                strokeDashoffset="1000"
              />
              <path
                className="culinary-river-ink-path"
                d="M 240 165 C 240 375, 760 390, 760 600 C 760 810, 240 825, 240 1035"
                fill="none"
                pathLength="1000"
                strokeDasharray="1000"
                strokeDashoffset="1000"
              />

              <path
                className="culinary-tide-wave"
                d="M 380 412 Q 440 400 500 412 T 620 412"
                fill="none"
              />
              <path
                className="culinary-tide-wave"
                d="M 396 426 Q 448 416 500 426 T 604 426"
                fill="none"
              />

              <g className="culinary-river-stop" data-at="0.33" transform="translate(500, 382)">
                <circle r="4.5" className="culinary-river-stop-dot" />
                <text x="14" y="4" className="culinary-river-stop-text">
                  {culinaryShowcase.riverStops?.[0]}
                </text>
              </g>
              <g className="culinary-river-stop" data-at="0.72" transform="translate(500, 818)">
                <circle r="4.5" className="culinary-river-stop-dot" />
                <text x="-14" y="4" textAnchor="end" className="culinary-river-stop-text">
                  {culinaryShowcase.riverStops?.[1]}
                </text>
              </g>

              <g className="culinary-river-marker" style={{ opacity: 0 }}>
                <path d="M -8 -4.5 L 9 0 L -8 4.5 L -4.5 0 Z" className="culinary-river-marker-shape" />
              </g>
            </svg>

            {RIVER_BOAT_STAGES.map((stage) => (
              <div
                key={stage.id}
                className={`culinary-river-boat culinary-river-boat--${stage.id}`}
                data-min={stage.min}
                data-max={stage.max}
                aria-hidden="true"
              >
                <RiverBoatSketch mirror={stage.mirror} />
              </div>
            ))}

            {dishes.map((dish, dIdx) => {
              const isReversed = dIdx % 2 === 1;
              const frames = dish.frames || [];
              const watermark = dish.watermark;
              const prints = dish.fieldPrints || [];
              return (
                <article
                  key={dish.id}
                  data-dish-id={dish.id}
                  className={`culinary-par-row ${isReversed ? 'is-reversed' : ''}`}
                >
                  <div className="culinary-row-bg-wrap" aria-hidden="true">
                    <div className="culinary-row-bg-type">
                      <span>{watermark}</span>
                      <span>{watermark}</span>
                    </div>
                  </div>

                  <CulinaryInkSketches dishId={dish.id} />

                  <div className="culinary-par-plate-wrap">
                    {prints.length >= 2 && (
                      <div className="culinary-field-cluster" aria-hidden="true">
                        <figure className="culinary-field-print culinary-field-print--back">
                          <img
                            src={prints[0].src}
                            alt={prints[0].alt}
                            loading="lazy"
                            decoding="async"
                          />
                          <figcaption>{prints[0].caption}</figcaption>
                        </figure>
                        <figure className="culinary-field-print culinary-field-print--front">
                          <img
                            src={prints[1].src}
                            alt={prints[1].alt}
                            loading="lazy"
                            decoding="async"
                          />
                          <figcaption>{prints[1].caption}</figcaption>
                        </figure>
                      </div>
                    )}

                    <div className="culinary-plate-orbit-ring" aria-hidden="true">
                      <span
                        ref={(el) => {
                          dishOrbitRefs.current[dish.id] = el;
                        }}
                        className="culinary-plate-orbit-arm"
                      />
                    </div>

                    <div className="culinary-par-plate-scroll">
                      <div
                        ref={(el) => {
                          dishTiltRefs.current[dish.id] = el;
                        }}
                        className="culinary-par-plate-tilt"
                        tabIndex={0}
                        role="slider"
                        aria-label={t('culinary.stepsLabel', { title: dish.title })}
                        aria-valuemin={1}
                        aria-valuemax={4}
                        aria-valuenow={1}
                        onKeyDown={(e) => {
                          const cur = Number(e.currentTarget.getAttribute('aria-valuenow') || 1) - 1;
                          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                            e.preventDefault();
                            handleSelectStep(dish.id, Math.min(3, cur + 1));
                          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                            e.preventDefault();
                            handleSelectStep(dish.id, Math.max(0, cur - 1));
                          }
                        }}
                      >
                        <div
                          ref={(el) => {
                            dishRotateRefs.current[dish.id] = el;
                          }}
                          className="culinary-par-plate"
                        >
                          {frames.map((frame, fIdx) => (
                            <img
                              key={fIdx}
                              ref={(el) => {
                                if (!dishFrameRefs.current[dish.id]) {
                                  dishFrameRefs.current[dish.id] = [];
                                }
                                dishFrameRefs.current[dish.id][fIdx] = el;
                              }}
                              src={frame.image}
                              alt={fIdx === 3 ? frame.alt : ''}
                              aria-hidden={fIdx === 3 ? undefined : 'true'}
                              className={`culinary-platter-img ${fIdx === 0 ? 'is-base' : ''}`}
                              style={{ zIndex: fIdx + 1 }}
                              loading="lazy"
                              decoding="async"
                            />
                          ))}
                          <div className="culinary-platter-rim" aria-hidden="true" />
                        </div>
                      </div>
                    </div>

                    <span className="culinary-plate-hover-hint" aria-hidden="true">
                      {culinaryShowcase.hoverHint}
                    </span>
                    <span className="culinary-plate-touch-hint" aria-hidden="true">
                      {t('culinary.touchHint')}
                    </span>
                  </div>

                  <div className="culinary-par-copy">
                    <div className="culinary-par-meta">
                      <span className="culinary-par-num">{dish.num}</span>
                      <span aria-hidden="true">·</span>
                      <span>{dish.origin}</span>
                    </div>

                    <h3 className="culinary-par-title">{dish.title}</h3>
                    <p className="culinary-par-desc">{dish.poeticLine}</p>

                    <div className="culinary-par-season">
                      <span className="culinary-par-season-label">
                        {culinaryShowcase.seasonLabel}
                      </span>
                      <p className="culinary-par-note">{dish.marginalNote}</p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div
          className="culinary-river-bridge"
          aria-hidden="true"
          data-label={culinaryShowcase.bridgeStopLabel}
        >
          <div className="culinary-bridge-inner">
            <svg
              className="culinary-bridge-svg"
              viewBox="0 0 1000 150"
              preserveAspectRatio="none"
            >
              <path
                className="culinary-bridge-ghost-path"
                d="M 240 0 C 240 88, 500 72, 500 148"
                fill="none"
              />
              <path
                className="culinary-bridge-echo-path"
                d="M 248 0 C 254 84, 508 72, 500 148"
                fill="none"
                pathLength="1000"
                strokeDasharray="1000"
                strokeDashoffset="1000"
              />
              <path
                className="culinary-bridge-ink-path"
                d="M 240 0 C 240 88, 500 72, 500 148"
                fill="none"
                pathLength="1000"
                strokeDasharray="1000"
                strokeDashoffset="1000"
              />
            </svg>

            <div className="culinary-bridge-stop">
              <span className="culinary-bridge-stop-dot" />
              <span className="culinary-bridge-stop-text">
                {culinaryShowcase.bridgeStopLabel}
              </span>
            </div>

            <svg className="culinary-bridge-arrow-svg" viewBox="0 0 14 10" fill="none">
              <path d="M 1 1 L 7 8.5 L 13 1" className="culinary-bridge-arrow" />
            </svg>
          </div>
        </div>
      </div>

      <CulinaryLandSpread
        landSpread={landSpread}
        onScrollTo={onScrollTo}
      />
    </section>
  );
});

export default ChapterCulinary;
