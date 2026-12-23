// Hình và bảng màu cho ô cửa "Long Sơn lúc này" ở footer.
// Tranh cắt giấy nhiều lớp, vẽ bằng SVG trong khung 1600×400, mặt nước bắt đầu ở y = 300:
// trời → dãy núi xa → núi Nứa → rặng cây → Nhà Lớn, bờ đước, chòi, bè hàu → cầu Chà Và → nước →
// lau sậy tiền cảnh. Mọi hình sinh một lần khi nạp module (hạt ngẫu nhiên cố định), nên lần nào
// mở trang cũng y như nhau. Màu không nằm trong hình: mỗi lớp tô bằng một biến CSS (--now-*),
// paletteAt() tính biến theo độ cao mặt trời.
// Bố cục chừa phần giữa (x ≈ 450–1150) cho Nhà Lớn và đầu cầu: màn hình hẹp chỉ thấy phần đó.

export const VIEW = { w: 1600, h: 400, horizon: 300 };
const W = VIEW.w;
const HZ = VIEW.horizon;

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
const smoothstep = (t) => {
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
const hillTop = canopy(17, -24, 1150, hillBase, (x, r) => (hillTaper(x) > 0.05 ? (6 + r * 7) * hillTaper(x) : 0), 7, 14);

// ---------- bờ đảo: rặng đước, dừa nước ----------

const TEMPLE_FRONT = [588, 832];
const shoreBase = (x) => 293.5 + 1.2 * Math.sin(x / 37) + 0.8 * Math.sin(x / 13) + 9 * smoothstep((x - 1000) / 60);
const shoreTop = canopy(
  29,
  -20,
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

function roof(xL, xR, yE, yR, tip) {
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

function ridgeBeam(xL, xR, yR) {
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

const rect = (x, y, w, h) => `M${f1(x)},${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`;

const TEMPLE = {
  walls: [rect(652, 258, 116, 34), rect(678, 234, 64, 16), rect(590, 270, 56, 22), rect(774, 270, 56, 22), rect(572, 289, 276, 5)].join(''),
  eaveShade: [rect(652, 263, 116, 4), rect(590, 275, 56, 3), rect(774, 275, 56, 3)].join(''),
  roofs: [
    roof(640, 780, 264, 245, 10),
    roof(668, 752, 238, 221, 8),
    roof(582, 654, 276, 263, 7),
    roof(766, 838, 276, 263, 7),
  ].join(''),
  ridges: [ridgeBeam(640, 780, 245), ridgeBeam(668, 752, 221), ridgeBeam(582, 654, 263), ridgeBeam(766, 838, 263)].join(''),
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
  palms: arecaPalm(566, 294, 58, -4, 41) + arecaPalm(856, 294, 50, 5, 43) + arecaPalm(872, 295, 38, 3, 47),
};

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
    raft(150, 311, 100, 51),
    hut(194, 311, 20, 9, 0),
    raft(420, 318, 86, 53),
    hut(448, 318, 22, 10, 0),
  ].join(''),
  lights: [rect(315, 294, 7, 4.5), rect(931, 293, 7, 4.5), rect(200, 304, 6, 4), rect(455, 310, 7, 4.5)].join(''),
};

const VILLAGE_LIGHTS = [70, 128, 236, 384, 512, 896, 968].map((x, i) => ({ x, y: 291 + (i % 3) * 0.8, r: 1.1 + (i % 2) * 0.3 }));

// ---------- cầu Chà Và ----------

export const deckTop = (x) => 298 - 38 * smoothstep((x - 990) / 380) - 3 * smoothstep((x - 1300) / 300);
const PIERS = [1052, 1118, 1184, 1250, 1316, 1424, 1494, 1564];
const deckBottom = (x) => deckTop(x) + 6.5 + 9 * (gauss(x, 1316, 26) + gauss(x, 1424, 26));

function bridgeShapes() {
  let d = `M984,${f1(deckTop(984))}`;
  for (let x = 992; x <= 1616; x += 8) d += `L${x},${f1(deckTop(x))}`;
  for (let x = 1616; x >= 984; x -= 8) d += `L${x},${f1(deckBottom(x))}`;
  d += 'Z';
  for (const px of PIERS) {
    const y = deckBottom(px);
    d += rect(px - 9, y - 1, 18, 4) + rect(px - 4, y + 2, 8, 306 - y - 2);
  }
  let rail = `M984,${f1(deckTop(984) - 3.4)}`;
  for (let x = 992; x <= 1616; x += 8) rail += `L${x},${f1(deckTop(x) - 3.4)}`;
  let posts = `M988,${f1(deckTop(988) - 1.6)}`;
  for (let x = 996; x <= 1616; x += 8) posts += `L${x},${f1(deckTop(x) - 1.6)}`;
  return { deck: d, rail, posts };
}
export const BRIDGE = bridgeShapes();

export const LAMPS = [];
for (let x = 1022; x <= 1600; x += 52) {
  const top = deckTop(x);
  LAMPS.push({
    post: `M${x},${f1(top - 1)}L${x},${f1(top - 24)}Q${x + 1},${f1(top - 26.5)} ${x + 5.5},${f1(top - 25.4)}`,
    hx: x + 5.6,
    hy: f1(top - 24.2),
  });
}

// ---------- tiền cảnh: lau sậy, ghe ----------

function reeds(seed, x0, x1, tallSide) {
  const rand = rng(seed);
  let d = '';
  for (let i = 0; i < 30; i++) {
    const bx = x0 + rand() * (x1 - x0);
    const toward = tallSide === 'left' ? 1 - (bx - x0) / (x1 - x0) : (bx - x0) / (x1 - x0);
    const h = 26 + toward * 50 + rand() * 18;
    const lean = (rand() - 0.5) * 26 + (tallSide === 'left' ? 6 : -6);
    d += `M${f1(bx - 1.7)},402Q${f1(bx + lean * 0.35)},${f1(402 - h * 0.6)} ${f1(bx + lean)},${f1(402 - h)}Q${f1(bx + lean * 0.35 + 1.4)},${f1(402 - h * 0.6)} ${f1(bx + 1.7)},402Z`;
  }
  return d;
}
export const REEDS = reeds(61, -12, 150, 'left') + reeds(67, 1450, 1612, 'right');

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

export const STARS = (() => {
  const rand = rng(83);
  const list = [];
  for (let i = 0; i < 120; i++) {
    list.push({
      x: f1(rand() * W),
      y: f1(4 + 252 * rand() ** 1.35),
      r: f1(0.45 + rand() ** 3 * 1.35),
      delay: f1(-rand() * 6),
      dur: f1(3 + rand() * 3.5),
    });
  }
  return list;
})();

export const SHIMMER = (() => {
  const rand = rng(97);
  const list = [];
  for (let i = 0; i < 18; i++) {
    const y = 306 + rand() ** 0.8 * 88;
    const near = (y - 300) / 100;
    list.push({
      x: f1(rand() * W),
      y: f1(y),
      len: f1(16 + near * 70 + rand() * 20),
      w: f1(0.7 + near * 0.8),
      o: f1(0.12 + rand() * 0.16),
      delay: f1(-rand() * 7),
      dur: f1(5 + rand() * 4),
    });
  }
  return list;
})();

// Vệt sáng dưới mặt trời / trăng: nhiều nét ngang ngắn, xa thì nhỏ và sát nhau, gần thì dài và thưa.
export const GLITTER = (() => {
  const rand = rng(101);
  const list = [];
  let y = 303.5;
  for (let i = 0; y < 398; i++) {
    const depth = (y - 300) / 100;
    const w = (3 + depth * 34) * (0.45 + rand() * 0.8);
    const spread = 2 + depth * 16;
    list.push({
      x: f1((rand() - 0.5) * spread - w / 2),
      y: f1(y),
      w: f1(w),
      h: f1(0.8 + depth * 0.9),
      o: f1(0.55 + rand() * 0.45),
      delay: f1(-rand() * 3),
    });
    y += 2.2 + depth * 6 * (0.6 + rand() * 0.8);
  }
  return list;
})();

// Mép giấy xé: giấy ở trên, mép rách ở dưới (khung 1600×40, kéo giãn theo bề ngang).
function tear(seed) {
  const rand = rng(seed);
  const pts = [];
  for (let x = 0; x < 1600; x += 6 + rand() * 11) {
    pts.push([x, 17 + 5 * Math.sin(x / 170 + 0.6) + 3 * Math.sin(x / 47 + 2) + (rand() - 0.5) * 6]);
  }
  pts.push([1600, 17 + 5 * Math.sin(1600 / 170 + 0.6)]);
  const edge = (dy) =>
    pts
      .slice()
      .reverse()
      .map(([x, y]) => `L${f1(x)},${f1(y + dy)}`)
      .join('');
  return { paper: `M0,0L1600,0${edge(0)}Z`, fiber: `M0,0L1600,0${edge(2.6)}Z` };
}
export const TEAR_TOP = tear(113);
export const TEAR_BOTTOM = tear(127);

export const LAYERS = {
  distant: silhouette(-24, 1624, 8, distantTop),
  nuiNua: silhouette(96, 1206, 3, nuiNuaTop),
  hill: silhouette(-24, 1150, 3, hillTop),
  shore: silhouette(-24, 1060, 3, shoreTop, 305),
  nipa: nipaCluster(88, 296, 71) + nipaCluster(478, 297, 73, 0.9) + nipaCluster(1008, 300, 79, 1.1) + nipaCluster(268, 297, 83, 0.8),
  temple: TEMPLE,
  water: WATER_HUTS,
  village: VILLAGE_LIGHTS,
};

// ---------- đường chân trời cho mặt trời, trăng ----------
// Ở độ cao 0° thiên thể nằm ngay sau sống núi gần nhất rồi nhô lên dần, thay vì khuất sau núi cả
// tiếng đồng hồ (màn hình hẹp chỉ thấy phần giữa, nơi núi Nứa cao nhất). Lấy đỉnh cao nhất trong
// khoảng ±140 đơn vị rồi làm mượt, để thiên thể không lượn theo từng mỏm núi khi đi ngang.

const TEMPLE_TOP = [
  [660, 760, 219],
  [630, 790, 243],
  [575, 845, 261],
];

function skylineAt(x) {
  let top = Math.min(HZ, distantTop(x));
  if (x >= 96 && x <= 1206) top = Math.min(top, nuiNuaTop(x));
  if (x >= -24 && x <= 1150) top = Math.min(top, hillTop(x));
  for (const [a, b, y] of TEMPLE_TOP) if (x >= a && x <= b) top = Math.min(top, y);
  if (x >= 984) top = Math.min(top, deckTop(x) - 4);
  return top;
}

const RISE_STEP = 10;
const RISE_LINE = (() => {
  const raw = [];
  for (let x = 0; x <= W; x += RISE_STEP) raw.push(skylineAt(x));
  const win = 14; // ±140 đơn vị
  const peak = raw.map((_, i) => Math.min(...raw.slice(Math.max(0, i - win), i + win + 1)));
  return peak.map((_, i) => {
    const part = peak.slice(Math.max(0, i - 6), i + 7);
    return part.reduce((s, v) => s + v, 0) / part.length;
  });
})();

export function riseLineAt(x) {
  const u = Math.max(0, Math.min(RISE_LINE.length - 1.001, x / RISE_STEP));
  const i = Math.floor(u);
  return RISE_LINE[i] + (RISE_LINE[i + 1] - RISE_LINE[i]) * (u - i);
}

// ---------- mặt trăng ----------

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
    c: { sky0: '#0A1124', sky1: '#121D3B', sky2: '#1E2B50', far: '#1B2644', hill: '#151E37', roof: '#121A2F', wall: '#19213A', shore: '#0F1629', near: '#0D1426', fore: '#080D1A', water0: '#1A2648', water1: '#090E1E', glitter: '#E9E1C7', sun: '#F28A3E' },
    s: { stars: 1, glow: 1, birds: 0, hglow: 0 },
  },
  {
    alt: -12,
    c: { sky0: '#0F1932', sky1: '#232F57', sky2: '#4A4C74', far: '#283252', hill: '#1E2744', roof: '#19213B', wall: '#222B47', shore: '#141B32', near: '#121930', fore: '#0A0F1E', water0: '#29355C', water1: '#0E1428', glitter: '#E9E1C7', sun: '#F28A3E' },
    dawn: { sky0: '#101C38', sky1: '#27375F', sky2: '#4F5C86' },
    s: { stars: 0.75, glow: 1, birds: 0, hglow: 0.15 },
  },
  {
    alt: -6,
    c: { sky0: '#1F3262', sky1: '#5D5684', sky2: '#C98068', far: '#4E4E6E', hill: '#3C3E58', roof: '#3A3049', wall: '#463F5A', shore: '#26273C', near: '#232439', fore: '#14152A', water0: '#6A5F82', water1: '#22253C', glitter: '#F2C9A0', sun: '#F28A3E' },
    dawn: { sky0: '#243F6E', sky1: '#7A7CA6', sky2: '#DFA08A', far: '#56597A', water0: '#747A9E' },
    s: { stars: 0.28, glow: 0.9, birds: 0.55, hglow: 0.7 },
  },
  {
    alt: -1.5,
    c: { sky0: '#3F6496', sky1: '#C78E80', sky2: '#F09B5E', far: '#8C7E92', hill: '#6E6276', roof: '#7A4236', wall: '#9C8072', shore: '#41394A', near: '#3B3445', fore: '#221D2B', water0: '#CB8E74', water1: '#4E4560', glitter: '#FFD08A', sun: '#F28A3E' },
    dawn: { sky0: '#4E77AB', sky1: '#DDAA9C', sky2: '#F5BC88', far: '#9A93A8', hill: '#757087', water0: '#D3A99D' },
    s: { stars: 0, glow: 0.55, birds: 1, hglow: 1 },
  },
  {
    alt: 3,
    c: { sky0: '#6E9CCB', sky1: '#E8BF96', sky2: '#F7CF96', far: '#ACA5A2', hill: '#84907E', roof: '#9A4D37', wall: '#C7AE8C', shore: '#55614F', near: '#5B584F', fore: '#2E3029', water0: '#D7B99A', water1: '#6F8A88', glitter: '#FFE2A8', sun: '#F7B25A' },
    dawn: { sky0: '#78A5D0', sky1: '#EBCDB6', sky2: '#F6DDBC', far: '#B3B0AE', water0: '#D9C6B3' },
    s: { stars: 0, glow: 0.12, birds: 0.85, hglow: 0.75 },
  },
  {
    alt: 9,
    c: { sky0: '#8DB6D8', sky1: '#DDDCCC', sky2: '#F1E4C6', far: '#B7BDB4', hill: '#8FA28C', roof: '#A2523A', wall: '#D4C1A0', shore: '#627561', near: '#696960', fore: '#333A30', water0: '#C7CDBE', water1: '#7EA0A0', glitter: '#FFF0CC', sun: '#FBD487' },
    s: { stars: 0, glow: 0, birds: 0.15, hglow: 0.2 },
  },
  {
    alt: 22,
    c: { sky0: '#9CC2DE', sky1: '#D2E2E6', sky2: '#EEEADB', far: '#BCC9BF', hill: '#95AB94', roof: '#A8553A', wall: '#DCCBA9', shore: '#6B826B', near: '#737570', fore: '#39433A', water0: '#B9CFCB', water1: '#86AAAA', glitter: '#FFFFFF', sun: '#FFE7B0' },
    s: { stars: 0, glow: 0, birds: 0, hglow: 0 },
  },
];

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

const mixRgb = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const rgbCss = (c) => `rgb(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])})`;

// → { colors: { tên: [r, g, b] }, stars, glow, birds, hglow }
export function paletteAt(alt, morning) {
  const a = Math.max(KEYS[0].alt, Math.min(KEYS[KEYS.length - 1].alt, alt));
  let i = 0;
  while (i < PARSED.length - 2 && a > PARSED[i + 1].alt) i++;
  const k0 = PARSED[i];
  const k1 = PARSED[i + 1];
  const t = (a - k0.alt) / (k1.alt - k0.alt);
  const side = morning ? 'dawn' : 'dusk';
  const colors = {};
  for (const name of Object.keys(k0.dusk)) colors[name] = mixRgb(k0[side][name], k1[side][name], t);
  colors.distant = mixRgb(colors.sky2, colors.far, 0.45);
  colors.farmist = mixRgb(colors.far, colors.sky2, 0.5);
  const s = {};
  for (const name of Object.keys(k0.s)) s[name] = k0.s[name] + (k1.s[name] - k0.s[name]) * t;
  return { colors, ...s };
}

export { mixRgb };
