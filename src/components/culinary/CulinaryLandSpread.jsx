import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import DishOrbitDecor from './DishOrbitDecor.jsx';
import LandInkMarginSketches, { getLandSketchMotion } from './LandInkMarginSketches.jsx';
import TideCompassCanvas from './TideCompassCanvas.jsx';

function shortestAngle(deg) {
  return ((((deg % 360) + 540) % 360) - 180);
}

// Từ 7 món trở lên, chia đều vòng thì hai đĩa bên cạnh lấn vào chú thích của món đang xem. Giãn hai
// đĩa đó ra 60° (bằng lúc có 6 món), các đĩa còn lại dồn vào phần vòng phía dưới.
const MIN_GAP_DEG = 60;
function spreadAngle(deg, stepDeg) {
  if (stepDeg >= MIN_GAP_DEG) return deg;
  const abs = Math.abs(deg);
  const shown = abs <= stepDeg
    ? (abs / stepDeg) * MIN_GAP_DEG
    : MIN_GAP_DEG + ((abs - stepDeg) / (180 - stepDeg)) * (180 - MIN_GAP_DEG);
  return Math.sign(deg) * shown;
}

// Trên điện thoại, chú thích xếp thành cột ngay trên đĩa. Chỗ chừa sẵn (--wheel-top) vừa cho 4 dòng
// chính; món nào có chú thích dài hơn thì hạ mâm xuống thêm từng ấy dòng.
const CALLOUT_LINE_CHARS = 40;
const CALLOUT_ROWS = 4;
const calloutRows = (dish) =>
  (dish?.callouts || []).reduce((rows, { label }) => rows + Math.ceil((label?.length || 0) / CALLOUT_LINE_CHARS), 0);

const CulinaryLandSpread = memo(function CulinaryLandSpread({
  landSpread,
  onScrollTo,
}) {
  const bandRef = useRef(null);
  const wheelSceneRef = useRef(null);
  const wheelTrackRef = useRef(null);
  const bgTypeRef = useRef(null);
  const platterRefs = useRef([]);
  const platterCacheRef = useRef([]);
  const marginLeftRefs = useRef([]);
  const marginRightRefs = useRef([]);

  const activeIdxRef = useRef(0);
  const scrollTriggerRef = useRef(null);
  const targetAngleRef = useRef(0);
  const currentAngleRef = useRef(0);
  const progressRef = useRef(0);
  const calloutTlRef = useRef(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false
  );

  const dishes = useMemo(
    () => (landSpread?.dishes || []).map((dish, idx) => ({ ...dish, num: String(idx + 1).padStart(2, '0') })),
    [landSpread]
  );

  const count = dishes.length;
  const stepDeg = count > 0 ? 360 / count : 72;
  const extraRows = Math.max(CALLOUT_ROWS, ...dishes.map(calloutRows)) - CALLOUT_ROWS;

  platterRefs.current.length = count;
  platterCacheRef.current.length = count;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Chỉ preload ảnh mâm xoay khi người dùng sắp cuộn tới (~800px phía trên) để không tranh băng thông với Hero.
  useEffect(() => {
    const bandEl = bandRef.current;
    if (!bandEl || !dishes.length) return undefined;

    let loaded = false;
    const preload = () => {
      if (loaded) return;
      loaded = true;
      dishes.forEach((item) => {
        if (!item.image) return;
        const img = new Image();
        img.decoding = 'async';
        img.src = item.image;
      });
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          preload();
          io.disconnect();
        }
      },
      { rootMargin: '800px 0px' }
    );
    io.observe(bandEl);
    return () => io.disconnect();
  }, [dishes]);

  const renderWheelAtAngle = useCallback(
    (wheelAngleDeg) => {
      const totalSweep = Math.max(1, (count - 1) * stepDeg);
      const normP = Math.max(0, Math.min(1, -wheelAngleDeg / totalSweep));
      progressRef.current = normP;

      if (wheelTrackRef.current) {
        wheelTrackRef.current.style.transform = `rotate(${wheelAngleDeg.toFixed(2)}deg)`;
      }

      if (bgTypeRef.current) {
        bgTypeRef.current.style.transform = `translate3d(${(wheelAngleDeg * 1.4).toFixed(1)}px, 0, 0)`;
      }

      let bestIdx = 0;
      let bestAbs = 999;

      platterRefs.current.forEach((el, idx) => {
        if (!el) return;
        const baseDeg = idx * stepDeg;
        const relDeg = shortestAngle(baseDeg + wheelAngleDeg);
        const shownDeg = spreadAngle(relDeg, stepDeg);
        const ownDeg = baseDeg + shownDeg - relDeg;
        const absDeg = Math.abs(shownDeg);

        if (absDeg < bestAbs) {
          bestAbs = absDeg;
          bestIdx = idx;
        }

        let cached = platterCacheRef.current[idx];
        if (!cached || cached.root !== el) {
          cached = {
            root: el,
            upright: el.querySelector('.wheel-platter-upright'),
            blob: el.querySelector('.platter-blob'),
            leftLeaves: el.querySelector('.platter-leaves--left'),
            rightLeaves: el.querySelector('.platter-leaves--right'),
          };
          platterCacheRef.current[idx] = cached;
        }

        if (cached.upright) {
          cached.upright.style.transform = `rotate(${(-ownDeg - wheelAngleDeg).toFixed(2)}deg)`;
        }

        const norm = Math.min(1, absDeg / 144);
        const scale = 1.1 - Math.pow(norm, 0.9) * 0.4;
        const opacity = Math.max(0.18, 1 - Math.pow(norm, 1.15) * 0.8);
        const focus = Math.max(0, Math.min(1, 1 - absDeg / 34));

        el.style.transform = `rotate(${ownDeg.toFixed(2)}deg) translateY(calc(var(--wheel-r) * -1)) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(Math.round((1 - norm) * 20) + 1);

        if (cached.blob) {
          cached.blob.style.opacity = (0.15 + focus * 0.85).toFixed(3);
          cached.blob.style.transform = `translate(-50%, -50%) scale(${(0.84 + focus * 0.16).toFixed(3)})`;
        }
        const leafOpacity = (0.08 + focus * 0.92).toFixed(3);
        const leafScale = (0.82 + focus * 0.18).toFixed(3);
        if (cached.leftLeaves) {
          cached.leftLeaves.style.opacity = leafOpacity;
          cached.leftLeaves.style.transform = `translateY(-52%) scale(${leafScale})`;
        }
        if (cached.rightLeaves) {
          cached.rightLeaves.style.opacity = leafOpacity;
          cached.rightLeaves.style.transform = `translateY(-52%) scale(${leafScale})`;
        }

        const motion = getLandSketchMotion(dishes[idx]?.id, idx);
        if (motion) {
          const signedNorm = relDeg / stepDeg;
          const absNorm = Math.abs(signedNorm);
          const sketchOpacity = Math.max(0, 1 - Math.pow(absNorm / 0.82, 1.55)) * 0.78;
          const focusBoost = 0.82 + (1 - Math.min(1, absNorm)) * 0.22;
          const waveSway = Math.sin(signedNorm * Math.PI * 0.85) * 16;

          const lm = motion.leftMotion;
          const leftEl = marginLeftRefs.current[idx];
          if (leftEl) {
            const xL = signedNorm * lm.vx + waveSway;
            const yL = signedNorm * lm.vy;
            const rotL = lm.rot + signedNorm * lm.spin;
            leftEl.style.opacity = sketchOpacity.toFixed(3);
            leftEl.style.transform = `translate3d(${xL.toFixed(1)}px, ${yL.toFixed(1)}px, 0) rotate(${rotL.toFixed(1)}deg) scale(${(focusBoost * lm.scale).toFixed(3)})`;
          }

          const rm = motion.rightMotion;
          const rightEl = marginRightRefs.current[idx];
          if (rightEl) {
            const xR = signedNorm * rm.vx - waveSway * 0.85;
            const yR = signedNorm * rm.vy;
            const rotR = rm.rot + signedNorm * rm.spin;
            rightEl.style.opacity = sketchOpacity.toFixed(3);
            rightEl.style.transform = `translate3d(${xR.toFixed(1)}px, ${yR.toFixed(1)}px, 0) rotate(${rotR.toFixed(1)}deg) scale(${(focusBoost * rm.scale).toFixed(3)})`;
          }
        }
      });

      if (bestIdx !== activeIdxRef.current) {
        activeIdxRef.current = bestIdx;
        setActiveIdx(bestIdx);
      }
    },
    [count, dishes, stepDeg]
  );

  useEffect(() => {
    const bandEl = bandRef.current;
    const sceneEl = wheelSceneRef.current;
    if (!bandEl || !sceneEl) return undefined;

    let rafId = 0;
    let isVisible = false;

    const tick = () => {
      if (!isVisible) {
        rafId = 0;
        return;
      }

      const diff = targetAngleRef.current - currentAngleRef.current;
      if (Math.abs(diff) > 0.02) {
        currentAngleRef.current += diff * 0.12;
        renderWheelAtAngle(currentAngleRef.current);
        rafId = window.requestAnimationFrame(tick);
      } else {
        if (Math.abs(diff) > 0.001) {
          currentAngleRef.current = targetAngleRef.current;
          renderWheelAtAngle(currentAngleRef.current);
        }
        rafId = 0;
      }
    };

    const ensureTick = () => {
      if (isVisible && !rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible) ensureTick();
      },
      { rootMargin: '120px 0px' }
    );
    io.observe(sceneEl);

    // Mobile cũng có mâm xoay theo cuộn như desktop (bố cục mâm tròn trọn vòng trong CSS).
    // Giảm chuyển động: CSS hiện danh sách .wheel-mobile thay cho mâm.
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      targetAngleRef.current = 0;
      currentAngleRef.current = 0;
      renderWheelAtAngle(0);

      const st = ScrollTrigger.create({
        trigger: sceneEl,
        start: 'top top',
        end: 'bottom bottom',
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const totalSweep = (count - 1) * stepDeg;
          targetAngleRef.current = -self.progress * totalSweep;
          ensureTick();
        },
      });
      scrollTriggerRef.current = st;

      return () => {
        scrollTriggerRef.current = null;
      };
    });

    return () => {
      isVisible = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      io.disconnect();
      scrollTriggerRef.current = null;
      calloutTlRef.current?.kill();
      mm.revert();
    };
  }, [count, stepDeg, renderWheelAtAngle]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    calloutTlRef.current?.kill();

    platterRefs.current.forEach((el, idx) => {
      if (!el || idx === activeIdx) return;
      const box = el.querySelector('.platter-callouts');
      if (box) {
        gsap.killTweensOf(box);
        gsap.to(box, { opacity: 0, duration: 0.2, ease: 'power1.out' });
      }
    });

    const activeEl = platterRefs.current[activeIdx];
    if (!activeEl) return undefined;

    const calloutsWrap = activeEl.querySelector('.platter-callouts');
    const branches = activeEl.querySelectorAll('.platter-callout');
    if (!calloutsWrap || !branches.length) return undefined;

    const tl = gsap.timeline({ delay: 0.14 });
    calloutTlRef.current = tl;

    gsap.set(calloutsWrap, { opacity: 1 });

    branches.forEach((branch, bIdx) => {
      const dots = branch.querySelectorAll('.callout-trail-dot');
      const endRing = branch.querySelector('.callout-end-ring');
      const endCore = branch.querySelector('.callout-end-core');
      const titleChars = branch.querySelectorAll('.hw-char');
      const underline = branch.querySelector('.hw-underline-path');
      const subChars = branch.querySelectorAll('.hw-sub-char');

      gsap.set(dots, { scale: 0, opacity: 0, transformOrigin: 'center center' });
      gsap.set([endRing, endCore], { scale: 0, opacity: 0, transformOrigin: 'center center' });
      gsap.set(titleChars, { opacity: 0, y: 6, rotate: -5, scale: 0.9 });
      gsap.set(underline, { strokeDashoffset: 100 });
      gsap.set(subChars, { opacity: 0, y: 4 });

      const t0 = bIdx * 0.14;

      tl.to(
        dots,
        {
          scale: 1,
          opacity: 1,
          duration: 0.22,
          stagger: 0.04,
          ease: 'back.out(2.2)',
        },
        t0
      );

      tl.to(
        [endRing, endCore],
        {
          scale: 1,
          opacity: 1,
          duration: 0.28,
          stagger: 0.04,
          ease: 'back.out(2.6)',
        },
        t0 + 0.28
      );

      tl.to(
        titleChars,
        {
          opacity: 1,
          y: 0,
          rotate: 0,
          scale: 1,
          duration: 0.26,
          stagger: 0.022,
          ease: 'power2.out',
        },
        t0 + 0.36
      );

      tl.to(
        underline,
        {
          strokeDashoffset: 0,
          duration: 0.42,
          ease: 'power2.out',
        },
        t0 + 0.48
      );

      tl.to(
        subChars,
        {
          opacity: 1,
          y: 0,
          duration: 0.2,
          stagger: 0.013,
          ease: 'power2.out',
        },
        t0 + 0.52
      );
    });

    return () => {
      tl.kill();
    };
  }, [activeIdx]);

  const handlePlatterClick = useCallback(
    (idx) => {
      if (count < 2) return;
      const clamped = Math.max(0, Math.min(count - 1, idx));
      const st = scrollTriggerRef.current;
      if (st && typeof st.start === 'number' && typeof st.end === 'number' && st.end > st.start) {
        const targetP = clamped / (count - 1);
        const y = st.start + (st.end - st.start) * targetP;
        if (typeof onScrollTo === 'function') {
          onScrollTo(y, { duration: 0.85 });
        } else {
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
      }
    },
    [count, onScrollTo]
  );

  const handlePlatterKeyDown = useCallback(
    (e, idx) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        handlePlatterClick(Math.min(count - 1, idx + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        handlePlatterClick(Math.max(0, idx - 1));
      }
    },
    [count, handlePlatterClick]
  );

  if (!count) return null;

  const currentDish = dishes[activeIdx] || dishes[0];

  return (
    <div ref={bandRef} className="land-band">
      <section
        ref={wheelSceneRef}
        className="wheel-scene"
        style={{ '--wheel-count': count, '--wheel-extra': extraRows }}
        aria-label={landSpread.riverTitle}
      >
        <div className="wheel-stage">
          <header className="wheel-head">
            <h3 className="wheel-kicker">{landSpread.riverTitle}</h3>
            {currentDish && (
              <div className="wheel-readout" key={currentDish.id} aria-live="polite">
                <h4 className="wheel-readout-title">{currentDish.name}</h4>
                <p className="wheel-readout-desc">{currentDish.detail}</p>
              </div>
            )}
          </header>

          <div className="wheel-viewport">
            <div className="wheel-bg-type-wrap" aria-hidden="true">
              <div ref={bgTypeRef} className="wheel-bg-type">
                <span>{landSpread.wheelWatermark}</span>
                <span>{landSpread.wheelWatermark}</span>
              </div>
            </div>

            <LandInkMarginSketches
              dishes={dishes}
              leftRefs={marginLeftRefs}
              rightRefs={marginRightRefs}
            />

            <div className="wheel-hub" aria-hidden="true">
              <TideCompassCanvas angleRef={currentAngleRef} progressRef={progressRef} />
            </div>

            <div ref={wheelTrackRef} className="wheel-track">
              <div className="wheel-ring-line" aria-hidden="true" />
              <div className="wheel-ring-line wheel-ring-line--inner" aria-hidden="true" />

              {dishes.map((item, idx) => (
                <button
                  key={item.id}
                  data-dish-id={item.id}
                  ref={(el) => {
                    platterRefs.current[idx] = el;
                  }}
                  type="button"
                  className={`wheel-platter ${idx === activeIdx ? 'is-active' : ''}`}
                  tabIndex={idx === activeIdx ? 0 : -1}
                  aria-current={idx === activeIdx ? 'true' : undefined}
                  aria-label={`${item.num} · ${item.name}`}
                  onClick={() => handlePlatterClick(idx)}
                  onKeyDown={(e) => handlePlatterKeyDown(e, idx)}
                >
                  <span className="wheel-platter-upright">
                    <DishOrbitDecor
                      dishId={item.id}
                      dishIndex={idx}
                      isActive={idx === activeIdx}
                      callouts={item.callouts}
                    />
                    <span className="wheel-platter-photo">
                      <img
                        src={item.image}
                        alt={item.imageAlt}
                        loading="lazy"
                        decoding="async"
                      />
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {reducedMotion && (
          <div className="wheel-mobile">
            <header className="wheel-head wheel-head--static">
              <h3>{landSpread.riverTitle}</h3>
              <p>{landSpread.riverLead}</p>
            </header>
            {dishes.map((item) => (
              <article key={item.id} className="wheel-mobile-item">
                <img src={item.image} alt={item.imageAlt} loading="lazy" decoding="async" />
                <div>
                  <span className="wheel-readout-meta">
                    <span className="wheel-readout-num">{item.num}</span>
                    <span>·</span>
                    <span>{item.tag}</span>
                  </span>
                  <h4>{item.name}</h4>
                  <p>{item.detail}</p>
                  {item.callouts?.length > 0 && (
                    <ul className="wheel-mobile-callouts">
                      {item.callouts.map((c, cIdx) => (
                        <li key={cIdx}>
                          <strong>{c.label}</strong>
                          {c.sub ? ` — ${c.sub}` : ''}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
});

export default CulinaryLandSpread;
