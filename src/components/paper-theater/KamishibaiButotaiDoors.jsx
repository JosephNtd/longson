import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ASSET_BASE } from './constants';

/**
 * Half of the centered circular handcrafted paper-cut medallion (bt-longson-emblem.jpg).
 * Clipped at exact 50% per door leaf so Left + Right align to 0.5px precision
 * across the 2px center seam, with feathered outer margin blending invisibly into dó paper.
 */
const ApertureMedallionHalf = memo(function ApertureMedallionHalf({ side }) {
  return (
    <div className={`pt-bt-aperture pt-bt-aperture--${side}`} aria-hidden="true">
      <div className="pt-bt-aperture__disc">
        <img
          className="pt-bt-aperture__img"
          src={`${ASSET_BASE}/bt-longson-emblem.webp`}
          alt=""
          decoding="async"
        />
      </div>
    </div>
  );
});

/**
 * Kamishibai Editorial Paper-Theater Opening Doors
 * Built entirely from real project textures (handmade paper-grain.webp, vintage-map.webp,
 * and hand-painted watercolor cutouts) — zero synthetic CSS wood stripes or vector clipart.
 */
const KamishibaiButotaiDoors = memo(function KamishibaiButotaiDoors({
  isStageReady,
  isEn,
  calmMode,
  onPlayOpenSound,
  onDoorsOpened,
}) {
  const [phase, setPhase] = useState('closed');
  const [unmounted, setUnmounted] = useState(false);
  const soundPlayedRef = useRef(false);
  const timersRef = useRef([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const beginOpeningSequence = useCallback(() => {
    if (phase !== 'closed') return;
    clearTimers();

    const prefersReduced =
      calmMode ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    if (prefersReduced) {
      setPhase('opening');
      const tDone = window.setTimeout(() => {
        setPhase('done');
        setUnmounted(true);
        onDoorsOpened?.();
      }, 300);
      timersRef.current.push(tDone);
      return;
    }

    // Beat 1: Ribbon seal parts & warm lightbox glow spills through the 2px seam (300ms)
    setPhase('unlatch');
    if (!soundPlayedRef.current) {
      soundPlayedRef.current = true;
      onPlayOpenSound?.();
    }

    // Beat 2: Refined 3D outward swing of both archival doors (1100ms)
    const tSwing = window.setTimeout(() => {
      setPhase('opening');
    }, 300);

    // Beat 3: Clean unmount once doors clear viewport
    const tDone = window.setTimeout(() => {
      setPhase('done');
      setUnmounted(true);
      onDoorsOpened?.();
    }, 1450);

    timersRef.current.push(tSwing, tDone);
  }, [phase, calmMode, clearTimers, onPlayOpenSound, onDoorsOpened]);

  useEffect(() => {
    if (!isStageReady || phase !== 'closed') return undefined;
    const holdMs = calmMode ? 50 : 380;
    const t = window.setTimeout(() => {
      beginOpeningSequence();
    }, holdMs);
    timersRef.current.push(t);
    return () => window.clearTimeout(t);
  }, [isStageReady, phase, calmMode, beginOpeningSequence]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  if (unmounted) return null;

  return (
    <div
      className={`pt-butotai-stage pt-butotai-stage--${phase}`}
      data-calm={calmMode ? 'true' : 'false'}
      aria-hidden={phase === 'opening' || phase === 'done'}
      onClick={() => {
        if (isStageReady && phase === 'closed') beginOpeningSequence();
      }}
    >
      {/* Warm golden lightbox glow spilling out of the razor-thin center seam */}
      <div className="pt-bt-seam-flare" aria-hidden="true" />

      {/* 3D Perspective Viewport for the Two Archival Doors */}
      <div className="pt-bt-doors-perspective">
        {/* LEFT DOOR LEAF */}
        <div className="pt-bt-door pt-bt-door--left">
          <div className="pt-bt-door-face">
            <div className="pt-bt-map-watermark pt-bt-map-watermark--left" aria-hidden="true" />
            <div className="pt-bt-paper-grain" aria-hidden="true" />
            <div className="pt-bt-inner-rule pt-bt-inner-rule--left" aria-hidden="true">
              <span className="pt-bt-corner-tick pt-bt-corner-tick--tl" />
              <span className="pt-bt-corner-tick pt-bt-corner-tick--bl" />
            </div>

            <span className="pt-bt-folio-mark pt-bt-folio-mark--left" aria-hidden="true">
              {isEn ? 'LONG SƠN · ESTUARY' : 'XÃ ĐẢO LONG SƠN'}
            </span>

            <ApertureMedallionHalf side="left" />
            <span className="pt-bt-seam-edge pt-bt-seam-edge--left" aria-hidden="true" />
          </div>
          <div className="pt-bt-door-thickness pt-bt-door-thickness--left" aria-hidden="true" />
        </div>

        {/* RIGHT DOOR LEAF */}
        <div className="pt-bt-door pt-bt-door--right">
          <div className="pt-bt-door-face">
            <div className="pt-bt-map-watermark pt-bt-map-watermark--right" aria-hidden="true" />
            <div className="pt-bt-paper-grain" aria-hidden="true" />
            <div className="pt-bt-inner-rule pt-bt-inner-rule--right" aria-hidden="true">
              <span className="pt-bt-corner-tick pt-bt-corner-tick--tr" />
              <span className="pt-bt-corner-tick pt-bt-corner-tick--br" />
            </div>

            <span className="pt-bt-folio-mark pt-bt-folio-mark--right" aria-hidden="true">
              {isEn ? 'PAPER THEATER · I–IV' : 'RẠP TRANH GIẤY · I–IV'}
            </span>

            <ApertureMedallionHalf side="right" />
            <span className="pt-bt-seam-edge pt-bt-seam-edge--right" aria-hidden="true" />
          </div>
          <div className="pt-bt-door-thickness pt-bt-door-thickness--right" aria-hidden="true" />
        </div>
      </div>

      {/* Minimal Vermilion Thread Seal at the exact center seam */}
      <div className="pt-bt-wax-seal" aria-hidden="true">
        <span className="pt-bt-wax-seal__dot" />
      </div>

      {/* Clean Editorial Title directly over warm dó paper below the circular window */}
      <div className="pt-bt-editorial-caption" role="status" aria-live="polite">
        <span className="pt-bt-editorial-kicker">
          {isEn ? 'LONG SƠN ISLAND · 1900 – 1929' : 'ĐẢO LONG SƠN · 1900 – 1929'}
        </span>
        <span className="pt-bt-editorial-rule" aria-hidden="true" />
        <span className="pt-bt-editorial-sub">
          {phase === 'closed'
            ? isStageReady
              ? isEn
                ? 'Unfolding paper theater…'
                : 'Đang mở rạp tranh giấy…'
              : isEn
                ? 'Preparing layered paper scenes…'
                : 'Đang trải từng lớp tranh giấy…'
            : isEn
              ? 'Entering old Long Sơn…'
              : 'Bước vào Long Sơn xưa…'}
        </span>
      </div>
    </div>
  );
});

export default KamishibaiButotaiDoors;
