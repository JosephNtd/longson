import { memo, useEffect, useRef, useState } from 'react';
import { ASSET_BASE } from './constants';

export const NHALON_STAGES = [
  {
    id: 0,
    year: '1910',
    note: 'Khởi công Nhà Thánh — chính điện đầu tiên dưới chân núi Nứa',
    noteEn: 'Founding of the Sanctuary — first main hall at the foot of Nứa Mountain',
  },
  {
    id: 1,
    year: '1929',
    note: 'Hoàn thiện Cổng Tam Quan, Lầu Cấm và toàn bộ quần thể Nhà Lớn',
    noteEn: 'Completion of the Triple Gate, Forbidden Pavilion, and Nhà Lớn complex',
  },
];

const PETALS = [1, 2, 3, 4, 5, 6, 7, 8];

const SceneNhaLon = memo(function SceneNhaLon({
  active,
  isEn = false,
  calmMode = false,
  stageIdx,
  isLit = false,
  autoIncenseKey = 0,
  windRef = null,
  acousticPulseKey = 0,
  onHallTap,
  onGateTap,
  onCenserTap,
  onBlossomTap,
  onVillagersTap,
}) {
  const [incenseLit, setIncenseLit] = useState(false);
  const [petalBurst, setPetalBurst] = useState(0);
  const incenseTimerRef = useRef(0);
  const smokeRibbonRef = useRef(null);
  const acousticKickRef = useRef(0);
  const smokeTurbRef = useRef(null);
  const smokeDispRef = useRef(null);
  const smokeBlurRef = useRef(null);
  const smokeCoreRef = useRef(null);
  const smokeSoftRef = useRef(null);
  const smokeAccentRef = useRef(null);
  const smokeHeadRef = useRef(null);
  const smokeHeadTrailRef = useRef(null);

  useEffect(() => {
    if (!incenseLit) return undefined;
    if (calmMode) {
      if (smokeCoreRef.current) {
        smokeCoreRef.current.style.strokeDashoffset = '0';
        smokeCoreRef.current.style.opacity = '0.52';
      }
      if (smokeSoftRef.current) {
        smokeSoftRef.current.style.strokeDashoffset = '0';
        smokeSoftRef.current.style.opacity = '0.24';
      }
      if (smokeAccentRef.current) {
        smokeAccentRef.current.style.strokeDashoffset = '0';
        smokeAccentRef.current.style.opacity = '0.48';
      }
      return undefined;
    }

    let rafId = 0;
    const start = performance.now();
    const totalMs = 6400;
    const pathEl = smokeCoreRef.current;
    const totalLen = pathEl && typeof pathEl.getTotalLength === 'function' ? pathEl.getTotalLength() : 0;

    const tick = (now) => {
      const elapsed = now - start;
      const p = Math.min(1, elapsed / totalMs);
      const t = elapsed * 0.0014;

      // 1. Một nét khói duy nhất bốc lên chữ S -> uốn viết liền chữ "Bình an" -> kéo đuôi khói tan sang phải
      const u = Math.min(1, p / 0.58);
      const smoothU = u * u * (3 - 2 * u);
      const tailFade = p <= 0.74 ? 0 : (p - 0.74) / 0.26;
      const dashOffset = p <= 0.58 ? 100 * (1 - smoothU) : -18 * tailFade;
      const baseOp = p < 0.08 ? p / 0.08 : p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;

      if (smokeCoreRef.current) {
        smokeCoreRef.current.style.strokeDashoffset = dashOffset.toFixed(2);
        smokeCoreRef.current.style.opacity = (baseOp * 0.62).toFixed(3);
      }
      if (smokeSoftRef.current) {
        smokeSoftRef.current.style.strokeDashoffset = dashOffset.toFixed(2);
        smokeSoftRef.current.style.opacity = (baseOp * 0.3).toFixed(3);
      }
      if (smokeAccentRef.current) {
        const accU = Math.max(0, Math.min(1, (p - 0.3) / 0.09));
        smokeAccentRef.current.style.strokeDashoffset = (100 * (1 - accU)).toFixed(2);
        smokeAccentRef.current.style.opacity = (accU * baseOp * 0.58).toFixed(3);
      }

      // 2. Đầu khói sương mềm dẫn đường (Leading Smoke Puff) khóa khít tọa độ ngọn khói
      if (pathEl && totalLen > 0 && smokeHeadRef.current && smokeHeadTrailRef.current) {
        const headDist = totalLen * smoothU;
        const pt = pathEl.getPointAtLength(headDist);
        const ptPrev = pathEl.getPointAtLength(Math.max(0, headDist - 24));
        const headVis = u < 0.08 ? u / 0.08 : u > 0.84 ? Math.max(0, (1 - u) / 0.16) : 1;
        const puffScale = 0.9 + Math.sin(t * 2.0) * 0.16 + (1 - u) * 0.3;

        smokeHeadRef.current.setAttribute('cx', pt.x.toFixed(1));
        smokeHeadRef.current.setAttribute('cy', pt.y.toFixed(1));
        smokeHeadRef.current.setAttribute('r', (12 * puffScale).toFixed(1));
        smokeHeadRef.current.style.opacity = (headVis * 0.44).toFixed(3);

        smokeHeadTrailRef.current.setAttribute('cx', ptPrev.x.toFixed(1));
        smokeHeadTrailRef.current.setAttribute('cy', ptPrev.y.toFixed(1));
        smokeHeadTrailRef.current.setAttribute('r', (17 * puffScale).toFixed(1));
        smokeHeadTrailRef.current.style.opacity = (headVis * 0.26).toFixed(3);
      }

      // 3. Hiện nét gọn thanh thoát ở pha đầu (p <= 0.58) -> vỡ tơi Perlin Noise tan vào mây ở pha cuối (p > 0.58)
      if (smokeTurbRef.current) {
        const bfX = (0.014 + Math.sin(t) * 0.003 + p * 0.009).toFixed(4);
        const bfY = (0.028 + Math.cos(t * 0.8) * 0.006 + p * 0.015).toFixed(4);
        smokeTurbRef.current.setAttribute('baseFrequency', `${bfX} ${bfY}`);
      }
      if (smokeDispRef.current) {
        const dissolve = p <= 0.58 ? 0 : Math.pow((p - 0.58) / 0.42, 1.45);
        const windAmt = Math.abs(windRef?.current || 0);
        acousticKickRef.current *= 0.92;
        const scale = 0.65 + Math.sin(t * 1.2) * 0.35 + dissolve * 44 + windAmt * 12 + acousticKickRef.current * 9;
        smokeDispRef.current.setAttribute('scale', scale.toFixed(2));
      }
      if (smokeRibbonRef.current) {
        const w = windRef?.current || 0;
        smokeRibbonRef.current.style.transform = `skewX(${(-w * 11).toFixed(2)}deg) translateX(${(w * 24).toFixed(1)}px)`;
      }
      if (smokeBlurRef.current) {
        const dissolve = p <= 0.6 ? 0 : Math.pow((p - 0.6) / 0.4, 1.35);
        const blur = 0.35 + dissolve * 4.6;
        smokeBlurRef.current.setAttribute('stdDeviation', blur.toFixed(2));
      }

      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [incenseLit, calmMode]);

  useEffect(() => {
    if (!active || stageIdx < 1) {
      setIncenseLit(false);
      setPetalBurst(0);
      if (incenseTimerRef.current) {
        window.clearTimeout(incenseTimerRef.current);
        incenseTimerRef.current = 0;
      }
    }
    return () => {
      if (incenseTimerRef.current) {
        window.clearTimeout(incenseTimerRef.current);
        incenseTimerRef.current = 0;
      }
    };
  }, [active, stageIdx]);

  useEffect(() => {
    if (!acousticPulseKey) return;
    acousticKickRef.current = 1;
  }, [acousticPulseKey]);

  useEffect(() => {
    if (!autoIncenseKey || !active || stageIdx < 1) return undefined;
    setIncenseLit(true);
    if (incenseTimerRef.current) window.clearTimeout(incenseTimerRef.current);
    incenseTimerRef.current = window.setTimeout(() => {
      incenseTimerRef.current = 0;
      setIncenseLit(false);
    }, 6500);
    return undefined;
  }, [autoIncenseKey, active, stageIdx]);

  const handleCenserClick = (e) => {
    e.stopPropagation();
    setIncenseLit(true);
    setPetalBurst((k) => k + 1);
    if (incenseTimerRef.current) window.clearTimeout(incenseTimerRef.current);
    incenseTimerRef.current = window.setTimeout(() => {
      incenseTimerRef.current = 0;
      setIncenseLit(false);
    }, 6500);
    if (typeof onCenserTap === 'function') onCenserTap(e);
  };

  const handleBlossomClick = (e) => {
    e.stopPropagation();
    setPetalBurst((k) => k + 1);
    if (typeof onBlossomTap === 'function') onBlossomTap(e);
  };
  return (
    <div
      className={`pt-s4-world${active ? ' is-active' : ''}${isLit ? ' is-lit' : ''}${incenseLit ? ' is-grand-lit' : ''}`}
      data-s4-stage={stageIdx}
      aria-hidden={!active}
    >
      <div className="pt-s4-foothill" aria-hidden="true">
        <img className="pt-s4-foothill-img" src={`${ASSET_BASE}/c3-mountain-foothill.webp?v=2`} alt="" decoding="async" />
        <span className="pt-s4-night-halo" />
      </div>

      {/* Authentic highland sanctuary grove: fine-scale areca palms & frangipani (folds up with 1929 complex!) */}
      <div className={`pt-s4-back-woods pt-s4-back-woods--temple${stageIdx >= 1 ? ' is-built' : ''}`} aria-hidden="true">
        <img className="pt-s4-temple-flora" src={`${ASSET_BASE}/c4-temple-flora-backdrop.webp?v=3`} alt="" decoding="async" />
      </div>

      {/* Lớp Lầu Cấm 2 tầng & hàng dừa phía sau — hiện lên cùng mốc 1929 hoàn thiện quần thể */}
      <div className={`pt-s4-pavilions${stageIdx >= 1 ? ' is-built' : ''}`} aria-hidden="true">
        <span className="pt-s4-aux-glow pt-s4-aux-glow--pav-l" />
        <img
          className="pt-s4-pav pt-s4-pav--left"
          src={`${ASSET_BASE}/c4-lau-cam-left.webp?v=2`}
          alt=""
          decoding="async"
        />
        <img
          className="pt-s4-pav pt-s4-pav--right"
          src={`${ASSET_BASE}/c4-lau-cam-right.webp?v=3`}
          alt=""
          decoding="async"
        />
      </div>

      {/* Lớp Dãy Nhà Hội / Nhà Khách hai cánh kèm cây hoa sứ trắng cổ thụ */}
      <div className={`pt-s4-side-halls${stageIdx >= 1 ? ' is-built' : ''}`}>
        <span className="pt-s4-aux-glow pt-s4-aux-glow--side-l" aria-hidden="true" />
        <span className="pt-s4-aux-glow pt-s4-aux-glow--side-r" aria-hidden="true" />
        <img
          className="pt-s4-side pt-s4-side--left"
          src={`${ASSET_BASE}/c4-hall-left.webp?v=2`}
          alt=""
          aria-hidden="true"
          decoding="async"
        />
        <button
          type="button"
          className="pt-s4-blossom-hit"
          data-cursor="touch"
          tabIndex={active && stageIdx >= 1 ? 0 : -1}
          aria-label={isEn ? 'White frangipani tree — tap for falling blossoms' : 'Cây hoa sứ trắng bên Nhà Hội — chạm để hoa rơi'}
          onClick={handleBlossomClick}
        />
        {petalBurst > 0 && (
          <div key={`petals-${petalBurst}`} className="pt-s4-petals" aria-hidden="true">
            {PETALS.map((id) => (
              <span key={id} className={`pt-s4-petal pt-s4-petal--${id}`} />
            ))}
          </div>
        )}
        <img
          className="pt-s4-side pt-s4-side--right"
          src={`${ASSET_BASE}/c4-hall-right.webp?v=2`}
          alt=""
          aria-hidden="true"
          decoding="async"
        />
      </div>

      {/* Natural inter-plane sanctuary atmosphere & warm oil-lamp haze between side halls and main hall */}
      <div className="pt-s4-sanctuary-haze" aria-hidden="true" />

      <div className="pt-s4-ground-plane" aria-hidden="true">
        <img className="pt-s4-garden-strip" src={`${ASSET_BASE}/c3-shore-meadow.webp?v=4`} alt="" decoding="async" />
        <img className="pt-s4-village-road" src={`${ASSET_BASE}/c4-village-road.webp?v=5`} alt="" decoding="async" />
        <span className="pt-s4-gate-spill" aria-hidden="true" />
        <span className="pt-s4-courtyard-reflection" aria-hidden="true" />
      </div>

      <div className="pt-s4-hall-plane">
        <div
          className="pt-s4-nha-thanh"
          data-cursor="touch"
          role="button"
          tabIndex={active ? 0 : -1}
          aria-label={isEn ? 'Long Sơn Sanctuary 1910 — tap for warm lantern glow & note' : 'Nhà Thánh Long Sơn 1910 — chạm để thắp ánh sáng ấm'}
          onClick={onHallTap}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (typeof onHallTap === 'function') onHallTap(e);
            }
          }}
        >
          <span className="pt-s4-ground-shadow pt-s4-ground-shadow--hall" aria-hidden="true" />
          <span className="pt-s4-hall-glow" aria-hidden="true" />
          <img src={`${ASSET_BASE}/c3-nha-thanh-1910.webp`} alt="Nhà Thánh Long Sơn 1910" decoding="async" />
          <div className="pt-s4-eaves-lanterns" aria-hidden="true">
            <span className="pt-s4-lantern pt-s4-lantern--1" />
            <span className="pt-s4-lantern pt-s4-lantern--2" />
            <span className="pt-s4-lantern pt-s4-lantern--3" />
            <span className="pt-s4-lantern pt-s4-lantern--4" />
          </div>
          {/* Câu liễn đỏ giấy truyền thống dán trên cột chính Nhà Thánh dịp Lễ Vía Ông & Tết */}
          <div className={`pt-s4-couplets${stageIdx >= 1 ? ' is-built' : ''}`} aria-hidden="true">
            <span className="pt-s4-couplet pt-s4-couplet--l" />
            <span className="pt-s4-couplet pt-s4-couplet--r" />
          </div>
        </div>

        {/* Lư hương đồng cổ & chậu hoa sứ giữa sân trong — chạm để thắp nén nhang bình an */}
        <div
          className={`pt-s4-censer pt-s4-censer-hit${stageIdx >= 1 ? ' is-built' : ''}${incenseLit ? ' is-lit-incense' : ''}`}
          data-cursor="touch"
          role="button"
          tabIndex={active && stageIdx >= 1 ? 0 : -1}
          aria-label={isEn ? 'Ancient bronze censer — tap to light incense for peace' : 'Lư hương cổ Nhà Lớn — chạm để thắp nén nhang bình an'}
          onClick={handleCenserClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleCenserClick(e);
            }
          }}
        >
          <span className="pt-s4-censer-halo" aria-hidden="true" />
          <span className="pt-s4-incense-sticks" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <div className="pt-s4-incense" aria-hidden="true">
            <span className="pt-s4-incense__wisp pt-s4-incense__wisp--1" />
            <span className="pt-s4-incense__wisp pt-s4-incense__wisp--2" />
            <span className="pt-s4-incense__wisp pt-s4-incense__wisp--3" />
          </div>
          {incenseLit && (
            <div ref={smokeRibbonRef} className="pt-s4-smoke-ribbon" aria-hidden="true">
              <svg className="pt-s4-smoke-svg" viewBox="0 0 440 260" fill="none">
                <defs>
                  <linearGradient id="ptSmokeGradDay" x1="0%" y1="96%" x2="100%" y2="8%">
                    <stop offset="0%" stopColor="#7a6652" stopOpacity="0.22" />
                    <stop offset="28%" stopColor="#6a5642" stopOpacity="0.68" />
                    <stop offset="76%" stopColor="#786450" stopOpacity="0.54" />
                    <stop offset="100%" stopColor="#9a8874" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="ptSmokeGradNight" x1="0%" y1="96%" x2="100%" y2="8%">
                    <stop offset="0%" stopColor="#ffe7ba" stopOpacity="0.22" />
                    <stop offset="28%" stopColor="#fff4d8" stopOpacity="0.74" />
                    <stop offset="76%" stopColor="#f5e6c8" stopOpacity="0.58" />
                    <stop offset="100%" stopColor="#e8dec8" stopOpacity="0" />
                  </linearGradient>
                  {/* Bộ lọc khói mờ ảo Perlin Noise: tơi mềm khi bốc lên -> dịu mờ viết liền chữ -> vỡ tơi tan vào mây */}
                  <filter id="ptSmokeFluid" x="-25%" y="-35%" width="150%" height="175%">
                    <feTurbulence
                      ref={smokeTurbRef}
                      type="fractalNoise"
                      baseFrequency="0.015 0.03"
                      numOctaves="3"
                      seed="7"
                      result="noise"
                    />
                    <feGaussianBlur in="noise" stdDeviation="2.0" result="softNoise" />
                    <feDisplacementMap
                      ref={smokeDispRef}
                      in="SourceGraphic"
                      in2="softNoise"
                      scale="4.6"
                      xChannelSelector="R"
                      yChannelSelector="G"
                      result="warped"
                    />
                    <feGaussianBlur ref={smokeBlurRef} in="warped" stdDeviation="1.25" />
                  </filter>
                  <filter id="ptSmokeHalo" x="-30%" y="-40%" width="160%" height="180%">
                    <feGaussianBlur stdDeviation="6.8" />
                  </filter>
                </defs>
                {/* Lớp sương khói bồng bềnh ôm quanh nét chữ khói */}
                <path
                  ref={smokeSoftRef}
                  className="pt-s4-smoke-trail pt-s4-smoke-trail--soft"
                  pathLength="100"
                  filter="url(#ptSmokeHalo)"
                  d="M 28 248 C 66 212, 70 176, 32 150 C -2 126, 4 66, 52 40 C 80 24, 110 22, 128 30 C 124 44, 121 56, 118 66 C 120 50, 124 32, 134 27 C 148 22, 154 34, 142 43 C 135 47, 128 47, 134 47 C 150 47, 156 60, 140 66 C 130 69, 124 66, 130 64 C 142 62, 152 62, 160 52 C 162 48, 160 58, 162 64 C 164 67, 170 64, 176 52 C 178 48, 176 58, 176 65 C 178 52, 188 46, 192 53 C 194 58, 192 64, 196 65 C 200 66, 206 58, 212 42 C 218 28, 224 26, 222 36 C 219 46, 213 56, 210 65 C 214 52, 224 46, 228 54 C 230 59, 228 65, 234 65 C 242 65, 252 60, 264 52 C 272 46, 282 46, 282 52 C 280 46, 268 48, 266 57 C 264 65, 274 67, 280 60 C 283 56, 284 52, 282 58 C 281 64, 285 66, 292 62 C 296 59, 300 54, 304 50 C 305 54, 304 60, 303 65 C 306 52, 316 46, 320 53 C 322 58, 320 64, 326 65 C 342 66, 362 56, 386 52 C 406 49, 420 45, 434 38"
                />
                {/* Sợi khói chính nối liền 1 nét mờ ảo: chữ S -> viết liền "Bình an" -> đuôi khói tan sang phải */}
                <g filter={calmMode ? undefined : 'url(#ptSmokeFluid)'}>
                  <path
                    ref={smokeCoreRef}
                    className="pt-s4-smoke-trail pt-s4-smoke-trail--core"
                    pathLength="100"
                    d="M 28 248 C 66 212, 70 176, 32 150 C -2 126, 4 66, 52 40 C 80 24, 110 22, 128 30 C 124 44, 121 56, 118 66 C 120 50, 124 32, 134 27 C 148 22, 154 34, 142 43 C 135 47, 128 47, 134 47 C 150 47, 156 60, 140 66 C 130 69, 124 66, 130 64 C 142 62, 152 62, 160 52 C 162 48, 160 58, 162 64 C 164 67, 170 64, 176 52 C 178 48, 176 58, 176 65 C 178 52, 188 46, 192 53 C 194 58, 192 64, 196 65 C 200 66, 206 58, 212 42 C 218 28, 224 26, 222 36 C 219 46, 213 56, 210 65 C 214 52, 224 46, 228 54 C 230 59, 228 65, 234 65 C 242 65, 252 60, 264 52 C 272 46, 282 46, 282 52 C 280 46, 268 48, 266 57 C 264 65, 274 67, 280 60 C 283 56, 284 52, 282 58 C 281 64, 285 66, 292 62 C 296 59, 300 54, 304 50 C 305 54, 304 60, 303 65 C 306 52, 316 46, 320 53 C 322 58, 320 64, 326 65 C 342 66, 362 56, 386 52 C 406 49, 420 45, 434 38"
                  />
                  <path
                    ref={smokeAccentRef}
                    className="pt-s4-smoke-accent"
                    pathLength="100"
                    d="M 164 41.5 L 165.5 41 M 157 31.5 C 161 34.5, 164 36.5, 167 38.5"
                  />
                  {!calmMode && (
                    <>
                      <circle ref={smokeHeadTrailRef} className="pt-s4-smoke-puff" cx="28" cy="248" r="16" filter="url(#ptSmokeHalo)" />
                      <circle ref={smokeHeadRef} className="pt-s4-smoke-puff" cx="28" cy="248" r="11" filter="url(#ptSmokeHalo)" />
                    </>
                  )}
                </g>
              </svg>
            </div>
          )}
          <img src={`${ASSET_BASE}/c4-censer.webp?v=2`} alt="" decoding="async" />
        </div>
      </div>

      <div className="pt-s4-gate-plane">
        <div className={`pt-s4-wall-line${stageIdx >= 1 ? ' is-built' : ''}`} aria-hidden="true">
          <span className="pt-s4-wall-seg pt-s4-wall-seg--l" />
          <span className="pt-s4-wall-seg pt-s4-wall-seg--r" />
        </div>
        <div
          className={`pt-s4-tam-quan${stageIdx >= 1 ? ' is-built' : ''}`}
          data-cursor={stageIdx >= 1 ? 'touch' : undefined}
          role={stageIdx >= 1 ? 'button' : undefined}
          tabIndex={active && stageIdx >= 1 ? 0 : -1}
          aria-label={isEn ? 'Tam Quan Triple Gate 1929 — tap to sound the communal drum' : 'Cổng Tam Quan Nhà Lớn 1929 — chạm để điểm tiếng trống cái Nhà Lớn'}
          onClick={(e) => {
            if (stageIdx < 1) return;
            e.stopPropagation();
            if (typeof onGateTap === 'function') onGateTap(e);
          }}
          onKeyDown={(e) => {
            if (stageIdx < 1) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (typeof onGateTap === 'function') onGateTap(e);
            }
          }}
        >
          <span className="pt-s4-ground-shadow pt-s4-ground-shadow--gate" aria-hidden="true" />
          <span className="pt-s4-gate-glow" aria-hidden="true" />
          <img src={`${ASSET_BASE}/c3-tam-quan-1929.webp`} alt="Cổng Tam Quan Nhà Lớn Long Sơn 1929" decoding="async" />
          <div className="pt-s4-gate-lanterns" aria-hidden="true">
            <span className="pt-s4-lantern pt-s4-lantern--gl" />
            <span className="pt-s4-lantern pt-s4-lantern--gr" />
          </div>
        </div>
        {acousticPulseKey > 0 && !calmMode && (
          <svg key={`ring-${acousticPulseKey}`} className="pt-s4-sound-rings" viewBox="0 0 240 240" fill="none" aria-hidden="true">
            <circle className="pt-s4-sound-ring pt-s4-sound-ring--1" cx="120" cy="120" r="34" />
            <circle className="pt-s4-sound-ring pt-s4-sound-ring--2" cx="120" cy="120" r="34" />
          </svg>
        )}

        {/* Cư dân Long Sơn mặc áo bà ba đen, tóc búi tó, đi chân đất tiến về Cổng Tam Quan (1929) */}
        <div
          className={`pt-s4-villagers${stageIdx >= 1 ? ' is-built' : ''}`}
          data-cursor="touch"
          role="button"
          tabIndex={active && stageIdx >= 1 ? 0 : -1}
          aria-label={isEn ? 'Long Sơn villagers in black áo bà ba, barefoot — tap to learn about the Way of Ông Trần' : 'Cư dân Long Sơn áo bà ba đen, tóc búi tó, đi chân đất — chạm để tìm hiểu nếp sống Đạo Ông Trần'}
          onClick={(e) => {
            e.stopPropagation();
            if (typeof onVillagersTap === 'function') onVillagersTap(e);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (typeof onVillagersTap === 'function') onVillagersTap(e);
            }
          }}
        >
          <span className="pt-s4-villagers__shadow" aria-hidden="true" />
          <img src={`${ASSET_BASE}/c4-villagers-ao-ba-ba.webp`} alt="Cư dân Long Sơn mặc áo bà ba đen đi chân đất" decoding="async" />
        </div>
      </div>

      {/* Dải bờ cỏ giấy xé xếp lớp tiền cảnh (trượt nhanh -28px đồng bộ nhịp Parallax Cảnh 02–03) */}
      <div className="pt-s4-fg-rim" aria-hidden="true">
        <img className="pt-s4-fg-rim__strip" src={`${ASSET_BASE}/c3-shore-meadow.webp?v=4`} alt="" decoding="async" />
        <img className="pt-s4-road-prop pt-s4-road-prop--rock-l" src={`${ASSET_BASE}/c1-rocks.webp`} alt="" decoding="async" />
        <img className="pt-s4-road-prop pt-s4-road-prop--rock-r" src={`${ASSET_BASE}/c1-rocks.webp`} alt="" decoding="async" />
        <img className="pt-s4-road-prop pt-s4-road-prop--reed-r" src={`${ASSET_BASE}/c1-reeds-mid-r.webp`} alt="" decoding="async" />
      </div>

      <div className="pt-s4-fg-plane" aria-hidden="true">
        <div className="pt-s4-fg-left">
          <img src={`${ASSET_BASE}/c1-fg-tree-left.webp`} alt="" decoding="async" />
        </div>
        <div className="pt-s4-fg-right">
          <img src={`${ASSET_BASE}/c3-bamboo-coconut-fg.webp`} alt="" decoding="async" />
        </div>
      </div>
    </div>
  );
});

export default SceneNhaLon;
