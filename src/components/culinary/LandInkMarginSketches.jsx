import { memo, useEffect, useState } from 'react';

export const LAND_SKETCH_MOTIONS = {
  'ga-nuong': {
    leftMotion: { top: 24, edge: 20, vx: 38, vy: 360, rot: -10, spin: -16, scale: 1.08 },
    rightMotion: { top: 29, edge: 34, vx: -48, vy: 340, rot: 9, spin: 14, scale: 0.94 },
  },
  'goi-ca-doi': {
    leftMotion: { top: 28, edge: 40, vx: -34, vy: 350, rot: 7, spin: 15, scale: 0.98 },
    rightMotion: { top: 22, edge: 18, vx: 44, vy: 370, rot: -8, spin: -12, scale: 1.04 },
  },
  'lau-ca-bop': {
    leftMotion: { top: 23, edge: 16, vx: 52, vy: 365, rot: -6, spin: 14, scale: 1.1 },
    rightMotion: { top: 28, edge: 42, vx: -38, vy: 345, rot: 11, spin: -17, scale: 0.95 },
  },
  'chao-hau': {
    leftMotion: { top: 27, edge: 32, vx: 26, vy: 340, rot: 5, spin: -13, scale: 1.06 },
    rightMotion: { top: 23, edge: 22, vx: -52, vy: 360, rot: -9, spin: 16, scale: 0.98 },
  },
  'ca-dua': {
    leftMotion: { top: 25, edge: 18, vx: 46, vy: 355, rot: -11, spin: 13, scale: 1.12 },
    rightMotion: { top: 30, edge: 36, vx: -32, vy: 335, rot: 8, spin: -14, scale: 0.92 },
  },
};

const MOTION_PRESETS = Object.values(LAND_SKETCH_MOTIONS);

export function getLandSketchMotion(dishId, idx = 0) {
  return LAND_SKETCH_MOTIONS[dishId] || MOTION_PRESETS[idx % MOTION_PRESETS.length];
}

const LandInkMarginSketches = memo(function LandInkMarginSketches({
  dishes,
  leftRefs,
  rightRefs,
}) {
  const [isWide, setIsWide] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1181px)').matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1181px)');
    const onChange = (e) => setIsWide(e.matches);
    setIsWide(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (!isWide || !dishes?.length) return null;

  return (
    <div className="land-ink-margins" aria-hidden="true">
      {dishes.map((dish, idx) => {
        const motion = getLandSketchMotion(dish.id, idx);
        const sketches = dish.sketches;
        if (!motion || !sketches) return null;
        return (
          <div key={dish.id} className="land-ink-pair">
            <div
              ref={(el) => {
                if (leftRefs?.current) leftRefs.current[idx] = el;
              }}
              className="land-ink-sketch land-ink-sketch--left"
              style={{
                top: `${motion.leftMotion.top}%`,
                left: `${motion.leftMotion.edge}px`,
              }}
            >
              <img src={sketches.left} alt="" loading="lazy" decoding="async" />
            </div>
            <div
              ref={(el) => {
                if (rightRefs?.current) rightRefs.current[idx] = el;
              }}
              className="land-ink-sketch land-ink-sketch--right"
              style={{
                top: `${motion.rightMotion.top}%`,
                right: `${motion.rightMotion.edge}px`,
              }}
            >
              <img src={sketches.right} alt="" loading="lazy" decoding="async" />
            </div>
          </div>
        );
      })}
    </div>
  );
});

export default LandInkMarginSketches;
