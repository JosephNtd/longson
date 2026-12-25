import { memo } from 'react';
import { ASSET_BASE } from './constants';

export const NHALON_STAGES = [
  { id: 0, year: '1910', note: 'Khởi công Nhà Thánh — chính điện đầu tiên dưới chân núi Nứa' },
  { id: 1, year: '1929', note: 'Hoàn thiện Cổng Tam Quan, Lầu Cấm và toàn bộ quần thể Nhà Lớn' },
];

const SceneNhaLon = memo(function SceneNhaLon({
  active,
  stageIdx,
  isLit = false,
  onHallTap,
}) {
  return (
    <div
      className={`pt-s4-world${active ? ' is-active' : ''}${isLit ? ' is-lit' : ''}`}
      data-s4-stage={stageIdx}
      aria-hidden={!active}
    >
      <div className="pt-s4-foothill" aria-hidden="true">
        <img className="pt-s4-foothill-img" src={`${ASSET_BASE}/c3-mountain-foothill.webp?v=2`} alt="" decoding="async" />
      </div>

      <div className="pt-s4-back-woods" aria-hidden="true">
        <img className="pt-s4-tree pt-s4-tree--l" src={`${ASSET_BASE}/c1-mangrove-b.webp`} alt="" decoding="async" />
        <img className="pt-s4-tree pt-s4-tree--mid-r" src={`${ASSET_BASE}/c1-mangrove-b.webp`} alt="" decoding="async" />
        <img className="pt-s4-tree pt-s4-tree--r" src={`${ASSET_BASE}/c1-mangrove-a.webp`} alt="" decoding="async" />
      </div>

      {/* Lớp Lầu Cấm 2 tầng & hàng dừa phía sau — hiện lên cùng mốc 1929 hoàn thiện quần thể */}
      <div className={`pt-s4-pavilions${stageIdx >= 1 ? ' is-built' : ''}`} aria-hidden="true">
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
      <div className={`pt-s4-side-halls${stageIdx >= 1 ? ' is-built' : ''}`} aria-hidden="true">
        <img
          className="pt-s4-side pt-s4-side--left"
          src={`${ASSET_BASE}/c4-hall-left.webp?v=2`}
          alt=""
          decoding="async"
        />
        <img
          className="pt-s4-side pt-s4-side--right"
          src={`${ASSET_BASE}/c4-hall-right.webp?v=2`}
          alt=""
          decoding="async"
        />
      </div>

      <div className="pt-s4-ground-plane" aria-hidden="true">
        <img className="pt-s4-garden-strip" src={`${ASSET_BASE}/c3-shore-meadow.webp?v=4`} alt="" decoding="async" />
        <img className="pt-s4-village-road" src={`${ASSET_BASE}/c4-village-road.webp?v=5`} alt="" decoding="async" />
        <span className="pt-s4-courtyard-reflection" aria-hidden="true" />
      </div>

      <div className="pt-s4-hall-plane">
        <div
          className="pt-s4-nha-thanh"
          data-cursor="touch"
          role="button"
          tabIndex={active ? 0 : -1}
          aria-label="Nhà Thánh Long Sơn 1910 — chạm để thắp ánh sáng ấm"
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
        </div>

        {/* Lư hương đồng cổ & chậu hoa sứ giữa sân trong — làn khói hương mỏng bay lên */}
        <div className={`pt-s4-censer${stageIdx >= 1 ? ' is-built' : ''}`} aria-hidden="true">
          <div className="pt-s4-incense">
            <span className="pt-s4-incense__wisp pt-s4-incense__wisp--1" />
            <span className="pt-s4-incense__wisp pt-s4-incense__wisp--2" />
          </div>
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
          data-cursor="touch"
          role="button"
          tabIndex={active && stageIdx >= 1 ? 0 : -1}
          aria-label="Cổng Tam Quan Nhà Lớn Long Sơn 1929"
          onClick={onHallTap}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (typeof onHallTap === 'function') onHallTap(e);
            }
          }}
        >
          <span className="pt-s4-ground-shadow pt-s4-ground-shadow--gate" aria-hidden="true" />
          <span className="pt-s4-gate-glow" aria-hidden="true" />
          <img src={`${ASSET_BASE}/c3-tam-quan-1929.webp`} alt="Cổng Tam Quan Nhà Lớn Long Sơn 1929" decoding="async" />
        </div>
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
