import { memo } from 'react';
import NowShip from './NowShip.jsx';
import {
  BIRD_PATH,
  BIRDS,
  BOAT,
  BRIDGE,
  CARS,
  GLITTER,
  LAMPS,
  LAYERS,
  MIRROR,
  MIRROR_BANDS,
  MOON_R,
  REEDS,
  SAILBOAT,
  SHIMMER,
  SHORE_LAMPS,
  STARS,
  VIEW,
  carRun,
  moonLitPath,
} from './nowScene.js';
import { SHIP_Y, WAKE } from './nowVoyage.js';

const { temple, houses } = LAYERS;
const VIEW_BOX = `0 0 ${VIEW.w} ${VIEW.h}`;
const WATER_H = VIEW.h - VIEW.horizon;
const STREAKS = [...SHORE_LAMPS.map((l) => ({ ...l, h: 34 })), ...LAMPS.map((l) => ({ ...l, h: 46 }))];
const THIRDS = [0, 1, 2];
const FLOATS = [0, 1, 2, 3, 4, 5]; // chữ dập dềnh theo sáu nhịp nối nhau, thành một gợn chạy dọc dòng

// Một tấm tranh. Mọi tấm dùng chung khung toạ độ nên chồng khít lên nhau; tách ra để phần tĩnh chỉ vẽ
// một lần, lúc tàu chạy hay khung nhìn lia thì trình duyệt chỉ dịch các tấm. move: tấm có dịch ngang.
function Sheet({ innerRef, move, children }) {
  return (
    <svg
      ref={innerRef}
      className={`now-scene${move ? ' now-scene--move' : ''}`}
      viewBox={VIEW_BOX}
      preserveAspectRatio="xMidYMax slice"
      focusable="false"
    >
      {children}
    </svg>
  );
}

function Lamp({ lamp, glow, cone }) {
  return (
    <g className="now-lamp-on" style={{ '--on': lamp.on }} transform={`translate(${lamp.hx} ${lamp.hy})`}>
      {cone && <path d="M-.8,0L-9.5,21.5H9.5L.8,0Z" fill="url(#now-cone-grad)" />}
      <circle r={glow} fill="url(#now-lamp-grad)" />
      <circle className="now-lamp" r="1.9" />
    </g>
  );
}

// Tranh trong ô cửa "Long Sơn lúc này": dựng một lần, không đổi theo giờ. Màu lấy từ biến CSS; những gì
// thay đổi theo giờ, theo tàu hay theo khung nhìn thì nowStage.js ghi thẳng qua object refs; những gì tự
// lặp lại đều đều (sao, gợn nước, lồng đèn, ghe…) thì nowMotion.js cho chạy, tìm phần tử theo class.
// Các tấm có ref distant, nuiNua, hill, ground, fore dịch ngang theo hệ số DEPTH riêng.
const NowScene = memo(function NowScene({ refs, message }) {
  const set = (name) => (el) => {
    refs[name] = el;
  };
  return (
    <>
      {/* ---------- trời: đứng yên trong khung nhìn ---------- */}
      <Sheet>
        <defs>
          <linearGradient id="now-sky-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="now-st-sky0" />
            <stop offset="0.62" className="now-st-sky1" />
            <stop offset="1" className="now-st-sky2" />
          </linearGradient>
          <linearGradient id="now-far-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.25" className="now-st-far" />
            <stop offset="1" className="now-st-farmist" />
          </linearGradient>
          <linearGradient id="now-water-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="now-st-water0" />
            <stop offset="0.72" className="now-st-water1" />
          </linearGradient>
          <radialGradient id="now-sun-halo">
            <stop offset="0" className="now-st-sun" stopOpacity="0.55" />
            <stop offset="1" className="now-st-sun" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="now-hglow-grad">
            <stop offset="0" className="now-st-sun" stopOpacity="0.62" />
            <stop offset="1" className="now-st-sun" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="now-moon-halo">
            <stop offset="0" stopColor="#F5EEDB" stopOpacity="0.42" />
            <stop offset="0.35" stopColor="#F5EEDB" stopOpacity="0.14" />
            <stop offset="1" stopColor="#F5EEDB" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="now-lamp-grad">
            <stop offset="0" stopColor="#FFD996" stopOpacity="0.85" />
            <stop offset="1" stopColor="#FFD996" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="now-cone-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFDFA6" stopOpacity="0.62" />
            <stop offset="1" stopColor="#FFDFA6" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="now-streak-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFD996" stopOpacity="0.8" />
            <stop offset="1" stopColor="#FFD996" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="now-beam-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FFF3D2" stopOpacity="0.8" />
            <stop offset="1" stopColor="#FFF3D2" stopOpacity="0" />
          </linearGradient>

          {/* Nhà Lớn lên đèn: đèn rọi hắt từ sân lên tường, lên mái */}
          <radialGradient id="now-halo-grad">
            <stop offset="0" stopColor="#FFC27A" stopOpacity="0.62" />
            <stop offset="0.38" stopColor="#FFAF66" stopOpacity="0.27" />
            <stop offset="0.7" stopColor="#FFA45C" stopOpacity="0.08" />
            <stop offset="1" stopColor="#FFA45C" stopOpacity="0" />
          </radialGradient>
          <radialGradient
            id="now-halo-sky"
            href="#now-halo-grad"
            gradientUnits="userSpaceOnUse"
            cx="0"
            cy="0"
            r="1"
            gradientTransform="translate(710 262) scale(300 122)"
          />
          <linearGradient id="now-wash-wall" gradientUnits="userSpaceOnUse" x1="0" y1="234" x2="0" y2="294">
            <stop offset="0" stopColor="#D98F4E" />
            <stop offset="1" stopColor="#FFD794" />
          </linearGradient>
          <linearGradient id="now-wash-roof" gradientUnits="userSpaceOnUse" x1="0" y1="218" x2="0" y2="277">
            <stop offset="0" stopColor="#8E3A2E" />
            <stop offset="1" stopColor="#D3683E" />
          </linearGradient>
          <linearGradient id="now-mirror-wall" gradientUnits="userSpaceOnUse" x1="0" y1="230" x2="0" y2="294">
            <stop offset="0" stopColor="#E9A35C" stopOpacity="0.3" />
            <stop offset="1" stopColor="#FFCB85" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="now-mirror-roof" gradientUnits="userSpaceOnUse" x1="0" y1="212" x2="0" y2="277">
            <stop offset="0" stopColor="#B4553A" stopOpacity="0.12" />
            <stop offset="1" stopColor="#D06A42" stopOpacity="0.85" />
          </linearGradient>
          <pattern id="now-tiles" width="3.4" height="60" patternUnits="userSpaceOnUse">
            <path d="M.4,0V60" stroke="#3A1510" strokeOpacity="0.26" strokeWidth="0.8" />
          </pattern>
          {MIRROR_BANDS.map((d, i) => (
            <clipPath key={i} id={`now-bands-${i}`}>
              <path d={d} />
            </clipPath>
          ))}
          <g id="now-mirror" transform={MIRROR}>
            <path d={temple.walls} fill="url(#now-mirror-wall)" />
            <path d={temple.roofs} fill="url(#now-mirror-roof)" />
            <path d={temple.windows} fill="#FFEBB8" fillOpacity="0.9" />
          </g>
          {/* bóng mềm quanh mép mỗi lớp giấy */}
          <filter id="now-cut" x="-2%" y="-14%" width="104%" height="128%" colorInterpolationFilters="sRGB">
            <feDropShadow dx="0" dy="-1.2" stdDeviation="2.4" floodColor="#0B0906" floodOpacity="0.3" />
          </filter>
        </defs>

        <rect width={VIEW.w} height={VIEW.horizon + 1} fill="url(#now-sky-grad)" />
        <g ref={set('hglow')}>
          <ellipse className="now-hglow" cx="0" cy={VIEW.horizon} rx="470" ry="96" fill="url(#now-hglow-grad)" />
        </g>

        <g className="now-stars">
          {STARS.map((d, i) => (
            <path key={i} className={i ? 'now-twinkle' : undefined} d={d} />
          ))}
        </g>

        <g ref={set('sun')}>
          <circle r="56" fill="url(#now-sun-halo)" />
          <circle r="17" className="now-sun__disc" />
        </g>

        <g ref={set('moon')}>
          <circle ref={set('moonHalo')} r="48" fill="url(#now-moon-halo)" />
          <circle ref={set('moonDark')} r={MOON_R} className="now-moon__dark" />
          <path ref={set('moonLit')} className="now-moon__lit" d={moonLitPath(MOON_R, 180)} />
        </g>

        <g className="now-birds-track">
          <g transform="translate(0 196)">
            {BIRDS.map(([x, y, s], i) => (
              <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
                <path className="now-bird" d={BIRD_PATH} />
              </g>
            ))}
          </g>
        </g>
      </Sheet>

      {/* ---------- núi ---------- */}
      <Sheet move innerRef={set('distant')}>
        <path className="now-l-distant" d={LAYERS.distant} />
      </Sheet>
      <Sheet move innerRef={set('nuiNua')}>
        <path d={LAYERS.nuiNua} fill="url(#now-far-grad)" filter="url(#now-cut)" />
      </Sheet>
      <Sheet move innerRef={set('hill')}>
        <path className="now-l-hill" d={LAYERS.hill} filter="url(#now-cut)" />
      </Sheet>

      {/* ---------- mặt nước: đứng yên, vệt sáng nằm dưới mặt trời hoặc trăng ---------- */}
      <Sheet>
        <rect y={VIEW.horizon - 0.5} width={VIEW.w} height={WATER_H + 0.5} fill="url(#now-water-grad)" />
        <path className="now-horizon-line" d={`M0,${VIEW.horizon + 0.5}H${VIEW.w}`} />
        <g ref={set('glitter')} className="now-glitter">
          {GLITTER.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      </Sheet>

      {/* ---------- đảo, cầu, ghe, tàu: dịch cùng khung nhìn ---------- */}
      <div ref={set('ground')} className="now-ground">
        {/* ánh đèn và gợn trên mặt nước */}
        <Sheet move>
          <g className="now-reflect now-lit">
            {MIRROR_BANDS.map((_, i) => (
              <g key={i} className="now-ripple">
                <use href="#now-mirror" clipPath={`url(#now-bands-${i})`} />
              </g>
            ))}
          </g>
          {SHIMMER.map((d, i) => (
            <path key={i} className={`now-shimmer now-shimmer--${i}`} d={d} />
          ))}
          {THIRDS.map((k) => (
            <g key={k} className="now-streaks">
              {STREAKS.filter((_, i) => i % 3 === k).map((l) => (
                <rect
                  key={l.hx}
                  className="now-lamp-on"
                  x={l.hx - 1.2}
                  y="307"
                  width="2.4"
                  height={l.h}
                  fill="url(#now-streak-grad)"
                  style={{ '--on': l.on }}
                />
              ))}
            </g>
          ))}
        </Sheet>

        {/* phần đứng yên: làng, Nhà Lớn, bờ đước, bè hàu, cầu Chà Và */}
        <Sheet move>
          {/* quầng sáng ấm sau Nhà Lớn */}
          <rect className="now-lit" x="410" y="140" width="600" height="160" fill="url(#now-halo-sky)" />

          <g filter="url(#now-cut)">
            <path className="now-shore" d={LAYERS.villagePalms} />
            <path className="now-house" d={houses.walls} />
            <path className="now-house-roof" d={houses.roofs} />
          </g>
          <g className="now-lights">
            {houses.windows.map((w, i) => (
              <rect key={i} className="now-light now-window-on" x={w.x} y={w.y} width="3.4" height="3.8" style={{ '--on': w.on }} />
            ))}
          </g>

          <g filter="url(#now-cut)">
            <path className="now-shore" d={temple.palms} />
            <path className="now-wall" d={temple.walls} />
            <path className="now-trim-fill" d={temple.columns} />
            <path className="now-panel" d={temple.panels} />
            <path className="now-shade" d={temple.eaveShade} />
            <path className="now-win-dark" d={temple.windows} />
            <path className="now-roof" d={temple.roofs} />
            <path d={temple.roofs} fill="url(#now-tiles)" />
            <path className="now-trim" d={temple.trims} />
            <path className="now-trim-fill" d={temple.ridges} />
          </g>
          <g className="now-lit">
            <path d={temple.walls} fill="url(#now-wash-wall)" />
            <path d={temple.columns} fill="#FFECC6" />
            <path d={temple.panels} fill="#C23A22" />
            <path d={temple.eaveShade} fill="#A4532C" fillOpacity="0.85" />
            <path d={temple.roofs} fill="url(#now-wash-roof)" />
            <path d={temple.roofs} fill="url(#now-tiles)" />
            <path d={temple.trims} fill="none" stroke="#F1C993" strokeWidth="1.7" />
            <path d={temple.ridges} fill="#F6D8A6" />
          </g>
          <path className="now-lights now-light" d={temple.windows} />
          <g className="now-lit">
            <path className="now-strings-haze" d={temple.strings} />
          </g>

          {SHORE_LAMPS.map((l) => (
            <path key={l.x} className="now-near-line now-lamp-post" d={l.post} />
          ))}
          {SHORE_LAMPS.map((l) => (
            <Lamp key={l.x} lamp={l} glow={11} cone />
          ))}
          <g filter="url(#now-cut)">
            <path className="now-shore" d={LAYERS.shore} />
            <path className="now-shore" d={LAYERS.nipa} />
            <path className="now-near" d={LAYERS.water.shapes} />
          </g>
          <ellipse className="now-lit" cx="710" cy="295" rx="176" ry="9" fill="url(#now-halo-grad)" />
          <path className="now-lights now-light" d={LAYERS.water.lights} />

          <g filter="url(#now-cut)">
            <path className="now-near" d={BRIDGE.deck} />
            <path className="now-near-line now-rail" d={BRIDGE.rail} />
            <path className="now-near-line now-posts" d={BRIDGE.posts} />
            {LAMPS.map((l) => (
              <path key={l.hx} className="now-near-line now-lamp-post" d={l.post} />
            ))}
          </g>
          {LAMPS.map((l) => (
            <Lamp key={l.hx} lamp={l} glow={12} />
          ))}
        </Sheet>

        {/* phần chuyển động: dây đèn, lồng đèn, xe trên cầu, ghe, vệt sóng, lời hẹn */}
        <Sheet move>
          <g className="now-lit">
            <path className="now-strings" d={temple.strings} />
            <path className="now-strings now-strings--alt" d={temple.strings} />
          </g>
          {temple.lanterns.map((row) => (
            <g key={row.y} className="now-lanterns" style={{ transformOrigin: `0 ${row.y}px` }}>
              {row.xs.map((x) => (
                <g key={x} transform={`translate(${x} ${row.y})`}>
                  <circle className="now-lit" cy="4.6" r="9.5" fill="url(#now-lamp-grad)" />
                  <path className="now-lantern__cord" d="M0,0V1.6M0,8.2V11" />
                  <ellipse className="now-lantern__body" cy="4.8" rx="2.9" ry="3.4" />
                  <ellipse className="now-lit" cy="5" rx="1.5" ry="2.2" fill="#FFC56E" />
                </g>
              ))}
            </g>
          ))}

          {CARS.map((c, i) => (
            <g key={i} className="now-car" style={{ transform: carRun(c).rest }}>
              <path className="now-near" d={c.body} />
              <g className="now-lights">
                <path d={`M${c.len - 0.6},-2.6L${c.len + 19},-5.6V-.4Z`} fill="url(#now-beam-grad)" />
                <circle cx={c.len} cy="-2.4" r="1" fill="#FFF6DC" />
                <circle cx={-c.len} cy="-2.4" r="0.95" fill="#FF5A3C" />
              </g>
            </g>
          ))}

          <g className="now-sail-track">
            <path className="now-near now-far-boat" d={SAILBOAT} transform="translate(0 311) scale(0.5)" />
          </g>
          <g className="now-boat-track">
            <g transform="translate(0 334)">
              <g className="now-boat-bob">
                <path className="now-near" d={BOAT.hull} />
                <path className="now-near" d={BOAT.canopy} />
                <path className="now-near" d={BOAT.rower} />
                <path className="now-near-line now-oar" d={BOAT.oar} />
                <circle className="now-lights" cx="-17" cy="-7" r="9" fill="url(#now-lamp-grad)" />
                <circle className="now-lamp now-lights" cx="-17" cy="-7" r="1.6" />
              </g>
            </g>
          </g>

          <g className="now-wake" transform={`translate(0 ${SHIP_Y})`}>
            {WAKE.map((w, i) => (
              <path key={i} ref={set(`wake${i}`)} d={w.d} />
            ))}
          </g>

          {/* lời hẹn trên mặt nước: mỗi chữ cái một nhóm để nổi, chìm lần lượt theo tàu. Các chữ cái nằm xen kẽ
              nên ghi kèm nguyên câu cho khung xem thử của trang quản trị (admin/preview/pick.js) */}
          <g ref={set('message')} className="now-message" data-words={message.map((ch) => ch.text).join('')}>
            <text ref={set('probe')} className="now-message__probe" />
            {FLOATS.map((k) => (
              <g key={k} className="now-float">
                {message
                  .filter((ch) => ch.id % FLOATS.length === k)
                  .map((ch) => (
                    <g key={ch.id} ref={set(`letter${ch.id}`)} className="now-letter">
                      <text>{ch.text}</text>
                    </g>
                  ))}
              </g>
            ))}
          </g>
        </Sheet>

        <NowShip set={set} />
      </div>

      <Sheet move innerRef={set('fore')}>
        <path className="now-fore" d={REEDS} />
      </Sheet>
    </>
  );
});

export default NowScene;
