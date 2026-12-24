import {
  BUNTING,
  BUNTING_COLORS,
  CREW,
  CREW_ARM,
  CREW_BODY,
  DRESS_LIGHTS,
  DRESS_LINE,
  FLAG_CLIP,
  FLAG_PARTS,
  FLAG_STAR,
  FOAM,
  SHIP,
  SHIP_BOX,
} from './nowShip.js';

// Lật tàu khi quay đầu thì lật quanh giữa thân, ngay mớn nước (gốc toạ độ của con tàu).
const PIVOT = `${(-SHIP_BOX.x / SHIP_BOX.w) * 100}% ${(-SHIP_BOX.y / SHIP_BOX.h) * 100}%`;

// Con tàu hải quân trong ô cửa "Long Sơn lúc này": một tấm SVG riêng để trình duyệt chỉ việc dịch cả
// tấm. Cỡ, đường chạy, chiều chạy do nowStage.js đặt qua ref ship; cờ bay, tàu nhấp nhô, tay vẫy, đèn
// nhấp nháy nằm trong nowMotion.js.
export default function NowShip({ set }) {
  return (
    <svg
      ref={set('ship')}
      className="now-ship"
      viewBox={`${SHIP_BOX.x} ${SHIP_BOX.y} ${SHIP_BOX.w} ${SHIP_BOX.h}`}
      style={{ transformOrigin: PIVOT }}
      focusable="false"
    >
      <clipPath id="now-flag-clip">
        <path d={FLAG_CLIP} />
      </clipPath>
      <g className="now-ship__mirror" transform="scale(1 -0.42)">
        <path d={SHIP.hull} />
        <path d={SHIP.house} />
      </g>
      <path className="now-ship__glints" d="M-108,9.5H98M-96,14.5H84M-70,20H60" />

      <g className="now-ship__body">
        <path className="now-ship__line" d={DRESS_LINE} />
        <g className="now-ship__bunting">
          {BUNTING.map((d, i) => (
            <path key={i} d={d} fill={BUNTING_COLORS[i]} />
          ))}
        </g>
        <path className="now-ship__mast" d={SHIP.mast} />
        <path className="now-ship__gap" d={SHIP.mastGaps} />
        {FLAG_PARTS.map((part, i) => (
          <g key={i} transform={part.at}>
            <g className="now-ship__flag" style={{ transform: part.rest }}>
              <g clipPath="url(#now-flag-clip)">
                <path d={FLAG_CLIP} fill="#D8251D" />
                <path d={FLAG_STAR} fill="#FFDD45" transform={part.star} />
              </g>
            </g>
          </g>
        ))}
        <path className="now-ship__dome" d={SHIP.domes} />

        <path className="now-ship__hull" d={SHIP.hull} />
        <path className="now-ship__shade" d={SHIP.hullShade} />
        <path className="now-ship__boot" d={SHIP.boot} />
        <path className="now-ship__house" d={SHIP.house} />
        <path className="now-ship__hull" d={SHIP.visor + SHIP.houseShade} />
        <path className="now-ship__glass" d={SHIP.glass + SHIP.ports} />
        <path className="now-ship__lit" d={SHIP.glass + SHIP.ports} />
        <path className="now-ship__mullion" d={SHIP.mullions} />
        <path className="now-ship__shade" d={SHIP.tubeLegs} />
        <path className="now-ship__dome" d={SHIP.tubes} />
        <path className="now-ship__shade" d={SHIP.tubeCaps} />
        <path className="now-ship__mast" d={SHIP.guns} />
        <path className="now-ship__rail" d={SHIP.rails} />
        <path className="now-ship__anchor" d={SHIP.anchor} />

        {CREW.map((p) => (
          <g key={p.x} transform={`translate(${p.x} ${p.y})`}>
            <path className="now-ship__crew" d={CREW_BODY} />
            <circle className="now-ship__face" cy="-8" r="1.25" />
            <path className="now-ship__crew" d="M-1.5,-8.5h3l-.4,-1.2h-2.2Z" />
          </g>
        ))}

        {/* đêm: đèn viền thân tàu, đèn hành trình (mạn phải xanh, mạn trái đỏ) và đèn cột trắng */}
        <g className="now-ship__night">
          <path className="now-ship__haze" d={DRESS_LIGHTS} />
          <circle className="now-ship__side-glow" cx="13" cy="-30.4" r="6" />
          <circle className="now-ship__side" cx="13" cy="-30.4" r="1.5" />
          <circle cx="-23.4" cy="-100" r="6" fill="url(#now-lamp-grad)" />
          <circle cx="-23.4" cy="-100" r="1.5" fill="#FFF8E4" />
          <path className="now-ship__bulbs" d={DRESS_LIGHTS} />
          <path className="now-ship__bulbs now-ship__bulbs--alt" d={DRESS_LIGHTS} />
        </g>

        {/* vài thuỷ thủ giơ tay vẫy */}
        {CREW.filter((_, i) => i % 3 === 1).map((p) => (
          <g key={p.x} transform={`translate(${p.x} ${p.y})`}>
            <path className="now-ship__wave" d={CREW_ARM} />
          </g>
        ))}
      </g>

      <path className="now-ship__foam" d={FOAM.bow + FOAM.stern} />
      <path className="now-ship__foam-line" d={FOAM.side} />
    </svg>
  );
}
