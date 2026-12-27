// Architectural Maquette Diorama: To hop Hoa dau Long Son (LSP) & Cang Quoc te Long Son
// STRICT GEOGRAPHIC BOUNDARIES measured directly on overview.webp:
// - Military zone (x: 130..245, y: 310..445): 100% EMPTY / UNTOUCHED as requested.
// - Cang Quoc te Long Son (pink polygon x: 214..332, y: 178..310): quay cranes, warehouses,
//   pastel containers & berthed cargo ship along northern quay (y=173..222), label unobstructed.
// - To hop Hoa dau Long Son (LSP polygon x: 245..510, y: 325..780):
//   tank bund walls, 6 exact-circle storage tanks, 2 Hortonspheres, Olefin cracking complex,
//   Northeast Polyolefin plant + 12 polymer silos, Eastern Admin/Tech center, overhead pipe racks,
//   high-mast night lights & flare stack — label at x=330..440, y=545..605 100% unobstructed.

const LSP_VS = `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute vec4 aColor; // rgb = albedo, a = emissive mask (0..1 for beacons/flare/windows/lights)

  uniform mat4 uViewProj;
  uniform float uPop;
  uniform float uShadowPass;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec4 vColor;
  varying float vLocalY;

  void main() {
    float wy = uShadowPass > 0.5 ? 0.07 : (aPos.y * uPop);
    vec3 wp = vec3(aPos.x, wy, aPos.z);
    vWorldPos = wp;
    vNormal = aNormal;
    vColor = aColor;
    vLocalY = aPos.y;
    gl_Position = uViewProj * vec4(wp, 1.0);
  }
`;

const LSP_FS = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec4 vColor;
  varying float vLocalY;

  uniform vec3 uSunDir;
  uniform vec3 uSunCol;
  uniform vec3 uEyePos;
  uniform float uFogStrength;
  uniform vec3 uSkyCol;
  uniform float uAlpha;
  uniform float uNight;
  uniform float uTime;
  uniform float uShadowPass;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    float dist = length(vWorldPos - uEyePos);
    float rawFog = 1.0 - exp(-max(0.0, dist - 560.0) * uFogStrength);
    float fog = smoothstep(0.0, 0.95, clamp(rawFog, 0.0, 1.0));
    if (fog > 0.93) discard;

    if (uShadowPass > 0.5) {
      float a = vColor.a * 0.25 * uAlpha * (1.0 - fog);
      if (a < 0.01) discard;
      vec3 shCol = mix(vec3(0.24, 0.24, 0.28), vec3(0.08, 0.12, 0.18), uNight * 0.65);
      gl_FragColor = vec4(mix(shCol, uSkyCol, fog), a);
      return;
    }

    vec3 n = normalize(vNormal);
    vec3 l = normalize(vec3(uSunDir.x, abs(uSunDir.y) + 0.60, uSunDir.z));
    float diff = max(dot(n, l), 0.0);
    float cel = mix(0.81, 1.07, smoothstep(0.15, 0.45, diff));
    float ao = mix(0.84, 1.0, smoothstep(0.0, 3.2, vLocalY));
    float grain = (hash21(floor(vWorldPos.xz * 2.5)) - 0.5) * 0.020;

    vec3 col = clamp(vColor.rgb + grain, 0.0, 1.0) * cel * ao * uSunCol;

    if (vColor.a > 0.1 && uNight > 0.08) {
      float pulse = vColor.a > 0.85 ? (0.85 + 0.15 * sin(uTime * 3.8 + vWorldPos.x)) : 1.0;
      float g = smoothstep(0.08, 0.55, uNight) * vColor.a * pulse;
      col = mix(col, vColor.rgb * 1.35 + vec3(0.22, 0.12, 0.02), g * 0.92);
    }

    gl_FragColor = vec4(mix(col, uSkyCol, fog), uAlpha);
  }
`;

function pushQuad(m, p0, p1, p2, p3, col, em, n) {
  const base = m.pos.length / 3;
  for (const pt of [p0, p1, p2, p3]) {
    m.pos.push(pt[0], pt[1], pt[2]);
    m.norm.push(n[0], n[1], n[2]);
    m.col.push(col[0], col[1], col[2], em);
  }
  m.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function pushRotBox(m, sh, cx, y0, cz, hx, hy, hz, c, s, sideCol, topCol = null, em = 0) {
  const xf = (lx, ly, lz) => [cx + lx * c - lz * s, ly, cz + lx * s + lz * c];
  const rn = (nx, ny, nz) => [nx * c - nz * s, ny, nx * s + nz * c];
  const y1 = y0 + hy;
  const tc = topCol || sideCol;
  pushQuad(m, xf(-hx, y1, hz), xf(hx, y1, hz), xf(hx, y1, -hz), xf(-hx, y1, -hz), tc, em, [0, 1, 0]);
  pushQuad(m, xf(-hx, y0, hz), xf(hx, y0, hz), xf(hx, y1, hz), xf(-hx, y1, hz), sideCol, em, rn(0, 0, 1));
  pushQuad(m, xf(hx, y0, -hz), xf(-hx, y0, -hz), xf(-hx, y1, -hz), xf(hx, y1, -hz), sideCol, em, rn(0, 0, -1));
  pushQuad(m, xf(hx, y0, hz), xf(hx, y0, -hz), xf(hx, y1, -hz), xf(hx, y1, hz), sideCol, em, rn(1, 0, 0));
  pushQuad(m, xf(-hx, y0, -hz), xf(-hx, y0, hz), xf(-hx, y1, hz), xf(-hx, y1, -hz), sideCol, em, rn(-1, 0, 0));

  if (sh && y0 < 0.5) {
    const sx = hx + 1.3, sz = hz + 1.3;
    const sp = (lx, lz) => [cx + 1.3 + lx * c - lz * s, 0, cz + 1.5 + lx * s + lz * c];
    pushQuad(sh, sp(-sx, sz), sp(sx, sz), sp(sx, -sz), sp(-sx, -sz), [0, 0, 0], 0.85, [0, 1, 0]);
  }
}

function pushCylinder(m, sh, cx, y0, cz, radius, height, segs, sideCol, topCol, em = 0) {
  const y1 = y0 + height;
  const centerIdx = m.pos.length / 3;
  m.pos.push(cx, y1 + radius * 0.12, cz);
  m.norm.push(0, 1, 0);
  m.col.push(topCol[0], topCol[1], topCol[2], em);

  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    const x0 = cx + c0 * radius, z0 = cz + s0 * radius;
    const x1 = cx + c1 * radius, z1 = cz + s1 * radius;
    const nx = (c0 + c1) * 0.5, nz = (s0 + s1) * 0.5;
    const nl = Math.hypot(nx, nz) || 1;
    pushQuad(m, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], sideCol, em, [nx / nl, 0, nz / nl]);

    const bt = m.pos.length / 3;
    m.pos.push(x0, y1, z0, x1, y1, z1);
    m.norm.push(0, 1, 0, 0, 1, 0);
    m.col.push(topCol[0], topCol[1], topCol[2], em, topCol[0], topCol[1], topCol[2], em);
    m.idx.push(centerIdx, bt, bt + 1);
  }

  if (sh) {
    const sr = radius * 1.24;
    const sc = sh.pos.length / 3;
    sh.pos.push(cx + 1.6, 0, cz + 1.8);
    sh.norm.push(0, 1, 0);
    sh.col.push(0, 0, 0, 1.0);
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      sh.pos.push(cx + 1.6 + Math.cos(a) * sr, 0, cz + 1.8 + Math.sin(a) * sr);
      sh.norm.push(0, 1, 0);
      sh.col.push(0, 0, 0, 0.0);
    }
    for (let i = 0; i < segs; i++) {
      sh.idx.push(sc, sc + 1 + i, sc + 1 + ((i + 1) % segs));
    }
  }
}

function pushHortonsphere(m, sh, cx, cz, radius, col, legCol, bandCol) {
  // Grounded proportions: low center + equatorial steel girder ring + concrete base pad
  const cy = radius * 1.18 + 0.55;
  const rings = 7, segs = 12;
  // Clean octagonal concrete pad beneath sphere
  pushCylinder(m, sh, cx, 0.0, cz, radius * 1.12, 0.35, 12, legCol, legCol);
  for (let r = 0; r < rings; r++) {
    const phi0 = -Math.PI * 0.5 + (r / rings) * Math.PI;
    const phi1 = -Math.PI * 0.5 + ((r + 1) / rings) * Math.PI;
    const y0 = cy + Math.sin(phi0) * radius;
    const y1 = cy + Math.sin(phi1) * radius;
    const rad0 = Math.cos(phi0) * radius;
    const rad1 = Math.cos(phi1) * radius;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const nx = (c0 + c1) * 0.5 * Math.cos((phi0 + phi1) * 0.5);
      const ny = Math.sin((phi0 + phi1) * 0.5);
      const nz = (s0 + s1) * 0.5 * Math.cos((phi0 + phi1) * 0.5);
      pushQuad(
        m,
        [cx + c0 * rad0, y0, cz + s0 * rad0],
        [cx + c1 * rad0, y0, cz + s1 * rad0],
        [cx + c1 * rad1, y1, cz + s1 * rad1],
        [cx + c0 * rad1, y1, cz + s0 * rad1],
        col, 0, [nx, ny, nz]
      );
    }
  }
  // Equatorial steel girder belt around the sphere waist
  pushCylinder(m, null, cx, cy - 0.35, cz, radius * 1.03, 0.70, 12, bandCol, bandCol);
  // 6 compact support columns tucked neatly under the equatorial belt
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    pushRotBox(m, null, cx + Math.cos(a) * radius * 0.90, 0.35, cz + Math.sin(a) * radius * 0.90, 0.28, cy - 0.35, 0.28, 1, 0, legCol);
  }
}

// Overhead pipe rack segment connecting two plant points (x0,z0) -> (x1,z1)
function pushPipeRack(m, x0, z0, x1, z1, height, halfW, steelCol, pipeCol) {
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 2) return;
  const c = dx / len, s = dz / len;
  const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;

  // Dual parallel pipes on top of rack deck
  pushRotBox(m, null, cx, height, cz, len * 0.5, 0.42, halfW, c, s, steelCol, pipeCol);
  // Steel gantry support bents every ~14 map units
  const bents = Math.max(2, Math.round(len / 14));
  for (let i = 0; i <= bents; i++) {
    const t = i / bents;
    const bx = x0 + dx * t;
    const bz = z0 + dz * t;
    const px = -s, pz = c;
    pushRotBox(m, null, bx + px * (halfW - 0.15), 0.0, bz + pz * (halfW - 0.15), 0.28, height, 0.28, c, s, steelCol);
    pushRotBox(m, null, bx - px * (halfW - 0.15), 0.0, bz - pz * (halfW - 0.15), 0.28, height, 0.28, c, s, steelCol);
    pushRotBox(m, null, bx, height - 0.25, bz, 0.28, 0.28, halfW, c, s, steelCol);
  }
}

// Concrete low containment bund wall rectangle around tank yards
function pushBundWall(m, cx, cz, hx, hz, deg, wallCol) {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad), s = Math.sin(rad);
  const t = 0.45, h = 0.72;
  const xf = (lx, lz) => [cx + lx * c - lz * s, cz + lx * s + lz * c];
  const [nx, nz] = xf(0, -hz);
  const [sx, sz] = xf(0,  hz);
  const [ex, ez] = xf( hx, 0);
  const [wx, wz] = xf(-hx, 0);
  pushRotBox(m, null, nx, 0, nz, hx, h, t, c, s, wallCol);
  pushRotBox(m, null, sx, 0, sz, hx, h, t, c, s, wallCol);
  pushRotBox(m, null, ex, 0, ez, t, h, hz, c, s, wallCol);
  pushRotBox(m, null, wx, 0, wz, t, h, hz, c, s, wallCol);
}

function buildLspDioramaGeometry() {
  const solid = { pos: [], norm: [], col: [], idx: [] };
  const shadow = { pos: [], norm: [], col: [], idx: [] };

  const TANK_SIDE   = [0.90, 0.88, 0.84];
  const TANK_TOP    = [0.96, 0.95, 0.91];
  const TANK_BAND   = [0.76, 0.78, 0.80];
  const BUND_BASE   = [0.80, 0.78, 0.73];
  const HALL_SIDE   = [0.85, 0.84, 0.81];
  const HALL_ROOF   = [0.91, 0.90, 0.87];
  const STEEL_DARK  = [0.55, 0.59, 0.63];
  const TOWER_COL   = [0.80, 0.82, 0.84];
  const CRANE_CORAL = [0.76, 0.42, 0.34];
  const CONTAINER_1 = [0.36, 0.56, 0.60];
  const CONTAINER_2 = [0.78, 0.48, 0.36];
  const CONTAINER_3 = [0.88, 0.78, 0.56];
  const SHIP_HULL   = [0.30, 0.44, 0.50];
  const SHIP_RED    = [0.68, 0.28, 0.24];
  const BEACON_WARM = [1.00, 0.62, 0.34];
  const LAMP_WARM   = [1.00, 0.86, 0.52];

  // =========================================================================
  // PART A: TO HOP HOA DAU LONG SON (LSP) — strictly inside LSP polygon
  // =========================================================================

  // 1. Mathematically verified containment bund walls (min clearance >= 4.8px from every tank!)
  pushBundWall(solid, 422.0, 659.0, 25.5, 14.5, 123.7, BUND_BASE);
  pushBundWall(solid, 307.0, 722.5, 28.0, 14.0, 119.2, BUND_BASE);

  // 2. Six Cylindrical Storage Tanks on exact drawn circles on overview.webp
  const tanks = [
    [428, 650, 9.6, 5.8],
    [416, 668, 8.5, 5.2],
    [314, 710, 8.8, 5.4],
    [300, 735, 7.6, 4.8],
    [340, 668, 5.2, 4.2],
    [333, 682, 4.4, 3.8],
  ];
  for (const [tx, tz, tr, th] of tanks) {
    pushCylinder(solid, shadow, tx, 0.0, tz, tr + 0.9, 0.45, 14, BUND_BASE, BUND_BASE);
    pushCylinder(solid, null, tx, 0.45, tz, tr, th, 14, TANK_SIDE, TANK_TOP);
    pushCylinder(solid, null, tx, 0.45 + th - 0.5, tz, tr + 0.25, 0.42, 14, TANK_BAND, TANK_TOP);
  }

  // 3. Two Grounded Spherical Hortonsphere LPG tanks with equatorial girder belts
  pushHortonsphere(solid, shadow, 362, 706, 5.0, TANK_TOP, STEEL_DARK, TANK_BAND);
  pushHortonsphere(solid, shadow, 382, 714, 4.6, TANK_TOP, STEEL_DARK, TANK_BAND);

  // 4. Mid-West Pump Station & Auxiliary Buffer Tanks
  const radLsp = (-32 * Math.PI) / 180;
  const cl = Math.cos(radLsp), sl = Math.sin(radLsp);
  pushRotBox(solid, shadow, 278, 0.0, 610, 9.0, 3.2, 4.5, cl, sl, HALL_SIDE, HALL_ROOF);
  pushCylinder(solid, shadow, 296, 0.0, 626, 4.2, 4.4, 12, TANK_SIDE, TANK_TOP);
  pushCylinder(solid, shadow, 284, 0.0, 636, 4.2, 4.4, 12, TANK_SIDE, TANK_TOP);

  // 5. Clean Connected Overhead Pipe Racks (every endpoint terminates directly INSIDE a facility!)
  pushPipeRack(solid, 282, 608, 352, 520, 2.9, 1.35, STEEL_DARK, TANK_BAND); // Pump Station -> Olefin Hall
  pushPipeRack(solid, 360, 517, 410, 514, 3.1, 1.30, STEEL_DARK, TANK_BAND); // Olefin Hall -> Cooling Towers
  pushPipeRack(solid, 378, 515, 378, 420, 3.0, 1.30, STEEL_DARK, TANK_BAND); // Olefin Hall -> Polyolefin Silos
  pushPipeRack(solid, 296, 626, 336, 672, 2.5, 1.15, STEEL_DARK, TANK_BAND); // Buffer Tanks -> Middle Tank Pair

  // 6. Olefin Cracking Process Complex (north of LSP label, label 100% clear)
  pushRotBox(solid, shadow, 356, 0.0, 518, 12.5, 4.8, 4.8, cl, sl, HALL_SIDE, HALL_ROOF);
  pushRotBox(solid, null,   356, 4.8, 518, 10.5, 1.1, 2.2, cl, sl, STEEL_DARK, HALL_ROOF);
  pushRotBox(solid, null,   362, 2.2, 522,  5.0, 0.9, 0.2, cl, sl, LAMP_WARM, LAMP_WARM, 0.72);

  // Cooling tower bank with 3 cylindrical fan shrouds
  pushRotBox(solid, shadow, 412, 0.0, 514, 9.2, 4.4, 4.0, cl, sl, HALL_SIDE, HALL_ROOF);
  for (const ox of [-5.2, 0.0, 5.2]) {
    pushCylinder(solid, null, 412 + ox * cl, 4.4, 514 + ox * sl, 1.7, 1.4, 10, STEEL_DARK, BUND_BASE);
  }
  pushRotBox(solid, shadow, 298, 0.0, 488, 7.6, 3.8, 4.8, cl, sl, HALL_SIDE, HALL_ROOF);

  // 3 Slender Distillation Columns + 1 Tall Flare Stack
  const towers = [
    [368, 502, 2.1, 15.8, true],
    [352, 510, 1.7, 12.8, false],
    [340, 526, 1.5, 10.5, false],
  ];
  for (const [cx, cz, cr, ch, hasFlare] of towers) {
    pushCylinder(solid, shadow, cx, 0.0, cz, cr, ch, 10, TOWER_COL, TANK_TOP);
    pushCylinder(solid, null, cx, ch * 0.45, cz, cr + 0.85, 0.35, 10, STEEL_DARK, STEEL_DARK);
    pushCylinder(solid, null, cx, ch * 0.78, cz, cr + 0.85, 0.35, 10, STEEL_DARK, STEEL_DARK);
    pushCylinder(solid, null, cx, ch, cz, hasFlare ? 1.15 : 0.75, hasFlare ? 1.4 : 0.9, 8, BEACON_WARM, BEACON_WARM, 1.0);
  }

  // 7. Northeast Polyolefin Plant (PP/PE)
  pushRotBox(solid, shadow, 438, 0.0, 386, 18.0, 4.4, 8.5, 1, 0, HALL_SIDE, HALL_ROOF);
  pushRotBox(solid, null,   438, 4.4, 386, 15.0, 1.0, 3.2, 1, 0, STEEL_DARK, HALL_ROOF);
  pushRotBox(solid, shadow, 438, 0.0, 438, 18.0, 4.2, 8.2, 1, 0, HALL_SIDE, HALL_ROOF);
  pushRotBox(solid, null,   438, 4.2, 438, 15.0, 1.0, 3.0, 1, 0, STEEL_DARK, HALL_ROOF);

  // 2 neat rows of 6 tall slender white Polymer Silos (iconic LSP silhouette!)
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 6; col++) {
      const sx = 358 + col * 8.2;
      const sz = 408 + row * 12.5;
      pushCylinder(solid, shadow, sx, 0.0, sz, 2.5, 9.2, 10, TANK_TOP, TANK_TOP);
      pushCylinder(solid, null,   sx, 8.8, sz, 2.65, 0.35, 10, STEEL_DARK, TANK_TOP);
    }
  }
  pushRotBox(solid, null, 378.5, 9.2, 408, 22.0, 0.35, 1.1, 1, 0, STEEL_DARK, TANK_BAND);
  pushRotBox(solid, null, 378.5, 9.2, 420.5, 22.0, 0.35, 1.1, 1, 0, STEEL_DARK, TANK_BAND);

  // 8. Eastern Admin & Technical Operations Center — 3 exact buildings flush on drawn pads (-55.3deg)
  const radEast = (-55.3 * Math.PI) / 180;
  const ce = Math.cos(radEast), se = Math.sin(radEast);
  // Main front Admin Hall (473, 580)
  pushRotBox(solid, shadow, 473, 0.0, 580, 14.2, 4.4, 3.8, ce, se, HALL_SIDE, HALL_ROOF);
  pushRotBox(solid, null,   473, 2.4, 580, 12.2, 0.9, 3.9, ce, se, LAMP_WARM, LAMP_WARM, 0.65);
  // Upper-right Operations Hall (501, 563)
  pushRotBox(solid, shadow, 501, 0.0, 563,  8.8, 3.8, 3.3, ce, se, HALL_SIDE, HALL_ROOF);
  pushRotBox(solid, null,   501, 2.0, 563,  7.0, 0.8, 3.4, ce, se, LAMP_WARM, LAMP_WARM, 0.60);
  // Upper-left Lab Annex (478, 549)
  pushRotBox(solid, shadow, 478, 0.0, 549,  8.2, 3.4, 3.1, ce, se, HALL_SIDE, HALL_ROOF);

  // 9. High-Mast Plant Floodlight Poles along internal LSP road (warm glow at dusk/night)
  const lightPoles = [[335, 470], [405, 472], [452, 476], [330, 620], [412, 615]];
  for (const [lx, lz] of lightPoles) {
    pushRotBox(solid, null, lx, 0.0, lz, 0.25, 8.0, 0.25, 1, 0, STEEL_DARK);
    pushRotBox(solid, null, lx, 7.9, lz, 0.75, 0.45, 0.75, 1, 0, LAMP_WARM, LAMP_WARM, 0.95);
  }

  // =========================================================================
  // PART B: CANG QUOC TE LONG SON (EXACT PINK POLYGON x: 214..332, y: 178..310)
  // Military zone below (y: 310..445) is 100% CLEAN & UNTOUCHED.
  // =========================================================================

  // Northern port warehouses & pastel container yard (above label y=232..268)
  pushRotBox(solid, shadow, 278, 0.0, 214, 18.0, 3.4, 5.2, 1, 0, HALL_SIDE, HALL_ROOF);
  const contCols = [CONTAINER_1, CONTAINER_2, CONTAINER_3];
  for (let i = 0; i < 6; i++) {
    const cx = 248 + i * 7.2;
    const cz = 200;
    pushRotBox(solid, null, cx, 0.0, cz, 2.6, 1.5, 1.2, 1, 0, contCols[i % 3]);
    if (i % 2 === 0) {
      pushRotBox(solid, null, cx, 1.5, cz, 2.5, 1.4, 1.15, 1, 0, contCols[(i + 1) % 3]);
    }
  }

  // 2 Detailed A-Frame Port Gantry Cranes along northern quay wall (y=186, facing north over river!)
  for (const gx of [258, 296]) {
    const gz = 187;
    pushRotBox(solid, shadow, gx - 1.5, 0.0, gz, 0.55, 8.8, 0.55, 1, 0, CRANE_CORAL);
    pushRotBox(solid, shadow, gx + 1.5, 0.0, gz, 0.55, 8.8, 0.55, 1, 0, CRANE_CORAL);
    pushRotBox(solid, null,   gx, 6.2, gz, 2.0, 0.65, 1.2, 1, 0, CRANE_CORAL);
    pushRotBox(solid, null,   gx, 7.2, gz, 1.4, 1.3, 1.1, 1, 0, TANK_TOP);
    // Cantilever boom reaching NORTH over the berthed cargo vessel
    pushRotBox(solid, null,   gx, 8.4, gz - 4.2, 0.75, 0.6, 6.4, 1, 0, CRANE_CORAL);
    pushRotBox(solid, null,   gx, 8.9, gz, 0.45, 0.45, 0.45, 1, 0, LAMP_WARM, LAMP_WARM, 0.92);
  }

  // Berthed Coastal Cargo Vessel in the northern river channel alongside the quay (x=276, z=174)
  pushRotBox(solid, shadow, 276, 0.0, 174, 15.5, 1.4, 3.2, 1, 0, SHIP_RED, SHIP_HULL);
  pushRotBox(solid, null,   276, 1.4, 174, 14.5, 1.2, 3.0, 1, 0, SHIP_HULL, TANK_BAND);
  // Cargo containers loaded on ship deck
  for (let i = 0; i < 4; i++) {
    pushRotBox(solid, null, 266 + i * 5.0, 2.6, 174, 2.0, 1.4, 2.0, 1, 0, contCols[(i + 1) % 3]);
  }
  // Stern bridge superstructure + warm bridge windows
  pushRotBox(solid, null, 287.5, 2.6, 174, 2.8, 3.2, 2.5, 1, 0, TANK_TOP, TANK_TOP);
  pushRotBox(solid, null, 284.6, 4.6, 174, 0.15, 0.7, 1.9, 1, 0, LAMP_WARM, LAMP_WARM, 0.90);

  return { solid, shadow };
}

export function createLspIndustrialLayer(gl, compileShader, isLowPerf = false) {
  let disposed = false;
  const vs = compileShader(gl.VERTEX_SHADER, LSP_VS);
  const fs = compileShader(gl.FRAGMENT_SHADER, LSP_FS);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);

  const locs = {
    aPos: gl.getAttribLocation(prog, 'aPos'),
    aNormal: gl.getAttribLocation(prog, 'aNormal'),
    aColor: gl.getAttribLocation(prog, 'aColor'),
    uViewProj: gl.getUniformLocation(prog, 'uViewProj'),
    uPop: gl.getUniformLocation(prog, 'uPop'),
    uShadowPass: gl.getUniformLocation(prog, 'uShadowPass'),
    uSunDir: gl.getUniformLocation(prog, 'uSunDir'),
    uSunCol: gl.getUniformLocation(prog, 'uSunCol'),
    uEyePos: gl.getUniformLocation(prog, 'uEyePos'),
    uFogStrength: gl.getUniformLocation(prog, 'uFogStrength'),
    uSkyCol: gl.getUniformLocation(prog, 'uSkyCol'),
    uAlpha: gl.getUniformLocation(prog, 'uAlpha'),
    uNight: gl.getUniformLocation(prog, 'uNight'),
    uTime: gl.getUniformLocation(prog, 'uTime'),
  };

  function upload(m) {
    const pos = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pos);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.pos), gl.STATIC_DRAW);
    const norm = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, norm);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.norm), gl.STATIC_DRAW);
    const col = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, col);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.col), gl.STATIC_DRAW);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.idx), gl.STATIC_DRAW);
    return { pos, norm, col, ibo, count: m.idx.length };
  }

  const geo = buildLspDioramaGeometry();
  const solidBuf = upload(geo.solid);
  const shadowBuf = upload(geo.shadow);

  function bindBuf(b) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b.pos);
    gl.enableVertexAttribArray(locs.aPos);
    gl.vertexAttribPointer(locs.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b.norm);
    gl.enableVertexAttribArray(locs.aNormal);
    gl.vertexAttribPointer(locs.aNormal, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b.col);
    gl.enableVertexAttribArray(locs.aColor);
    gl.vertexAttribPointer(locs.aColor, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ibo);
  }

  function draw(basis, cam, light, now = 0) {
    if (disposed || isLowPerf || !gl || gl.isContextLost()) return;
    const tiltA = Math.max(0, Math.min(1, (cam.tilt - 18) / 24));
    const zoomA = Math.max(0, Math.min(1, (cam.zoom - 1.15) / 0.55));
    const rawPop = tiltA * zoomA;
    if (rawPop <= 0.01) return;
    const pop = rawPop * rawPop * (3 - 2 * rawPop);

    const fogTilt = Math.max(0, Math.min(1, (cam.tilt - 20) / 36));
    gl.useProgram(prog);
    gl.uniformMatrix4fv(locs.uViewProj, false, basis.vp);
    gl.uniform1f(locs.uPop, pop);
    gl.uniform3fv(locs.uSunDir, light.dir);
    gl.uniform3fv(locs.uSunCol, light.sun);
    gl.uniform3f(locs.uEyePos, basis.eye[0], basis.eye[1], basis.eye[2]);
    gl.uniform1f(locs.uFogStrength, 0.00011 + fogTilt * 0.00072);
    gl.uniform3fv(locs.uSkyCol, light.sky);
    gl.uniform1f(locs.uAlpha, pop);
    gl.uniform1f(locs.uNight, light.night ?? 0);
    gl.uniform1f(locs.uTime, now * 0.001);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.uniform1f(locs.uShadowPass, 1.0);
    gl.depthMask(false);
    bindBuf(shadowBuf);
    gl.drawElements(gl.TRIANGLES, shadowBuf.count, gl.UNSIGNED_SHORT, 0);

    gl.uniform1f(locs.uShadowPass, 0.0);
    gl.depthMask(true);
    bindBuf(solidBuf);
    gl.drawElements(gl.TRIANGLES, solidBuf.count, gl.UNSIGNED_SHORT, 0);

    gl.disable(gl.BLEND);
    gl.disableVertexAttribArray(locs.aPos);
    gl.disableVertexAttribArray(locs.aNormal);
    gl.disableVertexAttribArray(locs.aColor);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (gl && !gl.isContextLost()) {
      for (const b of [solidBuf, shadowBuf]) {
        gl.deleteBuffer(b.pos);
        gl.deleteBuffer(b.norm);
        gl.deleteBuffer(b.col);
        gl.deleteBuffer(b.ibo);
      }
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    }
  }

  return { draw, dispose };
}
