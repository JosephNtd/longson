export const MAP_W = 2442;
export const MAP_H = 1569;
export const FOV_Y = (44 * Math.PI) / 180;
export const BASE_DIST = 2050;
export const DEM_HEIGHT_SCALE = 0.0;

export const OVERVIEW_CAM = { x: 1221, y: 784, zoom: 1.0, tilt: 12, yaw: 0 };

export const MERCATOR_CAL = {
  sx: 7499630.3045,
  tx: -5979696.7341,
  sy: 7499630.3045,
  ty: -3530146.4784
};

export function latLngToMapXY(lat, lng) {
  const mx = (lng + 180) / 360;
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const my = 0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI);
  return {
    x: Math.round((MERCATOR_CAL.sx * mx + MERCATOR_CAL.tx) * 10) / 10,
    y: Math.round((MERCATOR_CAL.sy * my + MERCATOR_CAL.ty) * 10) / 10
  };
}

export function mapXYToLatLng(x, y) {
  const mx = (x - MERCATOR_CAL.tx) / MERCATOR_CAL.sx;
  const my = (y - MERCATOR_CAL.ty) / MERCATOR_CAL.sy;
  const lng = mx * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - 2 * my))) * 180) / Math.PI;
  return {
    lat: Math.round(lat * 1e6) / 1e6,
    lng: Math.round(lng * 1e6) / 1e6
  };
}

// Ký hiệu bán cầu: tiếng Việt B/N/Đ/T, tiếng Anh N/S/E/W.
const HEMI_LETTERS = {
  vi: { n: 'B', s: 'N', e: 'Đ', w: 'T' },
  en: { n: 'N', s: 'S', e: 'E', w: 'W' }
};

export function formatDMS(lat, lng, lang = 'vi') {
  const L = HEMI_LETTERS[lang] || HEMI_LETTERS.vi;
  const part = (val, pos, neg) => {
    const hemi = val >= 0 ? pos : neg;
    const v = Math.abs(val);
    let d = Math.floor(v);
    const mFloat = (v - d) * 60;
    let m = Math.floor(mFloat);
    let s = Math.round((mFloat - m) * 60);
    if (s === 60) { s = 0; m += 1; }
    if (m === 60) { m = 0; d += 1; }
    return `${d}°${String(m).padStart(2, '0')}′${String(s).padStart(2, '0')}″${hemi}`;
  };
  return `${part(lat, L.n, L.s)} · ${part(lng, L.e, L.w)}`;
}

// text là tên tiếng Việt; bản tiếng Anh nằm ở config/mapI18n.js (regions).
export const REGION_LABELS = [
  { text: 'Vịnh Gành Rái', x: 440, y: 1280, cls: 'serif-water' },
  { text: 'Sông Chà Và', x: 1595, y: 905, cls: 'serif-water' },
  { text: 'Đảo Gò Găng', x: 1875, y: 1140, cls: 'serif-water' },
  { text: 'XÃ ĐẢO LONG SƠN', x: 1035, y: 1075, cls: 'island-caps' }
];

export const LIGHTING_PRESETS = {
  dawn:    { sky: [0.886, 0.906, 0.914], sun: [0.95, 0.94, 0.90], dir: [0.75, 0.42, -0.50], night: 0.14 },
  morning: { sky: [0.925, 0.906, 0.855], sun: [1.00, 0.98, 0.93], dir: [0.62, 0.58, -0.52], night: 0.0 },
  noon:    { sky: [0.925, 0.902, 0.847], sun: [1.00, 0.99, 0.96], dir: [0.40, 0.82, -0.40], night: 0.0 },
  sunset:  { sky: [0.945, 0.875, 0.792], sun: [1.04, 0.88, 0.74], dir: [-0.75, 0.36, 0.55], night: 0.46 },
  night:   { sky: [0.165, 0.235, 0.365], sun: [0.50, 0.57, 0.74], dir: [-0.35, 0.70, 0.45], night: 1.0 }
};

// Keyframes 24h (giờ thực 0..24) đồng bộ bảng màu với footer "Long Sơn lúc này"
const SKY_HOUR_STOPS = [
  { h: 0.0,  sky: [0.155, 0.220, 0.350], sun: [0.48, 0.55, 0.72], dir: [-0.25, 0.72, 0.42], night: 1.00 },
  { h: 4.5,  sky: [0.190, 0.255, 0.385], sun: [0.54, 0.59, 0.74], dir: [0.60, 0.35, -0.45], night: 0.92 },
  { h: 5.8,  sky: [0.855, 0.865, 0.880], sun: [0.94, 0.90, 0.85], dir: [0.78, 0.34, -0.50], night: 0.24 },
  { h: 7.0,  sky: [0.910, 0.906, 0.878], sun: [0.98, 0.96, 0.91], dir: [0.70, 0.48, -0.52], night: 0.00 },
  { h: 9.5,  sky: [0.925, 0.906, 0.855], sun: [1.00, 0.98, 0.93], dir: [0.55, 0.68, -0.48], night: 0.00 },
  { h: 13.0, sky: [0.925, 0.902, 0.847], sun: [1.00, 0.99, 0.96], dir: [0.22, 0.86, -0.35], night: 0.00 },
  { h: 16.5, sky: [0.940, 0.892, 0.822], sun: [1.03, 0.93, 0.81], dir: [-0.58, 0.52, 0.42], night: 0.14 },
  { h: 17.8, sky: [0.945, 0.865, 0.778], sun: [1.04, 0.86, 0.72], dir: [-0.78, 0.32, 0.55], night: 0.52 },
  { h: 19.0, sky: [0.285, 0.345, 0.475], sun: [0.62, 0.64, 0.76], dir: [-0.55, 0.55, 0.52], night: 0.88 },
  { h: 20.5, sky: [0.165, 0.235, 0.365], sun: [0.50, 0.57, 0.74], dir: [-0.35, 0.70, 0.45], night: 1.00 },
  { h: 24.0, sky: [0.155, 0.220, 0.350], sun: [0.48, 0.55, 0.72], dir: [-0.25, 0.72, 0.42], night: 1.00 }
];

export function computeLightingForHour(hourFloat) {
  const h = ((Number(hourFloat) || 0) % 24 + 24) % 24;
  let a = SKY_HOUR_STOPS[0];
  let b = SKY_HOUR_STOPS[SKY_HOUR_STOPS.length - 1];
  for (let i = 0; i < SKY_HOUR_STOPS.length - 1; i++) {
    if (h >= SKY_HOUR_STOPS[i].h && h <= SKY_HOUR_STOPS[i + 1].h) {
      a = SKY_HOUR_STOPS[i];
      b = SKY_HOUR_STOPS[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, b.h - a.h);
  const rawT = Math.max(0, Math.min(1, (h - a.h) / span));
  const t = rawT * rawT * (3 - 2 * rawT);
  const mix3 = (u, v) => [
    u[0] + (v[0] - u[0]) * t,
    u[1] + (v[1] - u[1]) * t,
    u[2] + (v[2] - u[2]) * t
  ];
  return {
    sky: mix3(a.sky, b.sky),
    sun: mix3(a.sun, b.sun),
    dir: mix3(a.dir, b.dir),
    night: a.night + (b.night - a.night) * t
  };
}

export const CATEGORY_ICONS = {
  'Di tích': '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6.5 L8 2.5 L14 6.5 M3.5 6.5 V12.5 M8 6.5 V12.5 M12.5 6.5 V12.5 M2 12.5 H14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  'Ẩm thực': '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8.5 Q8 13 13.5 8.5 Z M4.5 6.5 Q8 3.5 11.5 6.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  'Thiên nhiên': '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 12.5 L6.2 5 L9.5 10 L11.5 7.2 L14 12.5 Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
  'Check-in': '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="1.25"/><path d="M8 4.8 L9.3 8 L8 11.2 L6.7 8 Z" fill="currentColor"/></svg>'
};

export const CLOUDS = [
  { sprite: 0, x: 280,  y: 1180, z: 0.92, scale: 1.12, vx: 6.2,  vy: -1.4, alpha: 0.80, flipX: false },
  { sprite: 1, x: 1790, y: 1220, z: 0.88, scale: 0.96, vx: 5.4,  vy: -1.2, alpha: 0.82, flipX: false },
  { sprite: 6, x: 1910, y: 380,  z: 0.86, scale: 1.04, vx: 6.8,  vy: -1.5, alpha: 0.78, flipX: false },
  { sprite: 3, x: 420,  y: 240,  z: 0.95, scale: 0.92, vx: 4.9,  vy: -1.0, alpha: 0.78, flipX: false },
  { sprite: 7, x: 1240, y: 1310, z: 0.96, scale: 1.05, vx: 7.1,  vy: -1.7, alpha: 0.84, flipX: false },
  { sprite: 5, x: 1470, y: 195,  z: 1.04, scale: 1.02, vx: 5.9,  vy: -1.3, alpha: 0.74, flipX: false },
  { sprite: 8, x: 750,  y: 1290, z: 0.88, scale: 0.94, vx: 6.4,  vy: -1.4, alpha: 0.78, flipX: false },
  { sprite: 9, x: 1740, y: 740,  z: 0.90, scale: 0.92, vx: 5.1,  vy: -1.1, alpha: 0.76, flipX: true  },
  { sprite: 2, x: 210,  y: 680,  z: 1.00, scale: 0.96, vx: 6.0,  vy: -1.3, alpha: 0.75, flipX: true  },
  { sprite: 4, x: 1080, y: 270,  z: 0.94, scale: 0.88, vx: 5.6,  vy: -1.2, alpha: 0.76, flipX: false }
];

export const BIRDS = Array.from({ length: 11 }, (_, i) => {
  const flock = i < 5 ? 0 : (i < 8 ? 1 : 2);
  const base = [
    { x: 1560, y: 860, vx: 11, vy: -5 },
    { x: 640, y: 1140, vx: 9.5, vy: -3.5 },
    { x: 1120, y: 520, vx: -8.5, vy: 4.0 }
  ][flock];
  return {
    x: base.x + (i % 5) * 24 - 40,
    y: base.y + ((i * 19) % 36) - 18,
    vx: base.vx,
    vy: base.vy,
    phase: i * 1.15,
    span: 4.5 + (i % 3) * 1.1
  };
});

export const SWIM_FISH = [
  ...Array.from({ length: 5 }, (_, i) => ({ cx: 1235, cy: 335, rx: 36, ry: 14, speed: 0.25, phase: i * 0.48, size: 5.2 + (i % 2), dir: 1 })),
  ...Array.from({ length: 5 }, (_, i) => ({ cx: 1625, cy: 545, rx: 24, ry: 32, speed: 0.22, phase: i * 0.42 + 1.1, size: 5.0 + (i % 2), dir: -1 })),
  ...Array.from({ length: 5 }, (_, i) => ({ cx: 1628, cy: 978, rx: 30, ry: 18, speed: 0.24, phase: i * 0.45 + 0.7, size: 5.2 + (i % 2), dir: 1 })),
  ...Array.from({ length: 4 }, (_, i) => ({ cx: 560, cy: 185, rx: 28, ry: 12, speed: 0.26, phase: i * 0.55 + 2.0, size: 4.8 + (i % 2), dir: 1 })),
  ...Array.from({ length: 4 }, (_, i) => ({ cx: 2115, cy: 615, rx: 22, ry: 26, speed: 0.21, phase: i * 0.5 + 0.3, size: 4.9 + (i % 2), dir: -1 })),
  ...Array.from({ length: 4 }, (_, i) => ({ cx: 530, cy: 1295, rx: 46, ry: 20, speed: 0.22, phase: i * 0.46 + 1.4, size: 5.4 + (i % 2), dir: 1 }))
];

export const JUMP_FISH = [
  { x: 1255, y: 345, period: 5.2, offset: 0.4, dx: 18, dy: -4 },
  { x: 1620, y: 565, period: 6.0, offset: 2.1, dx: 12, dy: 14 },
  { x: 1635, y: 972, period: 5.6, offset: 3.7, dx: -14, dy: 6 },
  { x: 585,  y: 195, period: 6.4, offset: 1.5, dx: 16, dy: -5 },
  { x: 565,  y: 1280, period: 5.9, offset: 4.5, dx: 20, dy: -5 }
];

export const LIVING_BOATS = [
  // Ghe gỗ đánh cá Chà Và (mũi đỏ mắt ghe) lướt đúng giữa nhịp thông thuyền cầu Chà Và (đã kiểm chứng water_mask 0/360 chạm bờ)
  { type: 'trawler', x0: 1624, y0: 560,  x1: 1654, y1: 815,  speed: 0.014, phase: 0.12, scale: 0.94, laneOffset: 6.5 },
  // Ghe bầu mui vòm lướt trên vịnh Chà Và phía Nam (cách Làng Bè & bờ bán đảo >= 22px)
  { type: 'sampan',  x0: 1455, y0: 982,  x1: 1622, y1: 962,  speed: 0.012, phase: 0.62, scale: 0.90, laneOffset: 8.5 },
  // Ghe gỗ đánh cá vùng vịnh Tây Nam
  { type: 'trawler', x0: 410,  y0: 1235, x1: 790,  y1: 1295, speed: 0.013, phase: 0.48, scale: 1.02, laneOffset: 12.0 },
  // Ghe bầu mui vòm trên khúc vịnh rộng phía Bắc cầu Chà Và
  { type: 'sampan',  x0: 1618, y0: 578,  x1: 1732, y1: 592,  speed: 0.015, phase: 0.80, scale: 0.90, laneOffset: 8.0 },
  // Ghe gỗ đánh cá lướt qua vùng vịnh Gành Rái rộng phía Nam (đã kiểm chứng water_mask 0/360)
  { type: 'trawler', x0: 1120, y0: 1180, x1: 1460, y1: 1265, speed: 0.011, phase: 0.28, scale: 1.04, laneOffset: 14.0 },
  // Ghe bầu mui vòm trên vịnh Gành Rái giữa
  { type: 'sampan',  x0: 940,  y0: 1215, x1: 1260, y1: 1345, speed: 0.012, phase: 0.74, scale: 0.96, laneOffset: 12.0 }
];

export const SUN_MOTES = Array.from({ length: 24 }, (_, i) => ({
  x: 840 + ((i * 97) % 410),
  y: 540 + ((i * 73) % 360),
  z: 0.04 + (i % 5) * 0.035,
  vx: 3.2 + (i % 3) * 1.1,
  vy: -1.4 + (i % 4) * 0.7,
  phase: i * 0.8,
  r: 1.1 + (i % 3) * 0.45
}));

export const PARALLAX_MIST = [
  { x: 380,  y: 1120, z: 0.55, rx: 210, ry: 85,  vx: 3.4, vy: -0.7, alpha: 0.52 },
  { x: 1140, y: 740,  z: 0.62, rx: 190, ry: 78,  vx: 3.8, vy: -0.9, alpha: 0.44 },
  { x: 1680, y: 980,  z: 0.52, rx: 220, ry: 90,  vx: 3.1, vy: -0.6, alpha: 0.48 },
  { x: 760,  y: 360,  z: 1.28, rx: 250, ry: 96,  vx: 8.4, vy: -1.8, alpha: 0.36 },
  { x: 1520, y: 420,  z: 1.32, rx: 240, ry: 92,  vx: 8.9, vy: -2.0, alpha: 0.34 },
  { x: 2040, y: 1180, z: 1.26, rx: 230, ry: 88,  vx: 7.9, vy: -1.6, alpha: 0.38 }
];

export const INTRO_CLOUD_PART = [
  { x0: 0.34, y0: 0.24, w: 0.46, h: 0.34, side: -1, mul: 1.05 },
  { x0: 0.22, y0: 0.48, w: 0.50, h: 0.38, side: -1, mul: 1.15 },
  { x0: 0.38, y0: 0.68, w: 0.48, h: 0.36, side: -1, mul: 0.95 },
  { x0: 0.44, y0: 0.36, w: 0.44, h: 0.34, side: -1, mul: 1.25 },
  { x0: 0.28, y0: 0.78, w: 0.46, h: 0.32, side: -1, mul: 1.00 },
  { x0: 0.66, y0: 0.26, w: 0.46, h: 0.34, side:  1, mul: 1.05 },
  { x0: 0.76, y0: 0.50, w: 0.50, h: 0.38, side:  1, mul: 1.15 },
  { x0: 0.62, y0: 0.70, w: 0.48, h: 0.36, side:  1, mul: 0.95 },
  { x0: 0.56, y0: 0.38, w: 0.44, h: 0.34, side:  1, mul: 1.25 },
  { x0: 0.70, y0: 0.78, w: 0.46, h: 0.32, side:  1, mul: 1.00 }
];
