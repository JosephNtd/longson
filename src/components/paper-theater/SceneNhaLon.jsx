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
      <div className="pt-s4-back-woods" aria-hidden="true">
        <img className="pt-s4-tree pt-s4-tree--l" src={`${ASSET_BASE}/c1-mangrove-b.webp`} alt="" decoding="async" />
        <img className="pt-s4-tree pt-s4-tree--r" src={`${ASSET_BASE}/c1-mangrove-a.webp`} alt="" decoding="async" />
      </div>

      <div className="pt-s4-ground-plane" aria-hidden="true">
        <span className="pt-s4-courtyard-reflection" aria-hidden="true" />
        <img className="pt-s4-courtyard-img" src={`${ASSET_BASE}/c4-courtyard-ground.webp`} alt="" decoding="async" />
      </div>

      <div className="pt-s4-hall-plane">
        <div
          className="pt-s4-nha-thanh"
          data-cursor="touch"
          role="button"
          tabIndex={active ? 0 : -1}
          aria-label="Nhà Thánh Long Sơn 1910 — chạm để nghe âm thanh gỗ cổ"
          onClick={onHallTap}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (typeof onHallTap === 'function') onHallTap(e);
            }
          }}
        >
          <div className="pt-s4-incense" aria-hidden="true">
            <span className="pt-s4-incense__wisp pt-s4-incense__wisp--1" />
            <span className="pt-s4-incense__wisp pt-s4-incense__wisp--2" />
          </div>
          <span className="pt-s4-hall-glow" aria-hidden="true" />
          <img src={`${ASSET_BASE}/c3-nha-thanh-1910.webp`} alt="Nhà Thánh Long Sơn 1910" decoding="async" />
        </div>
      </div>

      <div className="pt-s4-gate-plane">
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
