// Hình và bảng màu cho ô cửa "Long Sơn lúc này" ở footer.
// Tranh cắt giấy nhiều lớp, vẽ bằng SVG trong khung 1600×460, mặt nước bắt đầu ở y = 300:
// trời → dãy núi xa → núi Nứa → rặng cây → làng, Nhà Lớn, bờ đước, đèn đường, bè hàu → cầu Chà Và →
// nước → tàu, ghe → lau sậy tiền cảnh. Mọi hình sinh một lần khi nạp module (hạt ngẫu nhiên cố
// định), nên lần nào mở trang cũng y như nhau. Màu không nằm trong hình: mỗi lớp tô bằng một biến
// CSS (--now-*), paletteAt() tính biến theo độ cao mặt trời và ánh trăng.
// Những thứ lấp lánh (sao, gợn nước, vệt sáng) gom sẵn thành vài path thay vì từng phần tử: mỗi phần tử
// có animation riêng là một lớp ghép riêng của trình duyệt, để rời thì điện thoại yếu không kham nổi.
// Khung nhìn dịch ngang được (màn hẹp lia theo tàu, desktop nghiêng theo chuột): lớp xa dịch ít,
// lớp gần dịch nhiều theo hệ số DEPTH. Hai bên vẽ dư BLEED để dịch không lộ mép.

export const VIEW = { w: 1600, h: 460, horizon: 300 };
const W = VIEW.w;
const HZ = VIEW.horizon;
const BLEED = 120;
const SPAN = { x0: -BLEED, x1: W + BLEED, w: W + 2 * BLEED };

// Hệ số dịch ngang của từng lớp so với mặt đất (mặt đất, mặt nước = 1; trời, sao, trăng = 0).
export const DEPTH = { distant: 0.3, nuiNua: 0.55, hill: 0.8, land: 1, fore: 1.25 };

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f1 = (v) => Math.round(v * 10) / 10;
const gauss = (x, mu, s) => Math.exp(-(((x - mu) / s) ** 2));
export const smoothstep = (t) => {
  const u = t < 0 ? 0 : t > 1 ? 1 : t;
  return u * u * (3 - 2 * u);
};

// Hình bóng có đỉnh là hàm topAt(x), đáy phẳng ở y = bottom.
function silhouette(x0, x1, step, topAt, bottom = HZ + 6) {
  let d = `M${f1(x0)},${bottom}`;
  for (let x = x0; x < x1; x += step) d += `L${f1(x)},${f1(topAt(x))}`;
  return `${d}L${f1(x1)},${f1(topAt(x1))}L${f1(x1)},${bottom}Z`;
}

// Mép trên là một dãy tán cây (nửa hình tròn) mọc trên đường nền baseAt(x).
function canopy(seed, x0, x1, baseAt, rAt, gapMin, gapMax) {
  const rand = rng(seed);
  const crowns = [];
  for (let x = x0; x < x1; ) {
    const r = rAt(x, rand());
    if (r > 0.5) crowns.push({ x, r, k: 0.5 + 0.4 * rand() });
    x += gapMin + rand() * (gapMax - gapMin);
  }
  return (x) => {
    let top = baseAt(x);
    for (const c of crowns) {
      const dx = x - c.x;
      if (dx <= -c.r || dx >= c.r) continue;
      const y = baseAt(c.x) - c.r * c.k + (c.r - Math.sqrt(c.r * c.r - dx * dx));
      if (y < top) top = y;
    }
    return top;
  };
}

const rect = (x, y, w, h) => `M${f1(x)},${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`;
const dot = (x, y, r) => `M${f1(x - r)},${f1(y)}a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0Z`;

// ---------- các lớp xa ----------

const distantTop = (x) =>
  HZ - 4 - 26 * gauss(x, 150, 230) - 30 * gauss(x, 1340, 240) - 14 * gauss(x, 990, 150) - 1.2 * Math.sin(x / 31);

const ridgeBase = (x) =>
  95 * gauss(x, 520, 115) + 70 * gauss(x, 800, 100) + 55 * gauss(x, 640, 340) + 30 * gauss(x, 320, 90) + 25 * gauss(x, 1000, 120);

const ridgeNoise = (x) => 2.2 * Math.sin(x / 23 + 0.4) + 1.5 * Math.sin(x / 9.7 + 1.3) + 0.9 * Math.sin(x / 4.3 + 2.1);

const nuiNuaTop = canopy(
  7,
  96,
  1206,
  (x) => {
    const b = ridgeBase(x);
    return HZ + 1 - b - ridgeNoise(x) * Math.min(1, b / 35);
  },
  (x, r) => (ridgeBase(x) > 18 ? 2.4 + r * 3 : 0),
  3.5,
  7.5
);

const hillTaper = (x) => 1 - smoothstep((x - 1050) / 90);
const hillBase = (x) => HZ + 1 - (34 * gauss(x, 420, 230) + 22 * gauss(x, 880, 170) + 12 * gauss(x, 1080, 90) + 6) * hillTaper(x);
const hillTop = canopy(17, SPAN.x0, 1150, hillBase, (x, r) => (hillTaper(x) > 0.05 ? (6 + r * 7) * hillTaper(x) : 0), 7, 14);

// ---------- bờ đảo: rặng đước, dừa nước ----------

const TEMPLE_FRONT = [588, 832];
const shoreBase = (x) => 293.5 + 1.2 * Math.sin(x / 37) + 0.8 * Math.sin(x / 13) + 9 * smoothstep((x - 1000) / 60);
const shoreTop = canopy(
  29,
  SPAN.x0,
  1040,
  shoreBase,
  (x, r) => (x > TEMPLE_FRONT[0] && x < TEMPLE_FRONT[1] ? 1.6 + r * 1.6 : 4 + r * 5.5),
  4.5,
  10
);

function palmFrond(x, y, angle, len, droop, width) {
  const a = (angle * Math.PI) / 180;
  const ex = x + Math.sin(a) * len;
  const ey = y - Math.cos(a) * len + droop;
  const cx = x + Math.sin(a) * len * 0.55;
  const cy = y - Math.cos(a) * len * 0.75 - droop * 0.2;
  const nx = Math.cos(a) * width;
  const ny = Math.sin(a) * width;
  return `M${f1(x - nx)},${f1(y - ny)}Q${f1(cx - nx * 0.6)},${f1(cy - ny * 0.6)} ${f1(ex)},${f1(ey)}Q${f1(cx + nx * 0.6)},${f1(cy + ny * 0.6)} ${f1(x + nx)},${f1(y + ny)}Z`;
}

// cụm dừa nước mọc sát mép nước
function nipaCluster(x, y, seed, scale = 1) {
  const rand = rng(seed);
  let d = '';
  for (let i = 0; i < 8; i++) {
    const angle = -72 + i * 20 + (rand() - 0.5) * 10;
    const len = (15 + rand() * 9) * scale;
    d += palmFrond(x + (rand() - 0.5) * 4, y, angle, len, (2 + Math.abs(angle) / 9) * scale, 1.3 * scale);
  }
  return d;
}

// cây cau: thân mảnh hơi cong, tán nhỏ trên ngọn
function arecaPalm(x, y, h, lean, seed) {
  const rand = rng(seed);
  const tx = x + lean;
  const ty = y - h;
  let d = `M${f1(x - 1.4)},${y}Q${f1(x + lean * 0.3 - 1)},${f1(y - h * 0.55)} ${f1(tx - 0.7)},${f1(ty)}L${f1(tx + 0.7)},${f1(ty)}Q${f1(x + lean * 0.3 + 1)},${f1(y - h * 0.55)} ${f1(x + 1.4)},${y}Z`;
  for (let i = 0; i < 7; i++) {
    const angle = -110 + i * 36 + (rand() - 0.5) * 14;
    d += palmFrond(tx, ty, angle, 11 + rand() * 4, 4 + rand() * 3, 1.1);
  }
  return d;
}

// ---------- Nhà Lớn: mái cong đầu đao, bờ nóc có hai đầu kìm và hạt châu ----------

// [xL, xR, y diềm mái, y nóc, độ vểnh đầu đao]
const ROOFS = [
  [640, 780, 264, 245, 10],
  [668, 752, 238, 221, 8],
  [582, 654, 276, 263, 7],
  [766, 838, 276, 263, 7],
];

function roof([xL, xR, yE, yR, tip]) {
  const w = xR - xL;
  const h = yE - yR;
  return (
    `M${f1(xL - tip)},${f1(yE - tip * 0.95)}` +
    `Q${f1(xL + w * 0.05)},${f1(yE + 1.5)} ${f1(xL + w * 0.17)},${yE}` +
    `L${f1(xR - w * 0.17)},${yE}` +
    `Q${f1(xR - w * 0.05)},${f1(yE + 1.5)} ${f1(xR + tip)},${f1(yE - tip * 0.95)}` +
    `Q${f1(xR - w * 0.1)},${f1(yE - h * 0.45)} ${f1(xR - w * 0.2)},${yR}` +
    `L${f1(xL + w * 0.2)},${yR}` +
    `Q${f1(xL + w * 0.1)},${f1(yE - h * 0.45)} ${f1(xL - tip)},${f1(yE - tip * 0.95)}Z`
  );
}

// bờ chảy và bờ nóc (đắp vôi trắng như cổng Nhà Lớn): đầu đao trái → nóc → đầu đao phải
function roofTrim([xL, xR, yE, yR, tip]) {
  const w = xR - xL;
  const h = yE - yR;
  return (
    `M${f1(xL - tip)},${f1(yE - tip * 0.95)}` +
    `Q${f1(xL + w * 0.1)},${f1(yE - h * 0.45)} ${f1(xL + w * 0.2)},${yR}` +
    `L${f1(xR - w * 0.2)},${yR}` +
    `Q${f1(xR - w * 0.1)},${f1(yE - h * 0.45)} ${f1(xR + tip)},${f1(yE - tip * 0.95)}`
  );
}

// diềm mái: đầu đao trái → đầu đao phải
function roofEave([xL, xR, yE, , tip]) {
  const w = xR - xL;
  return (
    `M${f1(xL - tip)},${f1(yE - tip * 0.95)}` +
    `Q${f1(xL + w * 0.05)},${f1(yE + 1.5)} ${f1(xL + w * 0.17)},${yE}` +
    `L${f1(xR - w * 0.17)},${yE}` +
    `Q${f1(xR - w * 0.05)},${f1(yE + 1.5)} ${f1(xR + tip)},${f1(yE - tip * 0.95)}`
  );
}

function ridgeBeam([xL, xR, , yR]) {
  const w = xR - xL;
  const a = f1(xL + w * 0.2 - 3);
  const b = f1(xR - w * 0.2 + 3);
  const mid = f1((xL + xR) / 2);
  return (
    `M${a},${yR + 0.8}L${b},${yR + 0.8}L${b},${f1(yR - 1.8)}L${a},${f1(yR - 1.8)}Z` +
    `M${f1(b - 1.5)},${f1(yR - 1.2)}Q${f1(b + 4)},${f1(yR - 2.5)} ${f1(b + 4.5)},${f1(yR - 8.5)}Q${f1(b + 1.5)},${f1(yR - 4.5)} ${f1(b - 2)},${f1(yR - 4)}Z` +
    `M${f1(a + 1.5)},${f1(yR - 1.2)}Q${f1(a - 4)},${f1(yR - 2.5)} ${f1(a - 4.5)},${f1(yR - 8.5)}Q${f1(a - 1.5)},${f1(yR - 4.5)} ${f1(a + 2)},${f1(yR - 4)}Z` +
    `M${f1(mid - 2.4)},${f1(yR - 3.6)}a2.4,2.4 0 1,1 4.8,0a2.4,2.4 0 1,1 -4.8,0Z`
  );
}

const TEMPLE = {
  walls: [rect(652, 258, 116, 34), rect(678, 234, 64, 16), rect(590, 270, 56, 22), rect(774, 270, 56, 22), rect(572, 289, 276, 5)].join(''),
  columns: [
    ...[653.4, 672.8, 694, 723.6, 744.8, 764.2].map((x) => rect(x, 264, 2.4, 25)),
    ...[591.4, 615.3, 642.2, 775.4, 799.3, 826.2].map((x) => rect(x, 276, 2.2, 13)),
    ...[679.2, 699.6, 718.6, 739].map((x) => rect(x, 238, 1.8, 12)),
  ].join(''),
  // câu đối hai bên cửa chính
  panels: [rect(698.2, 271, 3.2, 14.5), rect(718.6, 271, 3.2, 14.5)].join(''),
  eaveShade: [rect(652, 263, 116, 4), rect(590, 275, 56, 3), rect(774, 275, 56, 3)].join(''),
  roofs: ROOFS.map(roof).join(''),
  trims: ROOFS.map(roofTrim).join(''),
  ridges: ROOFS.map(ridgeBeam).join(''),
  // dây đèn viền mái
  strings: ROOFS.map((r) => roofTrim(r) + roofEave(r)).join(''),
  windows: [
    rect(660, 272, 9, 13),
    rect(679, 272, 9, 13),
    rect(703, 270, 14, 18),
    rect(732, 272, 9, 13),
    rect(751, 272, 9, 13),
    rect(689, 241, 6, 6),
    rect(707, 241, 6, 6),
    rect(725, 241, 6, 6),
    rect(599, 280, 8, 9),
    rect(626, 280, 8, 9),
    rect(783, 280, 8, 9),
    rect(810, 280, 8, 9),
  ].join(''),
  // lồng đèn treo dưới diềm mái, mỗi hàng cùng độ cao thì đong đưa chung: { y điểm treo, xs }
  lanterns: [
    { y: 266, xs: [674, 695.2, 724.8, 746] },
    { y: 277, xs: [616.4, 800.4] },
    { y: 239.5, xs: [684, 736] },
  ],
  palms: arecaPalm(566, 294, 58, -4, 41) + arecaPalm(856, 294, 50, 5, 43) + arecaPalm(872, 295, 38, 3, 47),
};

// Bóng Nhà Lớn dưới nước: lật qua mặt nước, nén còn 0,7 chiều cao.
export const MIRROR = 'matrix(1 0 0 -0.7 0 511.2)';

// Bóng nước bị sóng cắt thành từng dải ngang; hai bộ dải xen kẽ trôi ngược chiều nhau.
export const MIRROR_BANDS = (() => {
  const out = ['', ''];
  let y = 303.5;
  for (let i = 0; y < 366; i++) {
    const depth = (y - 303.5) / 62;
    const h = 2.1 + depth * 1.3;
    out[i % 2] += rect(540, y, 340, h);
    y += h + 0.1 + depth * 1.7;
  }
  return out;
})();

// ---------- làng ven bờ ----------

// [x, rộng, cao tường, cao mái]
const HOUSE_SPECS = [
  [30, 22, 8.5, 6.5],
  [88, 17, 7.5, 5.5],
  [136, 24, 9, 7],
  [204, 18, 8, 6],
  [252, 21, 8.5, 6.5],
  [318, 17, 7.5, 5.5],
  [352, 25, 9.5, 7.5],
  [412, 18, 8, 6],
  [462, 22, 9, 6.5],
  [516, 17, 8, 5.5],
  [894, 21, 8.5, 6.5],
  [932, 17, 7.5, 5.5],
  [964, 20, 8.5, 6],
];

const HOUSES = (() => {
  const rand = rng(149);
  const Y = 291;
  let walls = '';
  let roofs = '';
  const windows = [];
  for (const [x, w, h, rh] of HOUSE_SPECS) {
    walls += rect(x, Y - h, w, h + 4);
    roofs += `M${f1(x - 2.6)},${f1(Y - h + 0.6)}L${f1(x + w * 0.2)},${f1(Y - h - rh)}L${f1(x + w * 0.8)},${f1(Y - h - rh)}L${f1(x + w + 2.6)},${f1(Y - h + 0.6)}Z`;
    const n = w > 20 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      // on: ngưỡng tắt đèn đi ngủ, mỗi nhà một giờ khác nhau (xem homeLightAt)
      windows.push({ x: f1(x + (w * (i + 1)) / (n + 1) - 1.6), y: f1(Y - h + 2), on: Math.round((0.16 + rand() * 0.8) * 100) / 100 });
    }
  }
  return { walls, roofs, windows };
})();

// Đèn trong nhà dân theo phút trong ngày: 21 giờ bắt đầu tắt dần, khuya còn lác đác vài nhà,
// 4 giờ sáng dân chài dậy thì sáng lại. Đèn đường, đèn cầu và Nhà Lớn sáng suốt đêm.
export function homeLightAt(minute) {
  if (minute >= 1260) return 1 - 0.8 * smoothstep((minute - 1260) / 170);
  if (minute < 230) return 0.2;
  return 0.2 + 0.8 * smoothstep((minute - 230) / 90);
}

// ---------- đèn đường ven bờ ----------

// Đèn bật lần lượt từ Nhà Lớn ra hai phía khi trời sập tối: on là ngưỡng của --now-glow.
const lampThreshold = (x) => Math.round((0.36 + 0.34 * Math.min(1, Math.abs(x - 710) / 890)) * 1000) / 1000;

export const SHORE_LAMPS = [
  ...Array.from({ length: 11 }, (_, i) => -8 + i * 54.5),
  882,
  926,
  976,
].map((x) => ({ x: f1(x), post: `M${f1(x)},293L${f1(x)},273.5Q${f1(x)},270.4 ${f1(x + 4)},270.8`, hx: f1(x + 4.6), hy: 271.8, on: lampThreshold(x) }));

// ---------- chòi trên mặt nước, bè hàu ----------

function hut(x, y, w, h, stilt) {
  // thân chòi + mái hai mái + cột chống xuống nước
  let d = rect(x, y - h, w, h);
  d += `M${f1(x - 3)},${f1(y - h)}L${f1(x + w / 2)},${f1(y - h - h * 0.75)}L${f1(x + w + 3)},${f1(y - h)}Z`;
  if (stilt) {
    for (const sx of [x + 1.5, x + w / 2, x + w - 1.5]) d += rect(sx - 0.7, y, 1.4, stilt);
  }
  return d;
}

function raft(x, y, w, seed) {
  const rand = rng(seed);
  let d = rect(x, y, w, 2.6);
  for (let fx = x + 5; fx < x + w - 3; fx += 12 + rand() * 4) d += `M${f1(fx - 5)},${f1(y + 3.6)}a5,1.9 0 1,0 10,0a5,1.9 0 1,0 -10,0Z`;
  for (const px of [x + 2, x + w - 3]) d += rect(px, y - 9, 1.1, 9);
  return d;
}

const WATER_HUTS = {
  shapes: [
    hut(306, 302, 26, 10, 7),
    hut(924, 301, 24, 10, 7),
    raft(150, 313, 100, 51),
    hut(194, 313, 20, 9, 0),
    raft(420, 320, 86, 53),
    hut(448, 320, 22, 10, 0),
  ].join(''),
  lights: [rect(315, 294, 7, 4.5), rect(931, 293, 7, 4.5), rect(200, 306, 6, 4), rect(455, 312, 7, 4.5)].join(''),
};

// ---------- cầu Chà Và ----------

const deckTop = (x) => 298 - 38 * smoothstep((x - 990) / 380) - 3 * smoothstep((x - 1300) / 300);
const PIERS = [1052, 1118, 1184, 1250, 1316, 1424, 1494, 1564, 1634, 1704];
const deckBottom = (x) => deckTop(x) + 6.5 + 9 * (gauss(x, 1316, 26) + gauss(x, 1424, 26));

function bridgeShapes() {
  const end = SPAN.x1;
  let d = `M984,${f1(deckTop(984))}`;
  for (let x = 992; x <= end; x += 8) d += `L${x},${f1(deckTop(x))}`;
  for (let x = end; x >= 984; x -= 8) d += `L${x},${f1(deckBottom(x))}`;
  d += 'Z';
  for (const px of PIERS) {
    const y = deckBottom(px);
    d += rect(px - 9, y - 1, 18, 4) + rect(px - 4, y + 2, 8, 306 - y - 2);
  }
  let rail = `M984,${f1(deckTop(984) - 3.4)}`;
  for (let x = 992; x <= end; x += 8) rail += `L${x},${f1(deckTop(x) - 3.4)}`;
  let posts = `M988,${f1(deckTop(988) - 1.6)}`;
  for (let x = 996; x <= end; x += 8) posts += `L${x},${f1(deckTop(x) - 1.6)}`;
  return { deck: d, rail, posts };
}
export const BRIDGE = bridgeShapes();

export const LAMPS = [];
for (let x = 1022; x <= SPAN.x1; x += 52) {
  const top = deckTop(x);
  LAMPS.push({
    post: `M${x},${f1(top - 1)}L${x},${f1(top - 24)}Q${x + 1},${f1(top - 26.5)} ${x + 5.5},${f1(top - 25.4)}`,
    hx: x + 5.6,
    hy: f1(top - 24.2),
    on: lampThreshold(x),
  });
}

// Xe qua cầu: đêm thấy đèn pha trắng, đèn hậu đỏ. v: đơn vị/giây, dấu là chiều chạy.
const ROAD = [992, 1712];
export const CARS = [
  { v: 34, off: 90, body: 'M-3,-.6L-3,-3.4L-1.2,-4L-.6,-7.4L1.2,-7.4L1.4,-4L3.4,-3.4L3.4,-.6Z', len: 3.4 },
  { v: -27, off: 250, body: 'M-7,-.6L-7,-7.6L3,-7.6L3,-6L5.6,-5.4L6.6,-3.4L6.6,-.6Z', len: 6.6 },
  { v: 40, off: 430, body: 'M-5.4,-.6L-5.4,-3.6L-3.4,-3.9L-1.8,-6.4L2,-6.4L3.8,-3.9L5.4,-3.4L5.4,-.6Z', len: 5.4 },
  { v: -36, off: 610, body: 'M-3,-.6L-3,-3.4L-1.2,-4L-.6,-7.4L1.2,-7.4L1.4,-4L3.4,-3.4L3.4,-.6Z', len: 3.4 },
];

// Một lượt xe qua cầu cho Element.animate: trình duyệt tự chạy, không cần tính từng khung hình.
// Hai đầu cầu mờ dần sau rặng cây. start: phần đường đã đi lúc bắt đầu (0 → 1); rest: chỗ đậu khi tranh
// đứng yên.
const CAR_STEPS = 16;
export function carRun(car) {
  const span = ROAD[1] - ROAD[0];
  const dir = car.v > 0 ? 1 : -1;
  const frames = Array.from({ length: CAR_STEPS + 1 }, (_, i) => {
    const x = dir > 0 ? ROAD[0] + (span * i) / CAR_STEPS : ROAD[1] - (span * i) / CAR_STEPS;
    return { transform: `translate(${f1(x)}px, ${f1(deckTop(x) - 2.4)}px) scaleX(${dir})`, opacity: i === 0 || i === CAR_STEPS ? 0 : 1 };
  });
  const start = car.off / span;
  return { frames, seconds: span / Math.abs(car.v), start, rest: frames[Math.round(start * CAR_STEPS)].transform };
}

// ---------- tiền cảnh: lau sậy, ghe ----------

function reeds(seed, x0, x1, tallSide) {
  const rand = rng(seed);
  const y = VIEW.h + 2;
  let d = '';
  for (let i = 0; i < 34; i++) {
    const bx = x0 + rand() * (x1 - x0);
    const toward = tallSide === 'left' ? 1 - (bx - x0) / (x1 - x0) : (bx - x0) / (x1 - x0);
    const h = 34 + toward * 58 + rand() * 20;
    const lean = (rand() - 0.5) * 28 + (tallSide === 'left' ? 6 : -6);
    d += `M${f1(bx - 1.8)},${y}Q${f1(bx + lean * 0.35)},${f1(y - h * 0.6)} ${f1(bx + lean)},${f1(y - h)}Q${f1(bx + lean * 0.35 + 1.5)},${f1(y - h * 0.6)} ${f1(bx + 1.8)},${y}Z`;
  }
  return d;
}
export const REEDS = reeds(61, -60, 140, 'left') + reeds(67, 1460, 1660, 'right');

export const BOAT = {
  hull: 'M-40,-5Q-36,2 -22,5L24,5Q36,3 40,-6Q30,-1 18,0L-20,0Q-32,-1 -40,-5Z',
  canopy: 'M-14,0Q-12,-13 2,-14Q14,-13 15,0Z',
  rower: 'M25.5,0L26.6,-15L29.4,-15L30.2,0ZM21.6,-14.6L28,-22.6L34.4,-14.6Z',
  oar: 'M31,-12L13,9',
};

export const SAILBOAT = 'M-26,-3Q-20,3 -8,4L14,4Q22,2 26,-4Q16,-1 6,-1L-14,-1Q-22,-1 -26,-3ZM-2,-2L-1,-34Q11,-24 15,-4Q6,-3 -2,-2Z';

export const BIRDS = [
  [0, 0, 1],
  [15, -7, 0.85],
  [29, 1, 0.9],
  [11, 9, 0.75],
  [-14, 6, 0.8],
];
export const BIRD_PATH = 'M-6,0Q-3,-3.4 0,0Q3,-3.4 6,0';

// ---------- trời, nước ----------

// STARS[0]: sao nhỏ, sáng đều. Ba nhóm sau: sao lớn hơn, mỗi nhóm nhấp nháy một nhịp.
export const STARS = (() => {
  const rand = rng(83);
  const sets = ['', '', '', ''];
  for (let i = 0; i < 130; i++) {
    const x = rand() * W;
    const y = 4 + 252 * rand() ** 1.35;
    const r = 0.45 + rand() ** 3 * 1.35;
    sets[r > 0.56 ? 1 + (i % 3) : 0] += dot(x, y, r);
  }
  return sets;
})();

// Gợn nước: ba dải xa, giữa, gần. Gần thì nét dài, dày và trôi nhanh hơn (tốc độ ở nowMotion.js).
export const SHIMMER = (() => {
  const rand = rng(97);
  const sets = ['', '', ''];
  for (let i = 0; i < 27; i++) {
    const near = (i % 3) / 3 + rand() / 3;
    const y = 307 + near ** 1.15 * (VIEW.h - 314);
    sets[i % 3] += `M${f1(SPAN.x0 + rand() * SPAN.w)},${f1(y)}h${f1(16 + near * 78 + rand() * 20)}`;
  }
  return sets;
})();

// Vệt sáng dưới mặt trời / trăng: nhiều nét ngang ngắn, xa thì nhỏ và sát nhau, gần thì dài và thưa.
// Chia xen kẽ thành ba nhóm lấp lánh lệch nhịp.
export const GLITTER = (() => {
  const rand = rng(101);
  const sets = ['', '', ''];
  let y = 303.5;
  for (let i = 0; y < VIEW.h - 2; i++) {
    const depth = (y - 300) / 118;
    const w = (3 + depth * 34) * (0.45 + rand() * 0.8);
    const x = (rand() - 0.5) * (2 + depth * 16);
    sets[i % 3] += rect(x - w / 2, y, w, 0.8 + depth * 0.9);
    y += 2.2 + depth * 6 * (0.6 + rand() * 0.8);
  }
  return sets;
})();

// Mép giấy xé: giấy ở trên, mép rách ở dưới (khung 1600×40, kéo giãn theo bề ngang).
function tear(seed) {
  const rand = rng(seed);
  const pts = [];
  for (let x = 0; x < 1600; x += 6 + rand() * 11) {
    pts.push([x, 17 + 5 * Math.sin(x / 170 + 0.6) + 3 * Math.sin(x / 47 + 2) + (rand() - 0.5) * 6]);
  }
  pts.push([1600, 17 + 5 * Math.sin(1600 / 170 + 0.6)]);
  // lố ra ngoài khung mỗi bên 8 đơn vị, kẻo màn có tỉ lệ lẻ (1,5×) để hở một vạch nền ở rìa
  pts.unshift([-8, pts[0][1]]);
  pts.push([1608, pts[pts.length - 1][1]]);
  const edge = (dy) =>
    pts
      .slice()
      .reverse()
      .map(([x, y]) => `L${f1(x)},${f1(y + dy)}`)
      .join('');
  return { paper: `M-8,0H1608${edge(0)}Z`, fiber: `M-8,0H1608${edge(2.6)}Z` };
}
export const TEAR_TOP = tear(113);
export const TEAR_BOTTOM = tear(127);

export const LAYERS = {
  distant: silhouette(SPAN.x0, SPAN.x1, 8, distantTop),
  nuiNua: silhouette(96, 1206, 3, nuiNuaTop),
  hill: silhouette(SPAN.x0, 1150, 3, hillTop),
  shore: silhouette(SPAN.x0, 1060, 3, shoreTop, 305),
  nipa: nipaCluster(88, 296, 71) + nipaCluster(478, 297, 73, 0.9) + nipaCluster(1008, 300, 79, 1.1) + nipaCluster(268, 297, 83, 0.8),
  villagePalms: arecaPalm(118, 293, 40, -3, 151) + arecaPalm(300, 293, 44, 4, 157) + arecaPalm(446, 293, 36, -3, 163) + arecaPalm(1000, 296, 36, 4, 167),
  temple: TEMPLE,
  houses: HOUSES,
  water: WATER_HUTS,
};

// ---------- đường chân trời cho mặt trời, trăng ----------
// Ở độ cao 0° thiên thể nằm ngay sau sống núi gần nhất rồi nhô lên dần, thay vì khuất sau núi cả
// tiếng đồng hồ (màn hình hẹp chỉ thấy một phần, nơi núi Nứa cao nhất). Mỗi lớp lấy đỉnh cao nhất
// trong khoảng ±140 đơn vị rồi làm mượt, để thiên thể không lượn theo từng mỏm núi khi đi ngang.

const TEMPLE_TOP = [
  [660, 760, 219],
  [630, 790, 243],
  [575, 845, 261],
];

const landTop = (x) => {
  let top = HZ;
  for (const [a, b, y] of TEMPLE_TOP) if (x >= a && x <= b) top = Math.min(top, y);
  if (x >= 984) top = Math.min(top, deckTop(x) - 4);
  return top;
};

const RISE_STEP = 10;
function riseLine(topAt) {
  const raw = [];
  for (let x = 0; x <= W; x += RISE_STEP) raw.push(Math.min(HZ, topAt(x)));
  const win = 14; // ±140 đơn vị
  const peak = raw.map((_, i) => Math.min(...raw.slice(Math.max(0, i - win), i + win + 1)));
  return peak.map((_, i) => {
    const part = peak.slice(Math.max(0, i - 6), i + 7);
    return part.reduce((s, v) => s + v, 0) / part.length;
  });
}

const RISE_LINES = [
  [DEPTH.distant, riseLine(distantTop)],
  [DEPTH.nuiNua, riseLine((x) => (x >= 96 && x <= 1206 ? nuiNuaTop(x) : HZ))],
  [DEPTH.hill, riseLine((x) => (x <= 1150 ? hillTop(x) : HZ))],
  [DEPTH.land, riseLine(landTop)],
];

// x tính trong khung nhìn; shift là độ dịch ngang của mặt đất trong khung nhìn đó.
export function riseLineAt(x, shift = 0) {
  let top = HZ;
  for (const [depth, line] of RISE_LINES) {
    const u = Math.max(0, Math.min(line.length - 1.001, (x - shift * depth) / RISE_STEP));
    const i = Math.floor(u);
    top = Math.min(top, line[i] + (line[i + 1] - line[i]) * (u - i));
  }
  return top;
}

// ---------- mặt trăng ----------

export const MOON_R = 14;

// Phần sáng của mặt trăng, phía sáng quay về +x (xoay cả nhóm để hướng về mặt trời).
export function moonLitPath(r, elong) {
  const c = Math.cos((elong * Math.PI) / 180);
  const rx = Math.max(0.01, r * Math.abs(c));
  return `M0,${-r}A${r},${r} 0 0 1 0,${r}A${rx.toFixed(2)},${r} 0 0 ${c < 0 ? 1 : 0} 0,${-r}Z`;
}

// ---------- bảng màu theo độ cao mặt trời ----------
// Mỗi mốc có màu buổi chiều (c) và phần khác đi lúc bình minh (dawn). Giữa hai mốc thì nội suy.
// Trưa (trên 22°) và nửa đêm (dưới −18°) hai bản trùng nhau, nên đổi sáng/chiều không bị giật.

const KEYS = [
  {
    alt: -18,
    c: { sky0: '#0B1533', sky1: '#172A56', sky2: '#30477A', far: '#253A66', hill: '#182748', roof: '#1D2744', wall: '#2A3657', shore: '#111C36', near: '#101A34', fore: '#080E1E', water0: '#253C6A', water1: '#0D1834', glitter: '#E9E1C7', sun: '#F28A3E', ship: '#40537A', shipHi: '#5A6E98', foam: '#D6E2F2' },
    s: { stars: 1, glow: 1, birds: 0, hglow: 0 },
  },
  {
    alt: -12,
    c: { sky0: '#111E40', sky1: '#283865', sky2: '#545A86', far: '#2F3D66', hill: '#202C50', roof: '#222B4C', wall: '#303B60', shore: '#17213F', near: '#151F3C', fore: '#0A1022', water0: '#33436F', water1: '#121B3A', glitter: '#E9E1C7', sun: '#F28A3E', ship: '#475882', shipHi: '#63749E', foam: '#DCE3F0' },
    dawn: { sky0: '#122042', sky1: '#2C3F6B', sky2: '#586994' },
    s: { stars: 0.75, glow: 1, birds: 0, hglow: 0.15 },
  },
  {
    alt: -6,
    c: { sky0: '#1F3262', sky1: '#5D5684', sky2: '#C98068', far: '#4E4E6E', hill: '#3C3E58', roof: '#3A3049', wall: '#463F5A', shore: '#26273C', near: '#232439', fore: '#14152A', water0: '#6A5F82', water1: '#22253C', glitter: '#F2C9A0', sun: '#F28A3E', ship: '#565A7C', shipHi: '#747699', foam: '#F2DCCB' },
    dawn: { sky0: '#243F6E', sky1: '#7A7CA6', sky2: '#DFA08A', far: '#56597A', water0: '#747A9E' },
    s: { stars: 0.28, glow: 0.9, birds: 0.55, hglow: 0.7 },
  },
  {
    alt: -1.5,
    c: { sky0: '#3F6496', sky1: '#C78E80', sky2: '#F09B5E', far: '#8C7E92', hill: '#6E6276', roof: '#7A4236', wall: '#9C8072', shore: '#41394A', near: '#3B3445', fore: '#221D2B', water0: '#CB8E74', water1: '#4E4560', glitter: '#FFD08A', sun: '#F28A3E', ship: '#696880', shipHi: '#938A97', foam: '#FFE9D0' },
    dawn: { sky0: '#4E77AB', sky1: '#DDAA9C', sky2: '#F5BC88', far: '#9A93A8', hill: '#757087', water0: '#D3A99D' },
    s: { stars: 0, glow: 0.55, birds: 1, hglow: 1 },
  },
  {
    alt: 3,
    c: { sky0: '#6E9CCB', sky1: '#E8BF96', sky2: '#F7CF96', far: '#ACA5A2', hill: '#84907E', roof: '#9A4D37', wall: '#C7AE8C', shore: '#55614F', near: '#5B584F', fore: '#2E3029', water0: '#D7B99A', water1: '#6F8A88', glitter: '#FFE2A8', sun: '#F7B25A', ship: '#76828A', shipHi: '#A5A9A8', foam: '#FFF6E4' },
    dawn: { sky0: '#78A5D0', sky1: '#EBCDB6', sky2: '#F6DDBC', far: '#B3B0AE', water0: '#D9C6B3' },
    s: { stars: 0, glow: 0.12, birds: 0.85, hglow: 0.75 },
  },
  {
    alt: 9,
    c: { sky0: '#8DB6D8', sky1: '#DDDCCC', sky2: '#F1E4C6', far: '#B7BDB4', hill: '#8FA28C', roof: '#A2523A', wall: '#D4C1A0', shore: '#627561', near: '#696960', fore: '#333A30', water0: '#C7CDBE', water1: '#7EA0A0', glitter: '#FFF0CC', sun: '#FBD487', ship: '#7D909C', shipHi: '#AEBABF', foam: '#FFFCF2' },
    s: { stars: 0, glow: 0, birds: 0.15, hglow: 0.2 },
  },
  {
    alt: 22,
    c: { sky0: '#9CC2DE', sky1: '#D2E2E6', sky2: '#EEEADB', far: '#BCC9BF', hill: '#95AB94', roof: '#A8553A', wall: '#DCCBA9', shore: '#6B826B', near: '#737570', fore: '#39433A', water0: '#B9CFCB', water1: '#7FA6A7', glitter: '#FFFFFF', sun: '#FFE7B0', ship: '#8497A3', shipHi: '#B4C2C8', foam: '#FFFFFF' },
    s: { stars: 0, glow: 0, birds: 0, hglow: 0 },
  },
];

// Đêm có trăng thì cảnh ngả bạc và sáng hơn; đích của phép pha khi trăng tròn và lên cao.
const MOONLIT = {
  sky0: '#15294F', sky1: '#2B4878', sky2: '#5575A6', far: '#3B5686', hill: '#273C64', roof: '#33425F', wall: '#4A5A7C',
  shore: '#1B2A4B', near: '#1A2745', water0: '#456696', water1: '#152648', ship: '#5A6F96', shipHi: '#8094B8',
};

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const PARSED = KEYS.map((k) => {
  const dusk = {};
  const dawn = {};
  for (const name of Object.keys(k.c)) {
    dusk[name] = hexToRgb(k.c[name]);
    dawn[name] = hexToRgb((k.dawn && k.dawn[name]) || k.c[name]);
  }
  return { alt: k.alt, dusk, dawn, s: k.s };
});
const MOONLIT_RGB = Object.fromEntries(Object.entries(MOONLIT).map(([name, hex]) => [name, hexToRgb(hex)]));

export const mixRgb = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const scaleRgb = (c, k) => c.map((v) => Math.min(255, v * k));
export const rgbCss = (c) => `rgb(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])})`;

// moonlight ∈ [0, 1]: trăng tròn cỡ nào, cao cỡ nào, trời tối cỡ nào.
// → { colors: { tên: [r, g, b] }, stars, glow, birds, hglow }
export function paletteAt(alt, morning, moonlight = 0) {
  const a = Math.max(KEYS[0].alt, Math.min(KEYS[KEYS.length - 1].alt, alt));
  let i = 0;
  while (i < PARSED.length - 2 && a > PARSED[i + 1].alt) i++;
  const k0 = PARSED[i];
  const k1 = PARSED[i + 1];
  const t = (a - k0.alt) / (k1.alt - k0.alt);
  const side = morning ? 'dawn' : 'dusk';
  const colors = {};
  for (const name of Object.keys(k0.dusk)) colors[name] = mixRgb(k0[side][name], k1[side][name], t);
  if (moonlight > 0) {
    for (const name of Object.keys(MOONLIT_RGB)) colors[name] = mixRgb(colors[name], MOONLIT_RGB[name], moonlight);
  }
  colors.distant = mixRgb(colors.sky2, colors.far, 0.45);
  colors.farmist = mixRgb(colors.far, colors.sky2, 0.5);
  colors.trim = mixRgb(colors.wall, [255, 252, 240], 0.32 * Math.max(0, Math.min(1, (a + 9) / 12)) + 0.08);
  colors.house = mixRgb(colors.wall, colors.shore, 0.35);
  colors.houseRoof = mixRgb(colors.roof, colors.shore, 0.35);
  colors.shipLo = scaleRgb(colors.ship, 0.82);
  colors.shipTop = scaleRgb(colors.shipHi, 1.16);
  const s = {};
  for (const name of Object.keys(k0.s)) s[name] = k0.s[name] + (k1.s[name] - k0.s[name]) * t;
  // chữ trên mặt nước: ban ngày trắng như bọt sóng, đêm ngả vàng như ánh đèn hắt xuống
  colors.script = mixRgb(colors.foam, [255, 238, 200], 0.8 * s.glow);
  return { colors, ...s };
}
