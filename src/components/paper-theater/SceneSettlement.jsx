import { memo, useEffect, useRef, useState } from 'react';
import { ASSET_BASE } from './constants';

export const S3_BUILD_STEPS = [
  { img: 'c3-build-step-1.webp', label: 'Đóng cọc móng nhà sàn', labelEn: 'Drive stilt foundation piles' },
  { img: 'c3-build-step-2.webp', label: 'Lát sàn ván & gác thang gỗ', labelEn: 'Lay timber floorboards & ladder' },
  { img: 'c3-build-step-3.webp', label: 'Dựng khung vách & lan can', labelEn: 'Raise wall frames & railings' },
  { img: 'c3-build-step-4.webp', label: 'Lắp kèo mái chữ A', labelEn: 'Fit A-frame roof rafters' },
  { img: 'c3-build-step-5.webp', label: 'Ghép vách ván gỗ ven rạch', labelEn: 'Clad creekside wooden walls' },
  { img: 'c3-build-step-6.webp', label: 'Lợp mái lá dừa nước', labelEn: 'Thatch with nipa palm leaves' },
  { img: 'c3-build-step-7.webp', label: 'Lợp kín mái & lắp khung cửa', labelEn: 'Seal roof & fit window frames' },
  { img: 'c3-build-step-8.webp', label: 'Hoàn thiện ngôi nhà sàn đầu tiên', labelEn: 'Complete the first stilt house' },
];

const SceneSettlement = memo(function SceneSettlement({
  active,
  isEn = false,
  buildStep = 0,
  prevStep = 0,
  isBuilding = false,
  isLit = false,
  egretPhase = 'idle',
  onEgretTap,
  onBuildStep,
  onToggleLight,
  onSaltTap,
  onSaltRake,
  onHearthStoke,
}) {
  const [showCue, setShowCue] = useState(false);
  const [saltBurst, setSaltBurst] = useState(0);
  const [rakeX, setRakeX] = useState(0);
  const [isStoking, setIsStoking] = useState(false);
  const saltDragRef = useRef({ active: false, startX: 0, moved: false, lastSoundAt: 0 });
  const stokeTimerRef = useRef(0);
  const stokedRef = useRef(false);
  const isDone = buildStep === S3_BUILD_STEPS.length - 1;
  const curStep = S3_BUILD_STEPS[buildStep] || S3_BUILD_STEPS[0];
  const baseStep = S3_BUILD_STEPS[prevStep] || S3_BUILD_STEPS[0];

  const handleSaltClick = (e) => {
    e.stopPropagation();
    if (saltDragRef.current.moved) {
      saltDragRef.current.moved = false;
      return;
    }
    setSaltBurst((k) => k + 1);
    if (typeof onSaltTap === 'function') onSaltTap(e);
  };

  const handleSaltPointerDown = (e) => {
    e.stopPropagation();
    saltDragRef.current = { active: true, startX: e.clientX, moved: false, lastSoundAt: 0 };
    if (e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure
      }
    }
  };

  const handleSaltPointerMove = (e) => {
    const d = saltDragRef.current;
    if (!d.active) return;
    const dx = e.clientX - d.startX;
    if (Math.abs(dx) > 6) d.moved = true;
    const clamped = Math.max(-18, Math.min(18, dx * 0.45));
    setRakeX(clamped);
    const now = performance.now();
    if (d.moved && now - d.lastSoundAt > 260) {
      d.lastSoundAt = now;
      setSaltBurst((k) => k + 1);
      if (typeof onSaltRake === 'function') onSaltRake(Math.min(2, 0.7 + Math.abs(dx) / 42));
    }
  };

  const handleSaltPointerUp = (e) => {
    if (!saltDragRef.current.active) return;
    saltDragRef.current.active = false;
    setRakeX(0);
    if (e.currentTarget.releasePointerCapture) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release failure
      }
    }
  };

  const handleHousePointerDown = () => {
    if (!isDone) return;
    stokedRef.current = false;
    if (stokeTimerRef.current) window.clearTimeout(stokeTimerRef.current);
    stokeTimerRef.current = window.setTimeout(() => {
      stokedRef.current = true;
      setIsStoking(true);
      if (typeof onHearthStoke === 'function') onHearthStoke();
    }, 220);
  };

  const stopStoking = () => {
    if (stokeTimerRef.current) {
      window.clearTimeout(stokeTimerRef.current);
      stokeTimerRef.current = 0;
    }
    setIsStoking(false);
  };

  useEffect(() => {
    if (!active) {
      setShowCue(false);
      stopStoking();
      return undefined;
    }
    // Preload remaining stilt-house steps AFTER the 2 -> 3 conveyor slide settles so frame 1 never stutters
    const preTimer = window.setTimeout(() => {
      S3_BUILD_STEPS.forEach((step) => {
        const pre = new Image();
        pre.src = `${ASSET_BASE}/${step.img}`;
      });
    }, 900);
    const timer = window.setTimeout(() => {
      setShowCue(true);
    }, 1800);
    return () => {
      window.clearTimeout(preTimer);
      window.clearTimeout(timer);
      stopStoking();
    };
  }, [active]);

  const cueVisible = active && buildStep === 0 && !isBuilding && showCue;

  return (
    <div className={`pt-s3-world${active ? ' is-active' : ''}${isLit ? ' is-lit' : ''}`} aria-hidden={!active}>
      <div className="pt-s3-foothill-paper" aria-hidden="true">
        <img
          className="pt-s3-foothill-slope"
          src={`${ASSET_BASE}/c3-mountain-foothill.webp?v=2`}
          alt=""
          decoding="async"
        />
      </div>

      <div className="pt-s3-village-trees" aria-hidden="true">
        <img className="pt-s3-vtree pt-s3-vtree--mid" src={`${ASSET_BASE}/c1-mangrove-a.webp`} alt="" decoding="async" />
        <img className="pt-s3-vtree pt-s3-vtree--right" src={`${ASSET_BASE}/c1-mangrove-b.webp`} alt="" decoding="async" />
      </div>

      {/* Natural inter-plane coastal hill mist & gentle dusk sunbeam filtering behind the settlement */}
      <div className="pt-s3-atmo-veil" aria-hidden="true" />

      <div className="pt-s3-shore-plane" aria-hidden="true">
        <img className="pt-s3-shore-strip" src={`${ASSET_BASE}/c3-shore-meadow.webp?v=4`} alt="" decoding="async" />
        <span className="pt-s3-salt-basin-glint" />
        <img className="pt-s3-salt-pans-art" src={`${ASSET_BASE}/c3-bantrao-salt-pans.webp?v=3`} alt="" decoding="async" />
      </div>

      <div className="pt-s3-village-plane">
        <span className="pt-s3-shore-reflection" aria-hidden="true" />
        <img className="pt-s3-tiny-jetty" src={`${ASSET_BASE}/c3-tiny-jetty.webp?v=3`} alt="" aria-hidden="true" decoding="async" />
        <img className="pt-s3-jetty-reeds" src={`${ASSET_BASE}/c1-reeds-mid-l.webp`} alt="" aria-hidden="true" decoding="async" />
        <div className="pt-s3-egret-mirror">
          <div
            className="pt-island-egret pt-s3-meadow-egret"
            data-phase={egretPhase}
            data-cursor="touch"
            role="button"
            tabIndex={active ? 0 : -1}
            aria-label={isEn ? 'White egret by the salt pans — tap to take flight' : 'Cò trắng ven bãi muối — chạm để cò bay lên'}
            onClick={onEgretTap}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (typeof onEgretTap === 'function') onEgretTap(e);
              }
            }}
          >
            <img
              className="pt-island-egret__perched"
              src={`${ASSET_BASE}/c1-egret-perched.webp?v=3`}
              alt=""
              decoding="async"
            />
            <span className="pt-island-egret__takeoff" aria-hidden="true" />
            <span className="pt-island-egret__flight" aria-hidden="true" />
          </div>
        </div>
        <div
          className={`pt-s3-stilt-house pt-s3-build-hit${isDone ? ' is-complete' : ' is-building'}${isStoking ? ' is-stoking' : ''}`}
          data-cursor="touch"
          role="button"
          tabIndex={active ? 0 : -1}
          aria-label={
            isDone
              ? isEn
                ? 'First stilt house completed — tap for note or hold to stoke the hearth fire'
                : 'Ngôi nhà sàn đầu tiên đã hoàn thiện — chạm xem ghi chú hoặc giữ tay để thổi bùng bếp lửa'
              : isEn
                ? 'Lend a hand to raise the settlers’ first house'
                : 'Góp sức dựng nhà cùng bà con'
          }
          onPointerDown={handleHousePointerDown}
          onPointerUp={stopStoking}
          onPointerLeave={stopStoking}
          onPointerCancel={stopStoking}
          onClick={(e) => {
            if (stokedRef.current) {
              stokedRef.current = false;
              return;
            }
            if (isDone && typeof onToggleLight === 'function') {
              onToggleLight(e);
            } else if (typeof onBuildStep === 'function') {
              onBuildStep(e);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (isDone && typeof onToggleLight === 'function') {
                onToggleLight(e);
              } else if (typeof onBuildStep === 'function') {
                onBuildStep(e);
              }
            }
          }}
        >
          {buildStep === 0 && !isBuilding && (
            <>
              <span
                className={`pt-s3-touch-ring${cueVisible ? ' is-visible' : ''}`}
                aria-hidden="true"
              />
              <span
                className={`pt-s3-touch-hint${cueVisible ? ' is-visible' : ''}`}
                aria-hidden="true"
              >
                {isEn ? 'Lend a hand' : 'Góp sức dựng nhà'}
              </span>
            </>
          )}
          <span className="pt-s3-contact-shadow" aria-hidden="true" />
          <span className="pt-s3-site-glow" aria-hidden="true" />
          {isDone && (
            <>
              <div className="pt-s3-smoke" aria-hidden="true">
                <span className="pt-s3-smoke__sprite" />
              </div>
              <span className="pt-s3-stilt-glow" aria-hidden="true" />
            </>
          )}
          <div className="pt-s3-house-stack">
            <img
              className="pt-s3-build-base"
              src={`${ASSET_BASE}/${baseStep.img}`}
              alt=""
              aria-hidden="true"
              decoding="async"
            />
            {buildStep > 0 && (
              <img
                key={buildStep}
                className="pt-s3-build-layer is-entering"
                src={`${ASSET_BASE}/${curStep.img}`}
                alt={isEn ? curStep.labelEn : curStep.label}
                decoding="async"
              />
            )}
          </div>
          {isBuilding && (
            <svg
              key={`fx-${buildStep}`}
              className={`pt-s3-craft-fx pt-s3-craft-fx--${buildStep <= 2 ? 'low' : buildStep <= 4 ? 'mid' : 'roof'}`}
              viewBox="0 0 220 140"
              fill="none"
              aria-hidden="true"
            >
              <g className="pt-s3-plank pt-s3-plank--1">
                <path d="M36 46 L112 42 L114 49 L38 53 Z" fill="#8b5a36" stroke="#5a3820" strokeWidth="0.9" />
              </g>
              <g className="pt-s3-plank pt-s3-plank--2">
                <path d="M104 38 L184 44 L182 51 L102 45 Z" fill="#b4834e" stroke="#6b4426" strokeWidth="0.9" />
              </g>
              <g className="pt-s3-plank pt-s3-plank--3">
                <path d="M72 28 L148 25 L149 31 L73 34 Z" fill="#cda166" stroke="#7d542d" strokeWidth="0.8" />
              </g>
              <circle className="pt-s3-chip pt-s3-chip--1" cx="76" cy="64" r="2.2" fill="#e5cfa2" />
              <circle className="pt-s3-chip pt-s3-chip--2" cx="144" cy="58" r="2.6" fill="#d9ba86" />
              <circle className="pt-s3-chip pt-s3-chip--3" cx="110" cy="50" r="1.9" fill="#f0dfb8" />
            </svg>
          )}
          {buildStep > 0 && <span key={`dust-${buildStep}`} className="pt-s3-build-dust" aria-hidden="true" />}
        </div>

        <div className="pt-s3-builders" aria-hidden="true">
          <span className="pt-s3-contact-shadow pt-s3-contact-shadow--wide" aria-hidden="true" />
          <span className="pt-s3-oil-lamp" aria-hidden="true">
            <span className="pt-s3-oil-lamp__flame" />
          </span>
          <span className="pt-s3-builders-glow" aria-hidden="true" />
          <img src={`${ASSET_BASE}/c3-timber-frame-1900.webp`} alt="Cư dân dựng khung nhà gỗ đầu tiên" decoding="async" />
        </div>

        <div
          className="pt-s3-salt-worker-wrap"
          style={{ '--pt-rake-x': `${rakeX.toFixed(1)}px` }}
          data-cursor="touch"
          role="button"
          tabIndex={active ? 0 : -1}
          aria-label={isEn ? 'Bà Trao salt farmer — drag to rake salt or tap for note' : 'Diêm dân ấp Bà Trao — kéo ngang để cào muối hoặc chạm xem ghi chú'}
          onPointerDown={handleSaltPointerDown}
          onPointerMove={handleSaltPointerMove}
          onPointerUp={handleSaltPointerUp}
          onPointerCancel={handleSaltPointerUp}
          onClick={handleSaltClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleSaltClick(e);
            }
          }}
        >
          <span className="pt-s3-contact-shadow" aria-hidden="true" />
          <img
            className="pt-s3-salt-worker"
            src={`${ASSET_BASE}/c3-salt-worker.webp`}
            alt={isEn ? 'Salt farmer raking sea salt' : 'Diêm dân ấp Bà Trao cào muối'}
            decoding="async"
          />
        </div>

        <div
          className="pt-s3-salt-cluster"
          data-cursor="touch"
          role="button"
          tabIndex={active ? 0 : -1}
          aria-label={isEn ? 'Salt mounds along Bà Trao creek — drag to rake salt or tap for note' : 'Ụ muối ven bờ ấp Bà Trao — kéo để cào muối hoặc chạm xem ghi chú'}
          onPointerDown={handleSaltPointerDown}
          onPointerMove={handleSaltPointerMove}
          onPointerUp={handleSaltPointerUp}
          onPointerCancel={handleSaltPointerUp}
          onClick={handleSaltClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleSaltClick(e);
            }
          }}
        >
          {saltBurst > 0 && (
            <span key={`salt-${saltBurst}`} className="pt-s3-salt-sparkles" aria-hidden="true">
              <i className="pt-s3-spark pt-s3-spark--1" />
              <i className="pt-s3-spark pt-s3-spark--2" />
              <i className="pt-s3-spark pt-s3-spark--3" />
              <i className="pt-s3-spark pt-s3-spark--4" />
              <i className="pt-s3-spark pt-s3-spark--5" />
            </span>
          )}
          <img src={`${ASSET_BASE}/c3-salt-eyelevel.webp`} alt="Ụ muối ven bờ ấp Bà Trao" decoding="async" />
        </div>
      </div>
    </div>
  );
});

export default SceneSettlement;
