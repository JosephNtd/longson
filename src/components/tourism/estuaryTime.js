// Astronomical, tidal, and atmospheric color engine for Long Son estuary canvases.

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function lerpRgb(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

export function rgbCss(rgb, alpha = 1) {
  const r = Math.round(rgb[0]);
  const g = Math.round(rgb[1]);
  const b = Math.round(rgb[2]);
  return alpha >= 0.999 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Parse a time string from /admin dayItinerary (e.g. "07:30", "9:30", "15h30", "7h", "3:30 PM")
 * into a decimal hour in [0, 24]. Falls back cleanly if malformed.
 */
export function parseSlotHour(timeStr, fallbackHour = 9.5) {
  if (typeof timeStr !== 'string') return fallbackHour;
  const raw = timeStr.trim();
  if (!raw) return fallbackHour;

  const ampmMatch = raw.match(/\b(am|pm)\b/i) || raw.match(/(\d)(am|pm)$/i);
  const meridiem = ampmMatch ? ampmMatch[ampmMatch.length - 1].toLowerCase() : null;

  const applyMeridiem = (h) => {
    if (!meridiem) return h;
    if (h < 1 || h > 12) return NaN;
    if (meridiem === 'am') return h === 12 ? 0 : h;
    return h === 12 ? 12 : h + 12;
  };

  const match = raw.match(/^(\d{1,2})\s*[:hH.\-]\s*(\d{1,2})(?:\s*(?:am|pm))?$/i);
  if (match) {
    const h = applyMeridiem(Number(match[1]));
    const m = Number(match[2]);
    if (
      Number.isFinite(h) &&
      Number.isFinite(m) &&
      m >= 0 &&
      m < 60 &&
      ((h >= 0 && h < 24) || (h === 24 && m === 0))
    ) {
      return clamp(h + m / 60, 0, 24);
    }
    return fallbackHour;
  }

  const hourOnly = raw.match(/^(\d{1,2})\s*[hH]?(?:\s*(?:am|pm))?$/i);
  if (hourOnly) {
    const h = applyMeridiem(Number(hourOnly[1]));
    if (Number.isFinite(h) && h >= 0 && h <= 24) return h;
  }

  return fallbackHour;
}

export function formatDecimalHour(hour) {
  const wrapped = ((hour % 24) + 24) % 24;
  let h = Math.floor(wrapped);
  let m = Math.round((wrapped - h) * 60);
  if (m === 60) {
    h = (h + 1) % 24;
    m = 0;
  }
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Keyframes across a full Long Son coastal day (hours 5.0 to 21.0)
const DAY_KEYFRAMES = [
  {
    hour: 5.5, // Dawn mist
    skyTop: [122, 134, 148],
    skyMid: [199, 179, 162],
    skyHorizon: [242, 212, 179],
    mountainFar: [148, 145, 140],
    mountainNear: [104, 114, 108],
    waterTop: [198, 184, 166],
    waterMid: [130, 142, 140],
    waterBottom: [78, 92, 90],
    sunCore: [255, 242, 214],
    sunGlow: [245, 189, 130],
    mangrove: [44, 58, 49],
    mistAlpha: 0.42,
    lanternGlow: 0.35,
  },
  {
    hour: 7.5, // Crisp early morning
    skyTop: [142, 173, 186],
    skyMid: [212, 224, 220],
    skyHorizon: [246, 238, 222],
    mountainFar: [146, 165, 163],
    mountainNear: [96, 121, 112],
    waterTop: [218, 224, 216],
    waterMid: [138, 166, 164],
    waterBottom: [84, 114, 112],
    sunCore: [255, 250, 232],
    sunGlow: [246, 218, 166],
    mangrove: [43, 66, 52],
    mistAlpha: 0.28,
    lanternGlow: 0.0,
  },
  {
    hour: 9.8, // Late morning bright clarity
    skyTop: [122, 164, 184],
    skyMid: [196, 216, 218],
    skyHorizon: [242, 239, 226],
    mountainFar: [134, 158, 156],
    mountainNear: [86, 116, 104],
    waterTop: [204, 218, 214],
    waterMid: [122, 158, 158],
    waterBottom: [72, 108, 108],
    sunCore: [255, 252, 238],
    sunGlow: [248, 228, 182],
    mangrove: [39, 66, 48],
    mistAlpha: 0.16,
    lanternGlow: 0.0,
  },
  {
    hour: 12.2, // Warm golden midday
    skyTop: [116, 156, 174],
    skyMid: [200, 213, 206],
    skyHorizon: [245, 235, 210],
    mountainFar: [140, 156, 146],
    mountainNear: [88, 112, 95],
    waterTop: [216, 216, 198],
    waterMid: [126, 154, 146],
    waterBottom: [74, 104, 98],
    sunCore: [255, 252, 232],
    sunGlow: [244, 212, 144],
    mangrove: [36, 62, 44],
    mistAlpha: 0.14,
    lanternGlow: 0.0,
  },
  {
    hour: 15.5, // Warm late afternoon
    skyTop: [124, 149, 166],
    skyMid: [214, 198, 174],
    skyHorizon: [246, 218, 174],
    mountainFar: [146, 144, 134],
    mountainNear: [92, 104, 90],
    waterTop: [228, 204, 168],
    waterMid: [144, 142, 128],
    waterBottom: [84, 92, 86],
    sunCore: [255, 242, 204],
    sunGlow: [238, 176, 106],
    mangrove: [38, 56, 42],
    mistAlpha: 0.22,
    lanternGlow: 0.05,
  },
  {
    hour: 17.6, // Golden copper sunset
    skyTop: [82, 88, 108],
    skyMid: [184, 126, 98],
    skyHorizon: [238, 168, 108],
    mountainFar: [116, 94, 88],
    mountainNear: [66, 60, 56],
    waterTop: [216, 148, 98],
    waterMid: [132, 88, 74],
    waterBottom: [58, 48, 46],
    sunCore: [255, 232, 182],
    sunGlow: [230, 128, 66],
    mangrove: [30, 34, 30],
    mistAlpha: 0.26,
    lanternGlow: 0.55,
  },
  {
    hour: 19.2, // Estuary twilight & raft lanterns
    skyTop: [30, 38, 54],
    skyMid: [66, 64, 78],
    skyHorizon: [136, 92, 74],
    mountainFar: [54, 52, 62],
    mountainNear: [32, 34, 38],
    waterTop: [98, 72, 64],
    waterMid: [48, 46, 54],
    waterBottom: [24, 26, 32],
    sunCore: [240, 168, 104],
    sunGlow: [186, 98, 58],
    mangrove: [18, 22, 22],
    mistAlpha: 0.18,
    lanternGlow: 1.0,
  },
];

function sampleDayPalette(hour) {
  const h = clamp(hour, DAY_KEYFRAMES[0].hour, DAY_KEYFRAMES[DAY_KEYFRAMES.length - 1].hour);
  let i = 0;
  while (i < DAY_KEYFRAMES.length - 2 && DAY_KEYFRAMES[i + 1].hour < h) {
    i += 1;
  }
  const a = DAY_KEYFRAMES[i];
  const b = DAY_KEYFRAMES[i + 1];
  const t = smoothstep(a.hour, b.hour, h);

  return {
    skyTop: lerpRgb(a.skyTop, b.skyTop, t),
    skyMid: lerpRgb(a.skyMid, b.skyMid, t),
    skyHorizon: lerpRgb(a.skyHorizon, b.skyHorizon, t),
    mountainFar: lerpRgb(a.mountainFar, b.mountainFar, t),
    mountainNear: lerpRgb(a.mountainNear, b.mountainNear, t),
    waterTop: lerpRgb(a.waterTop, b.waterTop, t),
    waterMid: lerpRgb(a.waterMid, b.waterMid, t),
    waterBottom: lerpRgb(a.waterBottom, b.waterBottom, t),
    sunCore: lerpRgb(a.sunCore, b.sunCore, t),
    sunGlow: lerpRgb(a.sunGlow, b.sunGlow, t),
    mangrove: lerpRgb(a.mangrove, b.mangrove, t),
    mistAlpha: lerp(a.mistAlpha, b.mistAlpha, t),
    lanternGlow: lerp(a.lanternGlow, b.lanternGlow, t),
  };
}

/**
 * Full solar, tidal, shadow, and atmospheric state for any decimal hour.
 */
export function getTidalDaylightState(hour) {
  const palette = sampleDayPalette(hour);
  // Sunrise ~05:45, Solar noon ~12:00, Sunset ~18:15
  const dayT = clamp((hour - 5.75) / 12.5, -0.15, 1.15);
  const clampedDay = clamp(dayT, 0, 1);
  const sunArc = Math.sin(clampedDay * Math.PI); // 0 at sunrise/sunset, 1 at noon

  const sunXNorm = lerp(0.14, 0.86, clampedDay);
  // 0 = top of canvas, ~0.55 = horizon line
  const sunYNorm = lerp(0.54, 0.14, Math.pow(Math.max(0, sunArc), 0.78));
  const sunVisible = dayT > -0.06 && dayT < 1.06 ? smoothstep(-0.06, 0.04, dayT) * (1 - smoothstep(0.96, 1.06, dayT)) : 0;

  // Shadow direction: morning sun on left -> shadow casts right (+1); afternoon sun on right -> shadow casts left (-1)
  const sunOffset = (sunXNorm - 0.5) * 2; // -0.72..+0.72
  const shadowDir = -sunOffset;
  const shadowLen = lerp(1.55, 0.28, sunArc);

  // Semi-diurnal tide model peaking around 05:30 and 17:30 ("17:30 · Đỉnh triều lên")
  const tidePhase = ((hour - 17.5) / 12.42) * Math.PI * 2;
  const tideLevel = 0.5 + 0.5 * Math.cos(tidePhase); // 0 = low tide, 1 = high tide

  return {
    hour,
    palette,
    sunXNorm,
    sunYNorm,
    sunArc,
    sunVisible,
    shadowDir,
    shadowLen,
    tideLevel,
  };
}

// Curated atmospheric themes for Part A (EstuaryScenicCanvas) — 3 pillars
export const PILLAR_THEMES = [
  {
    // 01: Crisp early morning sunlight (Nắng sớm trong)
    skyTop: [224, 229, 224],
    skyMid: [240, 238, 228],
    skyHorizon: [247, 241, 226],
    sunX: 0.24,
    sunY: 0.26,
    sunColor: [255, 246, 218],
    sunHalo: [232, 186, 128],
    mountainFar: [164, 176, 171],
    mountainMid: [122, 141, 134],
    mountainNear: [86, 108, 98],
    waterTop: [228, 232, 224],
    waterMid: [166, 184, 179],
    waterBottom: [118, 142, 138],
    mangrove: [54, 74, 62],
    glint: [255, 248, 226],
    cloudTint: [252, 249, 242],
  },
  {
    // 02: Warm golden midday sun (Nắng trưa vàng ấm)
    skyTop: [224, 217, 198],
    skyMid: [242, 232, 208],
    skyHorizon: [248, 232, 196],
    sunX: 0.52,
    sunY: 0.19,
    sunColor: [255, 244, 204],
    sunHalo: [228, 168, 98],
    mountainFar: [168, 162, 146],
    mountainMid: [128, 128, 110],
    mountainNear: [90, 96, 80],
    waterTop: [234, 223, 196],
    waterMid: [176, 168, 146],
    waterBottom: [124, 124, 108],
    mangrove: [58, 68, 48],
    glint: [255, 239, 192],
    cloudTint: [253, 246, 230],
  },
  {
    // 03: Soft cool-green late-afternoon light (Ánh chiều xanh dịu)
    skyTop: [204, 218, 212],
    skyMid: [226, 234, 226],
    skyHorizon: [240, 240, 228],
    sunX: 0.78,
    sunY: 0.30,
    sunColor: [252, 246, 226],
    sunHalo: [186, 204, 174],
    mountainFar: [138, 160, 152],
    mountainMid: [96, 124, 114],
    mountainNear: [62, 92, 80],
    waterTop: [212, 226, 218],
    waterMid: [138, 168, 158],
    waterBottom: [84, 118, 108],
    mangrove: [38, 64, 52],
    glint: [244, 248, 236],
    cloudTint: [246, 250, 246],
  },
];

export function samplePillarTheme(progress) {
  const p = clamp(progress, 0, PILLAR_THEMES.length - 1);
  const idx = Math.min(Math.floor(p), PILLAR_THEMES.length - 2);
  const t = smoothstep(0, 1, p - idx);
  const a = PILLAR_THEMES[idx];
  const b = PILLAR_THEMES[idx + 1];

  return {
    skyTop: lerpRgb(a.skyTop, b.skyTop, t),
    skyMid: lerpRgb(a.skyMid, b.skyMid, t),
    skyHorizon: lerpRgb(a.skyHorizon, b.skyHorizon, t),
    sunX: lerp(a.sunX, b.sunX, t),
    sunY: lerp(a.sunY, b.sunY, t),
    sunColor: lerpRgb(a.sunColor, b.sunColor, t),
    sunHalo: lerpRgb(a.sunHalo, b.sunHalo, t),
    mountainFar: lerpRgb(a.mountainFar, b.mountainFar, t),
    mountainMid: lerpRgb(a.mountainMid, b.mountainMid, t),
    mountainNear: lerpRgb(a.mountainNear, b.mountainNear, t),
    waterTop: lerpRgb(a.waterTop, b.waterTop, t),
    waterMid: lerpRgb(a.waterMid, b.waterMid, t),
    waterBottom: lerpRgb(a.waterBottom, b.waterBottom, t),
    mangrove: lerpRgb(a.mangrove, b.mangrove, t),
    glint: lerpRgb(a.glint, b.glint, t),
    cloudTint: lerpRgb(a.cloudTint, b.cloudTint, t),
  };
}
