import { memo } from 'react';
import {
  CARTO_LANDMARKS,
  GO_GANG_ISLAND_PATHS,
  LONG_SON_ISLAND_PATHS,
  SURROUNDING_BANK_PATHS,
  WATER_RIPPLE_INNER_PATHS,
  WATER_RIPPLE_OUTER_PATHS,
} from './longSonCartographyData';

// 4 ghim số tương tác đặt thoáng, hoàn toàn không chạm chữ, nét đường hay bờ đảo
const STAT_PINS = [
  { idx: 0, num: '01', x: 138, y: 124 },
  { idx: 1, num: '02', x: 196, y: 122 },
  { idx: 2, num: '03', x: 320, y: 60 },
  { idx: 3, num: '04', x: 330, y: 160 },
];

const LongSonCartographyPlate = memo(function LongSonCartographyPlate({
  activeStat = null,
  onSelectStat,
  onOpenMap,
  isEn = false,
}) {
  const isAreaActive = activeStat === 0;
  const isPeakActive = activeStat === 1;
  const isRiverActive = activeStat === 2;
  const isRouteActive = activeStat === 3;

  return (
    <figure className="ch1-carto-plate ch1-p2-reveal">
      <div className="ch1-carto-plate__bar">
        <span className="ch1-carto-plate__tag">
          {isEn ? 'Long Sơn & Gò Găng Estuary' : 'Sơ đồ sông nước Long Sơn – Gò Găng'}
        </span>
        {onOpenMap && (
          <button
            type="button"
            className="ch1-carto-plate__map-btn"
            onClick={onOpenMap}
          >
            {isEn ? 'Open 3D Map' : 'Xem bản đồ 3D'}
          </button>
        )}
      </div>

      <div
        className={`ch1-carto-frame ${activeStat !== null ? `has-focus is-focus-${activeStat}` : ''}`}
        onPointerLeave={() => onSelectStat?.(null)}
      >
        <svg
          className="ch1-carto-svg"
          viewBox="-10 -10 524 334"
          fill="none"
          role="img"
          aria-label={
            isEn
              ? 'Estuary map of Long Son and Go Gang islands surrounded by Cha Va, Rang, and Dinh rivers'
              : 'Bản đồ hai đảo Long Sơn và Gò Găng giữa sông Chà Và, sông Rạng, sông Dinh và vịnh Gành Rái'
          }
        >
          <defs>
            <pattern id="ch1MangroveStipple" width="9" height="9" patternUnits="userSpaceOnUse">
              <circle cx="2.5" cy="3" r="0.58" fill="rgba(78, 104, 82, 0.25)" />
              <circle cx="6.5" cy="6.5" r="0.5" fill="rgba(78, 104, 82, 0.18)" />
            </pattern>
            <radialGradient id="ch1EstuaryWash" cx="54%" cy="54%" r="58%">
              <stop offset="0%" stopColor="#94B2AA" stopOpacity="0.24" />
              <stop offset="68%" stopColor="#B6C7C0" stopOpacity="0.13" />
              <stop offset="100%" stopColor="#F9F5EC" stopOpacity="0" />
            </radialGradient>
            <marker
              id="ch1RiverArrow"
              viewBox="0 0 8 8"
              refX="6"
              refY="4"
              markerWidth="5"
              markerHeight="5"
              orient="auto"
            >
              <path d="M 1 1.5 L 6.5 4 L 1 6.5" fill="none" stroke="#24635B" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </marker>
          </defs>

          {/* Lớp màu nước cửa sông dịu nhẹ tan vào nền giấy */}
          <rect
            x="-10"
            y="-10"
            width="524"
            height="334"
            fill="url(#ch1EstuaryWash)"
            className={`ch1-carto-water-wash ${isRiverActive ? 'is-lit' : ''}`}
          />

          {/* Đường gợn nước mảnh ven bờ */}
          <g className={`ch1-carto-ripples ${isRiverActive ? 'is-lit' : ''}`}>
            {WATER_RIPPLE_OUTER_PATHS.map((d, i) => (
              <path key={`ro-${i}`} d={d} className="ch1-carto-ripple-outer" />
            ))}
            {WATER_RIPPLE_INNER_PATHS.map((d, i) => (
              <path key={`ri-${i}`} d={d} className="ch1-carto-ripple-inner" />
            ))}
          </g>

          {/* Bờ đất liền lân cận */}
          <g className="ch1-carto-mainland">
            {SURROUNDING_BANK_PATHS.map((d, i) => (
              <path key={`ml-${i}`} d={d} />
            ))}
          </g>

          {/* Đảo Gò Găng */}
          <g
            className={`ch1-carto-island ch1-carto-gogang ${isAreaActive ? 'is-lit' : ''}`}
            onPointerEnter={() => onSelectStat?.(0)}
          >
            {GO_GANG_ISLAND_PATHS.map((d, i) => (
              <path key={`gg-${i}`} d={d} />
            ))}
          </g>

          {/* Đảo chính Long Sơn */}
          <g
            className={`ch1-carto-island ch1-carto-longson ${isAreaActive ? 'is-lit' : ''}`}
            onPointerEnter={() => onSelectStat?.(0)}
          >
            {LONG_SON_ISLAND_PATHS.map((d, i) => (
              <path key={`ls-${i}`} d={d} />
            ))}
            {LONG_SON_ISLAND_PATHS.map((d, i) => (
              <path key={`ls-tex-${i}`} d={d} fill="url(#ch1MangroveStipple)" stroke="none" />
            ))}
          </g>

          {/* Đường đồng mức hữu cơ của quần thể Núi Nứa (ôm đúng trục Tây Nam – Đông Bắc từ Hố Rồng 120m tới Đỉnh Bà Trao 138m) */}
          <g
            className={`ch1-carto-topo ${isPeakActive ? 'is-lit' : ''}`}
            onPointerEnter={() => onSelectStat?.(1)}
          >
            <path
              d="M 167 156 C 165 144, 178 134, 196 131 C 213 128, 231 134, 232 145 C 233 156, 217 166, 196 167 C 178 168, 169 164, 167 156 Z"
              strokeWidth="0.65"
              opacity="0.52"
            />
            <path
              d="M 178 153 C 177 145, 187 137, 200 135 C 213 133, 223 138, 223 146 C 223 154, 212 160, 198 161 C 185 161, 179 158, 178 153 Z"
              strokeWidth="0.78"
              opacity="0.7"
            />
            <path
              d="M 196 146 C 196 141, 203 138, 210 139 C 216 140, 219 144, 217 149 C 215 153, 207 154, 201 152 C 197 151, 196 149, 196 146 Z"
              strokeWidth="0.92"
              opacity="0.88"
            />
          </g>

          {/* Ba nhánh sông chảy đúng giữa lòng luồng nước (không cắt qua bờ đảo) */}
          <g className={`ch1-carto-currents ${isRiverActive ? 'is-lit' : ''}`}>
            {/* Sông Rạng (lòng sông phía Bắc) */}
            <path
              d="M 192 22 C 232 24, 274 34, 306 54"
              pathLength="100"
              markerEnd={isRiverActive ? 'url(#ch1RiverArrow)' : undefined}
            />
            {/* Sông Chà Và (uốn gọn giữa lòng kênh nước, tránh mũi đất Đông Nam Long Sơn) */}
            <path
              d="M 326 70 C 336 94, 336 120, 336 146 C 335 170, 322 194, 294 216"
              pathLength="100"
              markerEnd={isRiverActive ? 'url(#ch1RiverArrow)' : undefined}
            />
            {/* Sông Dinh (lòng sông phía Đông Gò Găng) */}
            <path
              d="M 462 110 C 470 150, 474 196, 466 244 C 462 268, 454 286, 444 300"
              pathLength="100"
              markerEnd={isRiverActive ? 'url(#ch1RiverArrow)' : undefined}
            />
          </g>

          {/* Tuyến đường Trường Sa + ký hiệu cầu chuẩn bản đồ in (mặt cầu liền mạch + mố loe chữ V khít đúng hai bờ sông) */}
          <g className={`ch1-carto-route ${isRouteActive ? 'is-lit' : ''}`}>
            {/* Mặt cầu che nước bên dưới */}
            <rect x="312.2" y="141.4" width="27.2" height="4.0" fill="#FAF6EC" />
            <rect x="454.8" y="194.4" width="12.2" height="3.6" fill="#FAF6EC" />

            <path
              className="ch1-carto-route-bg"
              d="M 480 196.2 L 450.4 196.2 C 424 194, 384 164, 345.3 143.4 L 306.5 143.4 C 282 142, 258 136, 235.8 131.9 C 198 122, 160 88, 126 42"
            />
            <path
              className="ch1-carto-route-active"
              pathLength="100"
              d="M 480 196.2 L 450.4 196.2 C 424 194, 384 164, 345.3 143.4 L 306.5 143.4 C 282 142, 258 136, 235.8 131.9"
            />

            {/* Ký hiệu Cầu Chà Và (gọn khít mặt nước 312.2 → 339.4, có mố cầu loe hai đầu) */}
            <path
              d="M 310.5 139.8 L 312.4 141.3 L 339.2 141.3 L 341.1 139.8"
              className="ch1-carto-bridge-tick"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 310.5 147.0 L 312.4 145.5 L 339.2 145.5 L 341.1 147.0"
              className="ch1-carto-bridge-tick"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Ký hiệu Cầu Gò Găng (gọn khít mặt nước 454.8 → 467.0, có mố cầu loe hai đầu) */}
            <path
              d="M 453.4 192.9 L 455.0 194.3 L 466.8 194.3 L 468.4 192.9"
              className="ch1-carto-bridge-tick"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 453.4 199.5 L 455.0 198.1 L 466.8 198.1 L 468.4 199.5"
              className="ch1-carto-bridge-tick"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Các mốc địa danh thực (đều có viền sáng halo để chữ luôn sắc nét, không đè đường nét) */}
          <g className="ch1-carto-landmarks">
            {/* Đỉnh Bà Trao · Núi Nứa 138m */}
            <g transform={`translate(${CARTO_LANDMARKS.nuiNua.x}, ${CARTO_LANDMARKS.nuiNua.y})`}>
              <polygon points="0,-4.4 -3.2,1.6 3.2,1.6" fill="#9C422B" />
              <text x="-2" y="30" textAnchor="middle" className="ch1-carto-lbl-peak">
                Núi Nứa · 138 m
              </text>
            </g>

            {/* Đỉnh Hố Rồng 120m */}
            <g transform={`translate(${CARTO_LANDMARKS.hoRong.x}, ${CARTO_LANDMARKS.hoRong.y})`}>
              <polygon points="0,-2.8 -2.1,1.1 2.1,1.1" fill="#7A5C43" opacity="0.82" />
            </g>

            {/* Nhà Lớn Long Sơn */}
            <g transform={`translate(${CARTO_LANDMARKS.nhaLon.x}, ${CARTO_LANDMARKS.nhaLon.y})`}>
              <rect x="-1.9" y="-1.9" width="3.8" height="3.8" fill="#3E352B" />
              <text x="6" y="2" className="ch1-carto-lbl-place">Nhà Lớn</text>
            </g>

            {/* Làng bè hàu (chữ đặt thoáng giữa mặt nước vịnh Chà Và) */}
            <g transform={`translate(${CARTO_LANDMARKS.langBe.x}, ${CARTO_LANDMARKS.langBe.y})`}>
              <circle cx="0" cy="0" r="2" fill="#9C422B" />
              <text x="-2" y="13" textAnchor="middle" className="ch1-carto-lbl-place">
                {isEn ? 'Oyster Rafts' : 'Làng bè hàu'}
              </text>
            </g>
          </g>

          {/* Nhãn đảo & sông có nền halo sáng chống đè nét */}
          <text x="142" y="96" textAnchor="middle" className="ch1-carto-lbl-island">
            {isEn ? 'LONG SƠN ISLAND' : 'ĐẢO LONG SƠN'}
          </text>
          <text x="394" y="218" textAnchor="middle" className="ch1-carto-lbl-island is-sub">
            {isEn ? 'GÒ GĂNG' : 'ĐẢO GÒ GĂNG'}
          </text>

          <text
            x="248"
            y="27"
            textAnchor="middle"
            className={`ch1-carto-lbl-water ${isRiverActive ? 'is-lit' : ''}`}
          >
            {isEn ? 'Rạng River' : 'Sông Rạng'}
          </text>
          <text
            x="342"
            y="102"
            textAnchor="middle"
            transform="rotate(64 342 102)"
            className={`ch1-carto-lbl-water ${isRiverActive ? 'is-lit' : ''}`}
          >
            {isEn ? 'Chà Và River' : 'Sông Chà Và'}
          </text>
          <text
            x="476"
            y="168"
            textAnchor="middle"
            transform="rotate(84 476 168)"
            className={`ch1-carto-lbl-water ${isRiverActive ? 'is-lit' : ''}`}
          >
            {isEn ? 'Dinh River' : 'Sông Dinh'}
          </text>
          <text x="108" y="264" textAnchor="middle" className="ch1-carto-lbl-bay">
            {isEn ? 'Gành Rái Bay' : 'Vịnh Gành Rái'}
          </text>

          {/* 4 Ghim số tương tác 01..04 */}
          {STAT_PINS.map((pin) => {
            const isSelected = activeStat === pin.idx;
            return (
              <g
                key={pin.num}
                transform={`translate(${pin.x}, ${pin.y})`}
                className={`ch1-carto-pin ${isSelected ? 'is-active' : ''}`}
                onPointerEnter={() => onSelectStat?.(pin.idx)}
                onClick={() => onSelectStat?.(isSelected ? null : pin.idx)}
              >
                <circle cx="0" cy="0" r="10.5" className="ch1-carto-pin__halo" />
                <circle cx="0" cy="0" r="6.8" className="ch1-carto-pin__disc" />
                <text x="0" y="2.4" textAnchor="middle" className="ch1-carto-pin__num">
                  {pin.num}
                </text>
              </g>
            );
          })}

          {/* Hoa gió Bắc gọn nhẹ */}
          <g transform="translate(34, 266)" className="ch1-carto-compass">
            <line x1="0" y1="-13" x2="0" y2="9" stroke="#5A5042" strokeWidth="0.8" />
            <line x1="-6.5" y1="-2" x2="6.5" y2="-2" stroke="#5A5042" strokeWidth="0.6" />
            <polygon points="0,-15 -2.4,-8 0,-10 2.4,-8" fill="#9C422B" />
            <text x="0" y="-18" textAnchor="middle" className="ch1-carto-north">
              {isEn ? 'N' : 'B'}
            </text>
          </g>
        </svg>
      </div>
    </figure>
  );
});

export default LongSonCartographyPlate;
