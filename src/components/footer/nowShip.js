// Hình con tàu hải quân ghé Long Sơn trong ô cửa "Long Sơn lúc này".
// Dáng phỏng theo tàu tên lửa cỡ nhỏ (dài khoảng 57 m): pháo ở mũi, chỏm radar tròn trên đài chỉ
// huy, cột radar, bốn cụm ống phóng đặt chéo hai bên mạn, hai pháo nhỏ phía lái. Cố ý không ghi số
// hiệu và tên đơn vị: đây là hình ước lệ, không phải một con tàu có thật.
// Hệ toạ độ riêng: mũi quay về +x, mớn nước ở y = 0, thân dài từ −117 tới +117.

const f1 = (v) => Math.round(v * 10) / 10;
const rect = (x, y, w, h) => `M${f1(x)},${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`;

export const SHIP_HALF = 117;

// Khung của tấm SVG chứa con tàu: đủ cho lá cờ trên đỉnh cột, sóng mũi và sóng sau lái.
export const SHIP_BOX = { x: -200, y: -108, w: 330, h: 134 };

// mép boong theo x: thấp và phẳng ở lái, vểnh dần lên mũi
const deckAt = (x) => (x < 20 ? -13.3 - (x + 117) * 0.008 : -14.4 - 12.6 * ((x - 20) / 97) ** 1.75);

const deckLine = (() => {
  let d = '';
  for (let x = -117; x <= 117; x += 9) d += `L${x},${f1(deckAt(x))}`;
  return d;
})();

// ống phóng: hai ống chồng nhau, chếch 32° về phía mũi, đặt trên giá
function launcher(x, y) {
  const a = (-32 * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const pt = (px, py) => `${f1(x + px * c - py * s)},${f1(y + px * s + py * c)}`;
  const tube = (oy) => `M${pt(-12, oy)}L${pt(12.5, oy)}L${pt(12.5, oy + 4.7)}L${pt(-12, oy + 4.7)}Z`;
  const cap = (oy) => `M${pt(10.4, oy)}L${pt(12.5, oy)}L${pt(12.5, oy + 4.7)}L${pt(10.4, oy + 4.7)}Z`;
  return {
    tubes: tube(-5.4) + tube(0.2),
    caps: cap(-5.4) + cap(0.2),
    legs: `M${pt(-5, 4)}L${f1(x - 7)},-13.5h3.4L${pt(-1, 4)}ZM${pt(6, 4)}L${f1(x + 5)},-13.5h3L${pt(9, 4)}Z`,
  };
}

const LAUNCHERS = [launcher(-41, -21), launcher(-72, -21)];

export const SHIP = {
  hull: `M-112,3L-117,-13.3${deckLine}Q106,-12 96,3Z`,
  // nửa dưới mạn sậm hơn: gờ mạn chạy từ mũi về lái
  hullShade: 'M116.4,-26.2Q74,-12.4 14,-8.8L-115.6,-8.4L-112,3L96,3Q106,-12 116.4,-26.2Z',
  boot: 'M-112.6,-1.2L98.4,-1.2L96,3L-112,3Z',
  house: [
    'M-59,-13.4L-56.5,-27L17,-27.6L26,-14.2Z', // khoang chính
    'M-17,-27L-15,-39.6L7.5,-40L15.8,-27.4Z', // đài chỉ huy
    'M-57,-26.8L-55,-33.6L-29,-33.6L-27,-26.8Z',
    'M-101,-13.2L-99,-21.2L-63,-21.6L-61,-13.4Z', // khoang lái
  ].join(''),
  // mặt khuất sáng: gầm mái đài chỉ huy, chân các khoang
  houseShade: [rect(-15.6, -29.2, 31.4, 1.9), 'M-56.8,-25.4L-57,-27L17,-27.6L18.2,-25.8Z', rect(-99, -22.4, 37, 1.3)].join(''),
  visor: 'M-17,-41.6L9,-42L11,-39.6L-16.4,-39.4Z',
  mast: [
    'M-32,-33.4L-27,-66L-20,-66L-15,-33.4Z',
    rect(-34, -51.6, 21, 1.7),
    rect(-31.5, -61, 16, 1.5),
    rect(-39, -55.4, 6.4, 3.8),
    rect(-14.6, -54.6, 5, 3),
    rect(-24.2, -99, 1.5, 24),
    rect(-34, -81.4, 21, 1.1),
  ].join(''),
  // khoảng hở của giàn cột
  mastGaps: 'M-26.6,-37L-24.4,-49L-22.6,-49L-20.4,-37ZM-25.4,-53.6L-24.4,-59.6L-22.6,-59.6L-21.6,-53.6Z',
  domes: [
    `M-11.6,-47.6a8.7,7.4 0 0,1 17.4,0q-.4,4.4 -3,6.2h-11.4q-2.6,-1.8 -3,-6.2Z`,
    'M-29.2,-71.4a5.7,5.7 0 1,1 11.4,0a5.7,5.7 0 1,1 -11.4,0Z',
  ].join(''),
  tubes: LAUNCHERS.map((l) => l.tubes).join(''),
  tubeCaps: LAUNCHERS.map((l) => l.caps).join(''),
  tubeLegs: LAUNCHERS.map((l) => l.legs).join(''),
  guns: [
    // pháo mũi
    'M47,-15.4L48,-22.6Q50,-26.4 56.4,-26.4Q63,-26 65.4,-22L66.4,-17.4Z',
    'M62.6,-24.8L86.4,-31L86.9,-29.2L64,-22.4Z',
    // hai pháo nhỏ phía lái
    'M-90,-21.2a4.6,5.6 0 0,1 9.2,0Z',
    'M-88,-25.6L-100.6,-27.6L-100.8,-25.9L-88.4,-23.4Z',
    'M-77.4,-21.4a4.4,5 0 0,1 8.8,0Z',
  ].join(''),
  // cửa kính đài chỉ huy và các ô cửa trên thân
  glass: 'M-12,-37.6L8,-37.9L11.8,-32.8L-12,-32.8Z',
  mullions: 'M-7,-37.8V-32.8M-2,-37.8V-32.8M3,-37.9V-32.8M7.4,-37.9L9.4,-32.8',
  ports: [-52, -44, -8, 0, 8].map((x) => rect(x, -22.8, 3.4, 2.7)).join('') + rect(-94, -18.6, 3, 2.4) + rect(-84, -18.6, 3, 2.4),
  rails: (() => {
    let d = '';
    for (const [a, b] of [[-115, -102], [30, 45], [70, 113]]) {
      d += `M${a},${f1(deckAt(a) - 4.2)}`;
      for (let x = a + 4; x <= b; x += 4) d += `L${x},${f1(deckAt(x) - 4.2)}`;
      for (let x = a; x <= b; x += 6) d += `M${x},${f1(deckAt(x))}v-4.2`;
    }
    return d;
  })(),
  anchor: 'M99.4,-17.4v4.4M97.2,-14.6q2.2,3.4 4.4,0',
};

// Dây cờ trang trí: mũi → cột radar → lái. Ban ngày treo cờ, ban đêm thắp đèn.
const BOW = [116.4, -26.6];
const TOP = [-23.4, -82];
const STERN = [-116.6, -13.6];

function dressLine([x0, y0], [x1, y1], sag, step) {
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2 + sag;
  const at = (t) => [
    (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1,
    (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1,
  ];
  const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / step);
  const pts = [];
  for (let i = 1; i < n; i++) pts.push(at((i + 0.25) / (n + 0.5)));
  return { d: `M${f1(x0)},${f1(y0)}Q${f1(cx)},${f1(cy)} ${f1(x1)},${f1(y1)}`, pts };
}

const DRESS = [dressLine(BOW, TOP, 5, 8.6), dressLine(TOP, STERN, 4, 8.6)];
export const DRESS_LINE = DRESS.map((l) => l.d).join('');
// viền đèn: dây cờ + mép boong
export const DRESS_LIGHTS = `${DRESS_LINE}M-117,-13.3${deckLine}`;

export const BUNTING_COLORS = ['#C8402E', '#EBBE57', '#2F6EA3', '#F6F0E0', '#3F7F5F'];
export const BUNTING = BUNTING_COLORS.map((_, c) =>
  DRESS.flatMap((l) => l.pts)
    .filter((_, i) => i % BUNTING_COLORS.length === c)
    .map(([x, y], i) => (i % 2 ? `M${f1(x - 2.9)},${f1(y)}h5.8l-3.4,7Z` : `M${f1(x - 2.8)},${f1(y)}h5.6l-.5,5.6h-5.6Z`))
    .join('')
);

// thuỷ thủ đứng dọc mạn chào đảo
export const CREW = [-111, -105.6, 31, 36.4, 41.8, 76, 81.6, 87.2, 92.8].map((x) => ({ x, y: f1(deckAt(x)) }));
export const CREW_BODY = 'M-1.1,0L-1,-3L-1.35,-5.8Q-1.2,-6.9 0,-6.9Q1.2,-6.9 1.35,-5.8L1,-3L1.1,0Z';
export const CREW_ARM = 'M.9,-5.9L3,-9.2';

// ---------- quốc kỳ trên đỉnh cột ----------
// Lá cờ cắt thành sáu dải dọc, mỗi dải nhô lên hạ xuống và nghiêng theo sóng sao cho mép vẫn liền mép
// với dải bên cạnh. Cờ bay chỉ bằng transform nên trình duyệt không phải vẽ lại hình.
// Toạ độ trong mỗi dải tính từ mép phía cột cờ, cờ bay về phía lái (−x).

const FLAG = { x: -23.4, y: -98.4, w: 27, h: 18, parts: 6 };
const FLAG_STEP = FLAG.w / FLAG.parts;
export const FLAG_SECONDS = 1.02; // một nhịp sóng

export const FLAG_CLIP = rect(-FLAG_STEP - 0.3, 0, FLAG_STEP + 0.6, FLAG.h); // dư 0,3 mỗi bên cho kín khe
export const FLAG_STAR = (() => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 2.1 : 5.4;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    d += `${i ? 'L' : 'M'}${f1(Math.cos(a) * r)},${f1(Math.sin(a) * r)}`;
  }
  return `${d}Z`;
})();

// độ lệch dọc của mặt cờ: u = 0 sát cột → 1 mép ngoài, p = pha của nhịp sóng (0 → 1)
const flagWave = (u, p) => u * 2.3 * Math.sin(p * 2 * Math.PI - u * 5.2) + u * 1.4;

// Dáng của dải thứ i qua một nhịp sóng (keyframe cho Element.animate).
export function flagFrames(i) {
  const n = 12;
  return Array.from({ length: n + 1 }, (_, k) => {
    const near = flagWave(i / FLAG.parts, k / n);
    const far = flagWave((i + 1) / FLAG.parts, k / n);
    const lean = (Math.atan2(near - far, FLAG_STEP) * 180) / Math.PI;
    return { transform: `translateY(${near.toFixed(2)}px) skewY(${lean.toFixed(2)}deg)` };
  });
}

// at: chỗ đặt dải trên thân tàu; star: chỗ đặt ngôi sao tính trong dải đó; rest: dáng lúc đứng yên.
export const FLAG_PARTS = Array.from({ length: FLAG.parts }, (_, i) => ({
  at: `translate(${f1(FLAG.x - i * FLAG_STEP)} ${FLAG.y})`,
  star: `translate(${f1(i * FLAG_STEP - FLAG.w / 2)} ${FLAG.h / 2})`,
  rest: flagFrames(i)[0].transform,
}));

// ---------- sóng quanh thân tàu ----------

export const FOAM = {
  bow: 'M95,1.4Q104,-5.4 113,-1.6Q107,.4 101,3.8Q80,6.4 52,4.4Q78,2.6 95,1.4Z',
  stern: 'M-92,3.6Q-106,-.6 -117,-4.4Q-129,-5.4 -142,-1.6Q-158,1.8 -194,3.2Q-150,7.6 -92,5.2Z',
  side: 'M-112,2.6q6,-2.6 12,0t12,0t12,0t12,0t12,0t12,0t12,0t12,0t12,0t12,0t12,0t12,0t12,0t12,0t12,0t12,0t12,0',
};
