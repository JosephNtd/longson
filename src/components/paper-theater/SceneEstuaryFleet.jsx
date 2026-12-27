import { memo } from 'react';
import {
  ASSET_BASE,
  BUTTERFLIES,
  DRIFT_CLOUDS,
  EGRET_FLOCK,
  FALLING_LEAVES,
  FAR_DEEP_1,
  FAR_DEEP_2,
  FAR_DEEP_3,
  FAR_SHORES,
  MID_ISLETS,
  SEA_GULLS,
} from './constants';

/**
 * Shared layered paper-cut world for Act I (Estuary) & Act II (Ghe Sấm Fleet),
 * preserving the exact DOM hierarchy required for the seamless Act II <-> Act III conveyor.
 */
const SceneEstuaryFleet = memo(function SceneEstuaryFleet({
  sceneIdx,
  tod,
  todLabels,
  isEn,
  calmMode,
  egretPhase,
  litS2,
  s2WindKey,
  s3CelebrateKey,
  waterRipples,
  farFishAnchorRef,
  farSplashLaunchRef,
  farSplashLandRef,
  farFishImgRef,
  nearFishAnchorRef,
  nearSplashLaunchRef,
  nearSplashLandRef,
  nearFishImgRef,
  onCycleTod,
  onShipTap,
  onIslandTap,
  onEgretTap,
  onWaterTap,
  onWaterKeyActivate,
}) {
  return (
    <>
      <div className="pt-sky-warmth" aria-hidden="true" />
      <div className="pt-stars" aria-hidden="true">
        <div className="pt-milkyway" />
        <svg className="pt-constellation" viewBox="0 0 360 150" fill="none">
          <path
            d="M 28 96 L 88 82 L 142 90 L 194 74 L 246 48 L 308 58 L 288 106 L 194 74"
            stroke="rgba(246, 224, 174, 0.26)"
            strokeWidth="1"
            strokeDasharray="3.5 5"
            strokeLinecap="round"
          />
          {[
            [28, 96, 2.2],
            [88, 82, 1.9],
            [142, 90, 2.0],
            [194, 74, 2.3],
            [246, 48, 2.1],
            [308, 58, 2.5],
            [288, 106, 2.0],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill="#fff7df" opacity="0.92" />
          ))}
          {[
            [308, 58, 7],
            [76, 36, 5.5],
            [194, 74, 5],
            [340, 118, 4.5],
          ].map(([x, y, s], i) => (
            <path
              key={`sp-${i}`}
              className={`pt-star-glint pt-star-glint--${i + 1}`}
              d={`M ${x} ${y - s} Q ${x} ${y} ${x + s} ${y} Q ${x} ${y} ${x} ${y + s} Q ${x} ${y} ${x - s} ${y} Q ${x} ${y} ${x} ${y - s} Z`}
              fill="#fff6da"
            />
          ))}
        </svg>
        <span className="pt-shooting-star" />
      </div>
      <div className="pt-night-mist" aria-hidden="true" />
      <div className="pt-moon-beam" aria-hidden="true" />
      <div className="pt-sun" aria-hidden="true" />
      <div className="pt-moon" aria-hidden="true" />
      <button
        type="button"
        className="pt-sun-hit"
        data-cursor="touch"
        onClick={onCycleTod}
        aria-label={todLabels[tod]}
        title={todLabels[tod]}
      />
      <div className="pt-sun-shafts" aria-hidden="true">
        <span className="pt-shaft pt-shaft--1" />
        <span className="pt-shaft pt-shaft--2" />
        <span className="pt-shaft pt-shaft--3" />
      </div>

      <div className="pt-sky-clouds" aria-hidden="true">
        {DRIFT_CLOUDS.map((c) => (
          <div key={c.id} className={`pt-cloud-drift ${c.mod}`}>
            <img src={`${ASSET_BASE}/${c.img}`} alt="" decoding="async" />
          </div>
        ))}
      </div>

      <div className="pt-layer pt-cloud pt-cloud--sun" aria-hidden="true">
        <img src={`${ASSET_BASE}/c1-cloud-2.webp`} alt="" decoding="async" />
      </div>
      <div className="pt-layer pt-cloud pt-cloud--far" aria-hidden="true">
        <img src={`${ASSET_BASE}/c1-cloud-3.webp`} alt="" decoding="async" />
      </div>

      <div className="pt-mountain-strip pt-mountain-strip--far" aria-hidden="true">
        <div className="pt-mountain-strip__tile" />
      </div>
      <div className="pt-mountain-strip pt-mountain-strip--near" aria-hidden="true">
        <div className="pt-mountain-strip__tile" />
      </div>
      <div className="pt-horizon-mist" aria-hidden="true" />
      <div className="pt-foothill-mist" aria-hidden="true">
        <span className="pt-foothill-mist__band pt-foothill-mist__band--1" />
        <span className="pt-foothill-mist__band pt-foothill-mist__band--2" />
      </div>
      <div className="pt-estuary-sheen" aria-hidden="true" />
      {sceneIdx < 3 && (
        <div className="pt-water-glint" aria-hidden="true">
          <span className="pt-glint-bar pt-glint-bar--1" />
          <span className="pt-glint-bar pt-glint-bar--2" />
          <span className="pt-glint-bar pt-glint-bar--3" />
          <span className="pt-glint-bar pt-glint-bar--4" />
          <span className="pt-glint-bar pt-glint-bar--5" />
          <span className="pt-glint-bar pt-glint-bar--6" />
          <div className="pt-orb-reflection">
            <i className="pt-orb-ref__bar pt-orb-ref__bar--1" />
            <i className="pt-orb-ref__bar pt-orb-ref__bar--2" />
            <i className="pt-orb-ref__bar pt-orb-ref__bar--3" />
            <i className="pt-orb-ref__bar pt-orb-ref__bar--4" />
            <i className="pt-orb-ref__bar pt-orb-ref__bar--5" />
            <i className="pt-orb-ref__bar pt-orb-ref__bar--6" />
            <i className="pt-orb-ref__bar pt-orb-ref__bar--7" />
          </div>
        </div>
      )}

      <div className="pt-wing pt-wing--deep-1" aria-hidden="true">
        {FAR_DEEP_1.map((item) => (
          <div key={item.id} className={`pt-layer pt-deep-islet pt-deep-islet--d1 ${item.mod}`}>
            <img src={`${ASSET_BASE}/${item.img}`} alt="" decoding="async" />
          </div>
        ))}
      </div>

      <div className="pt-water-band pt-water-band--deep-1" aria-hidden="true">
        <div className="pt-water-band__crest" />
        <div className="pt-water-band__fill" />
      </div>

      <div className="pt-wing pt-wing--deep-2" aria-hidden="true">
        {FAR_DEEP_2.map((item) => (
          <div key={item.id} className={`pt-layer pt-deep-islet pt-deep-islet--d2 ${item.mod}`}>
            <img src={`${ASSET_BASE}/${item.img}`} alt="" decoding="async" />
          </div>
        ))}
      </div>

      <div className="pt-water-band pt-water-band--deep-2" aria-hidden="true">
        <div className="pt-water-band__crest" />
        <div className="pt-water-band__fill" />
      </div>

      <div className="pt-wing pt-wing--deep-3" aria-hidden="true">
        {FAR_DEEP_3.map((item) => (
          <div
            key={item.id}
            className={`pt-layer pt-deep-islet pt-deep-islet--d3 ${item.reed ? 'pt-deep-reed' : ''} ${item.mod}`}
          >
            <img src={`${ASSET_BASE}/${item.img}`} alt="" decoding="async" />
          </div>
        ))}
      </div>

      <div className="pt-wing pt-wing--far">
        <div className="pt-layer pt-spit-bar pt-spit-bar--far-wl" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-spit-bar-far.webp?v=2`} alt="" decoding="async" />
        </div>
        <div className="pt-layer pt-spit-bar pt-spit-bar--far-left" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-spit-bar-far.webp?v=2`} alt="" decoding="async" />
        </div>
        <div className="pt-layer pt-spit-bar pt-spit-bar--far-right" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-spit-bar-far.webp?v=2`} alt="" decoding="async" />
        </div>
        <div className="pt-layer pt-spit-bar pt-spit-bar--far-wr" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-spit-bar-far.webp?v=2`} alt="" decoding="async" />
        </div>
        <div className="pt-layer pt-marsh-reed pt-marsh-reed--far-l" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-reeds-far-l.webp`} alt="" decoding="async" />
        </div>
        <div className="pt-layer pt-marsh-reed pt-marsh-reed--far-r" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-reeds-far-r.webp`} alt="" decoding="async" />
        </div>
        {FAR_SHORES.map((item) => (
          <div key={item.id} className={`pt-layer pt-far-shore ${item.mod}`} aria-hidden="true">
            <img src={`${ASSET_BASE}/${item.img}`} alt="" decoding="async" />
          </div>
        ))}
        <div
          className="pt-layer pt-fleet-ship pt-fleet-ship--far-1"
          data-cursor="touch"
          role="button"
          tabIndex={sceneIdx === 1 ? 0 : -1}
          aria-label={isEn ? 'Escort sampan in the distance — tap to rock on the waves' : 'Ghe hộ tống phía xa — chạm để chao sóng'}
          onClick={onShipTap}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onShipTap(e);
            }
          }}
        >
          <span className="pt-ship-ripple pt-ship-ripple--sm" aria-hidden="true" />
          <span className="pt-ship-rocker">
            <img src={`${ASSET_BASE}/c2-escort-far.webp?v=4`} alt="" decoding="async" />
          </span>
        </div>
        <div
          className="pt-layer pt-fleet-ship pt-fleet-ship--far-2"
          data-cursor="touch"
          role="button"
          tabIndex={sceneIdx === 1 ? 0 : -1}
          aria-label={isEn ? 'Escort sampan in the distance — tap to rock on the waves' : 'Ghe hộ tống phía xa — chạm để chao sóng'}
          onClick={onShipTap}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onShipTap(e);
            }
          }}
        >
          <span className="pt-ship-ripple pt-ship-ripple--sm" aria-hidden="true" />
          <span className="pt-ship-rocker">
            <img src={`${ASSET_BASE}/c2-escort-far.webp?v=4`} alt="" decoding="async" />
          </span>
        </div>
      </div>

      <div className="pt-water-band pt-water-band--horizon" aria-hidden="true">
        <div className="pt-water-band__crest" />
        <div className="pt-water-band__fill" />
      </div>

      <div className="pt-wing pt-wing--mid">
        <div className="pt-layer pt-spit-bar pt-spit-bar--mid-wl" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
        </div>
        <div className="pt-layer pt-spit-bar pt-spit-bar--mid-left" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
        </div>
        <div className="pt-layer pt-spit-bar pt-spit-bar--mid-right" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
        </div>
        <div className="pt-layer pt-spit-bar pt-spit-bar--mid-wr" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
        </div>
        <div className="pt-layer pt-marsh-reed pt-marsh-reed--mid-l1" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-reeds-mid-l.webp`} alt="" decoding="async" />
        </div>
        <div className="pt-layer pt-marsh-reed pt-marsh-reed--mid-l2" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-reeds-mid-r.webp`} alt="" decoding="async" />
        </div>
        <div className="pt-layer pt-marsh-reed pt-marsh-reed--mid-r1" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-reeds-mid-r.webp`} alt="" decoding="async" />
        </div>
        <div className="pt-layer pt-marsh-reed pt-marsh-reed--mid-r2" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-reeds-mid-l.webp`} alt="" decoding="async" />
        </div>
        {MID_ISLETS.map((item) => (
          <div key={item.id} className={`pt-layer pt-mid-islet ${item.mod}`} aria-hidden="true">
            <img src={`${ASSET_BASE}/${item.img}`} alt="" decoding="async" />
          </div>
        ))}
        <div
          className="pt-layer pt-fleet-ship pt-fleet-ship--mid-1"
          data-cursor="touch"
          role="button"
          tabIndex={sceneIdx === 1 ? 0 : -1}
          aria-label={isEn ? 'Escort boat — tap to feel the bay wind' : 'Ghe hộ tống đoàn thuyền — chạm để cảm nhận gió biển'}
          onClick={onShipTap}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onShipTap(e);
            }
          }}
        >
          <span className="pt-ship-ripple" aria-hidden="true" />
          <span className="pt-ship-rocker">
            <span className="pt-ship-lantern pt-ship-lantern--sm" aria-hidden="true" />
            <img src={`${ASSET_BASE}/c2-sampan-cargo-boat.webp?v=3`} alt="" decoding="async" />
          </span>
        </div>
        <div
          className="pt-layer pt-fleet-ship pt-fleet-ship--mid-2"
          data-cursor="touch"
          role="button"
          tabIndex={sceneIdx === 1 ? 0 : -1}
          aria-label={isEn ? 'Escort boat — tap to feel the bay wind' : 'Ghe hộ tống đoàn thuyền — chạm để cảm nhận gió biển'}
          onClick={onShipTap}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onShipTap(e);
            }
          }}
        >
          <span className="pt-ship-ripple" aria-hidden="true" />
          <span className="pt-ship-rocker">
            <span className="pt-ship-lantern pt-ship-lantern--sm" aria-hidden="true" />
            <img src={`${ASSET_BASE}/c2-sampan-cargo-boat.webp?v=3`} alt="" decoding="async" />
          </span>
        </div>
      </div>

      <div className="pt-water-band pt-water-band--back" aria-hidden="true">
        <div className="pt-water-band__crest" />
        <div className="pt-water-band__fill" />
      </div>

      <div ref={farFishAnchorRef} className="pt-layer pt-fish-slot pt-fish-slot--far" aria-hidden="true">
        <span ref={farSplashLaunchRef} className="pt-fish-ripple pt-fish-ripple--far" />
        <span ref={farSplashLandRef} className="pt-fish-ripple pt-fish-ripple--far" />
        <img ref={farFishImgRef} src={`${ASSET_BASE}/c1-fish-far.webp`} alt="" decoding="async" />
      </div>

      <div className="pt-wing pt-wing--hero">
        <div className="pt-layer pt-side-islet pt-side-islet--left" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-islet-twin-mid.webp?v=2`} alt="" decoding="async" />
        </div>
        <div className="pt-layer pt-side-islet pt-side-islet--right" aria-hidden="true">
          <img src={`${ASSET_BASE}/c1-islet-twin-mid.webp?v=2`} alt="" decoding="async" />
        </div>
        <div
          className="pt-island"
          data-cursor="touch"
          role="button"
          tabIndex={sceneIdx === 0 ? 0 : -1}
          aria-label={isEn ? 'Mangrove islet — tap to rustle leaves & read note' : 'Cồn đước hoang sơ — chạm để lá xào xạc & đọc ghi chú'}
          onClick={onIslandTap}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onIslandTap(e);
            }
          }}
        >
          <div className="pt-island-spit pt-island-spit--left" aria-hidden="true">
            <img src={`${ASSET_BASE}/c1-spit-left.webp`} alt="" decoding="async" />
          </div>
          <div className="pt-island-spit pt-island-spit--right" aria-hidden="true">
            <img src={`${ASSET_BASE}/c1-spit-right.webp`} alt="" decoding="async" />
          </div>
          <div className="pt-islet-mound-back" aria-hidden="true">
            <img src={`${ASSET_BASE}/c1-islet-mound.webp?v=3`} alt="" decoding="async" />
          </div>
          <div className="pt-island-tree pt-island-tree--left" aria-hidden="true">
            <img src={`${ASSET_BASE}/c1-mangrove-b.webp`} alt="" decoding="async" />
          </div>
          <div className="pt-island-tree pt-island-tree--right" aria-hidden="true">
            <img src={`${ASSET_BASE}/c1-mangrove-a.webp`} alt="" decoding="async" />
          </div>
          <div className="pt-islet-mound" aria-hidden="true">
            <img src={`${ASSET_BASE}/c1-islet-mound.webp?v=3`} alt="" decoding="async" />
          </div>
          <div className="pt-island-moss-ferns" aria-hidden="true">
            <img src={`${ASSET_BASE}/c1-moss-ferns.webp?v=4`} alt="" decoding="async" />
          </div>
          <img
            className="pt-island-nipa"
            src={`${ASSET_BASE}/c1-nipa-palms-fg.webp`}
            alt=""
            aria-hidden="true"
            decoding="async"
          />
          <div
            className="pt-island-egret"
            data-phase={egretPhase}
            data-cursor="touch"
            role="button"
            tabIndex={sceneIdx === 0 ? 0 : -1}
            aria-label={isEn ? 'White egret on the islet — tap to take flight' : 'Cò trắng đậu trên cồn — chạm để cò bay lên'}
            onClick={onEgretTap}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onEgretTap(e);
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
          className={`pt-layer pt-fleet-ship pt-fleet-ship--hero${litS2 ? ' is-lit' : ''}`}
          data-cursor="touch"
          role="button"
          tabIndex={sceneIdx === 1 ? 0 : -1}
          aria-label={isEn ? 'Ông Trần’s Ghe Sấm flagship — tap to light lantern & read note' : 'Thuyền Ghe Sấm của Ông Trần — chạm để thắp đèn & đọc ghi chú'}
          onClick={onShipTap}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onShipTap(e);
            }
          }}
        >
          <span className="pt-ship-wake" aria-hidden="true" />
          <span className="pt-ship-ripple pt-ship-ripple--lg" aria-hidden="true" />
          <span className="pt-ship-reflection" aria-hidden="true" />
          <span className="pt-ship-rocker">
            <span className="pt-ship-lantern" aria-hidden="true" />
            <img src={`${ASSET_BASE}/c2-ghe-sam.webp?v=7`} alt="" decoding="async" />
          </span>
          <span className="pt-bow-wake" aria-hidden="true" />
        </div>
      </div>

      <div className="pt-s2-shoals pt-s2-shoals--mid" aria-hidden="true">
        <div className="pt-s2-shoal pt-s2-shoal--m1">
          <img className="pt-s2-shoal__reed" src={`${ASSET_BASE}/c1-reeds-mid-l.webp`} alt="" decoding="async" />
          <img className="pt-s2-shoal__bank" src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
        </div>
        <div className="pt-s2-shoal pt-s2-shoal--m2">
          <img className="pt-s2-shoal__reed pt-s2-shoal__reed--r" src={`${ASSET_BASE}/c1-reeds-mid-r.webp`} alt="" decoding="async" />
          <img className="pt-s2-shoal__bank" src={`${ASSET_BASE}/c1-islet-mound.webp?v=3`} alt="" decoding="async" />
        </div>
        <div className="pt-s2-shoal pt-s2-shoal--m3">
          <img className="pt-s2-shoal__bank" src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
        </div>
      </div>

      <div className="pt-water-band pt-water-band--mid" aria-hidden="true">
        <div className="pt-water-band__crest" />
        <div className="pt-water-band__fill" />
      </div>

      <div className="pt-s2-shoals pt-s2-shoals--front" aria-hidden="true">
        <div className="pt-s2-shoal pt-s2-shoal--f1">
          <img className="pt-s2-shoal__bank" src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
        </div>
        <div className="pt-s2-shoal pt-s2-shoal--f2">
          <img className="pt-s2-shoal__reed" src={`${ASSET_BASE}/c1-reeds-mid-r.webp`} alt="" decoding="async" />
          <img className="pt-s2-shoal__bank" src={`${ASSET_BASE}/c1-islet-mound.webp?v=3`} alt="" decoding="async" />
        </div>
        <div className="pt-s2-shoal pt-s2-shoal--f3">
          <img className="pt-s2-shoal__bank" src={`${ASSET_BASE}/c1-spit-bar-mid.webp?v=2`} alt="" decoding="async" />
        </div>
      </div>

      <div className="pt-layer pt-midbank pt-midbank--left" aria-hidden="true">
        <img className="pt-midbank__earth" src={`${ASSET_BASE}/c1-mudbank.webp`} alt="" decoding="async" />
        <img className="pt-midbank__rocks" src={`${ASSET_BASE}/c1-rocks.webp`} alt="" decoding="async" />
      </div>

      <div ref={nearFishAnchorRef} className="pt-layer pt-fish-slot pt-fish-slot--near" aria-hidden="true">
        <span ref={nearSplashLaunchRef} className="pt-fish-ripple" />
        <span ref={nearSplashLandRef} className="pt-fish-ripple" />
        <img ref={nearFishImgRef} src={`${ASSET_BASE}/c1-fish.webp`} alt="" decoding="async" />
      </div>

      <div className="pt-flock" aria-hidden="true">
        {EGRET_FLOCK.map((id) => (
          <div key={id} className={`pt-egret-track pt-egret-track--${id}`}>
            <div className="pt-egret-bob">
              <div className="pt-egret-sprite" />
            </div>
          </div>
        ))}
      </div>

      <div className="pt-water-band pt-water-band--front" aria-hidden="true">
        <div className="pt-water-band__crest" />
        <div className="pt-water-band__fill" />
      </div>

      <div className="pt-s2-fg-pass" aria-hidden="true">
        <div className="pt-s2-pass pt-s2-pass--grand-tree">
          <img className="pt-s2-el pt-s2-el--grand-tree" src={`${ASSET_BASE}/c1-fg-tree-left.webp`} alt="" decoding="async" />
        </div>
      </div>

      <div className="pt-ambient-life" aria-hidden="true">
        {BUTTERFLIES.map((bf) => (
          <div key={bf.id} className={`pt-butterfly ${bf.mod}`}>
            <svg viewBox="0 0 36 28" width="100%" height="100%" fill="none">
              <g className="pt-bf-wing pt-bf-wing--l">
                <path d="M18 15 C11 2, 1 3, 2 12 C3 19, 12 19, 18 15 Z" fill={bf.color} stroke={bf.edge} strokeWidth="0.9" />
                <path d="M18 16 C12 16, 6 20, 8 25 C11 27, 16 23, 18 16 Z" fill={bf.color} stroke={bf.edge} strokeWidth="0.8" opacity="0.9" />
              </g>
              <g className="pt-bf-wing pt-bf-wing--r">
                <path d="M18 15 C25 2, 35 3, 34 12 C33 19, 24 19, 18 15 Z" fill={bf.color} stroke={bf.edge} strokeWidth="0.9" />
                <path d="M18 16 C24 16, 30 20, 28 25 C25 27, 20 23, 18 16 Z" fill={bf.color} stroke={bf.edge} strokeWidth="0.8" opacity="0.9" />
              </g>
              <line x1="18" y1="10" x2="18" y2="21" stroke="#5b4c3b" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </div>
        ))}
        {FALLING_LEAVES.map((lf) => (
          <div key={lf.id} className={`pt-leaf ${lf.mod}`}>
            <svg viewBox="0 0 22 12" width="100%" height="100%" fill="none">
              <path d="M1 6 C5 1, 15 1, 21 6 C15 11, 5 11, 1 6 Z" fill={lf.color} stroke="rgba(48,44,32,0.28)" strokeWidth="0.7" />
              <line x1="2" y1="6" x2="20" y2="6" stroke="rgba(245,239,225,0.45)" strokeWidth="0.7" />
            </svg>
          </div>
        ))}
      </div>

      {sceneIdx === 2 && s3CelebrateKey > 0 && !calmMode && (
        <div key={`cel-${s3CelebrateKey}`} className="pt-s3-celebrate-flock" aria-hidden="true">
          <div className="pt-s3-celebrate-bird pt-s3-celebrate-bird--1">
            <div className="pt-egret-sprite" />
          </div>
          <div className="pt-s3-celebrate-bird pt-s3-celebrate-bird--2">
            <div className="pt-egret-sprite" />
          </div>
          <div className="pt-s3-celebrate-bird pt-s3-celebrate-bird--3">
            <div className="pt-egret-sprite" />
          </div>
        </div>
      )}

      {sceneIdx === 0 && (
        <div
          className="pt-s1-water-hit"
          role="button"
          tabIndex={0}
          aria-label={isEn ? 'Estuary water — tap to create ripples' : 'Mặt nước cửa sông — chạm để tạo gợn sóng'}
          onClick={onWaterTap}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onWaterKeyActivate();
            }
          }}
        >
          {waterRipples.map((r) => (
            <span
              key={r.id}
              className="pt-water-tap-ripple"
              style={{ left: `${r.x.toFixed(1)}%`, top: `${r.y.toFixed(1)}%` }}
              aria-hidden="true"
            />
          ))}
        </div>
      )}

      {sceneIdx === 1 && !calmMode && (
        <div className="pt-s2-gulls" aria-hidden="true">
          {SEA_GULLS.map((id) => (
            <svg key={id} className={`pt-s2-gull pt-s2-gull--${id}`} viewBox="0 0 36 16" fill="none">
              <path
                d="M 2 11 Q 10 2, 18 9 Q 26 2, 34 11"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ))}
        </div>
      )}

      {sceneIdx === 1 && s2WindKey > 0 && !calmMode && (
        <svg key={`wind-${s2WindKey}`} className="pt-s2-wind-gust" viewBox="0 0 900 220" fill="none" aria-hidden="true">
          <path className="pt-wind-line pt-wind-line--1" pathLength="100" d="M 40 72 C 210 56, 420 88, 680 62 C 760 54, 820 42, 856 30" />
          <path className="pt-wind-line pt-wind-line--2" pathLength="100" d="M 110 124 C 310 108, 520 140, 790 112" />
          <path className="pt-wind-line pt-wind-line--3" pathLength="100" d="M 70 168 C 250 158, 440 182, 690 160" />
        </svg>
      )}
    </>
  );
});

export default SceneEstuaryFleet;
