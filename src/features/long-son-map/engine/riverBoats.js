import { LIVING_BOATS } from '../config/mapConfig.js';

// 3D Cel-Shaded River Boats for Long Son Map (Ghe go danh ca Cha Va & Ghe bau mui vom).
// Matches the exact lighting, cel-shading, paper grain, fog, and water shadow language
// of chaVaBridge.js, floatingRafts.js, and glbModel.js.

const BOAT_VS = `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute vec4 aColor; // rgb = base color, a = emissive mask (0..1 for night lanterns/windows)
  attribute vec2 aUv;    // used for wake/shadow pass

  uniform mat4 uViewProj;
  uniform vec2 uBoatPos;
  uniform float uHeading;
  uniform float uScale;
  uniform float uPop;
  uniform float uTime;
  uniform float uPhase;
  uniform float uPass; // 0 = solid 3D boat, 1 = water shadow & V-wake

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec4 vColor;
  varying vec2 vUv;
  varying float vLocalY;

  void main() {
    float c = cos(uHeading);
    float s = sin(uHeading);

    if (uPass > 0.5) {
      vec2 p = aPos.xz * uScale;
      vec2 rot = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
      vec3 worldPos = vec3(uBoatPos.x + rot.x, 0.09, uBoatPos.y + rot.y);
      vWorldPos = worldPos;
      vNormal = vec3(0.0, 1.0, 0.0);
      vColor = aColor;
      vUv = aUv;
      vLocalY = 0.0;
      gl_Position = uViewProj * vec4(worldPos, 1.0);
      return;
    }

    // Gentle ocean/river heave, pitch and roll
    float bobY = sin(uTime * 2.1 + uPhase * 6.283) * 0.11 * uScale;
    float pitch = sin(uTime * 1.7 + uPhase * 5.1) * 0.032;
    float roll  = cos(uTime * 2.3 + uPhase * 4.3) * 0.048;

    vec3 lp = aPos * uScale;
    // Apply subtle pitch (around Z) & roll (around X)
    float cp = cos(pitch), sp = sin(pitch);
    vec3 p1 = vec3(lp.x * cp - lp.y * sp, lp.x * sp + lp.y * cp, lp.z);
    float cr = cos(roll), sr = sin(roll);
    vec3 p2 = vec3(p1.x, p1.y * cr - p1.z * sr, p1.y * sr + p1.z * cr);

    // Rotate heading in XZ plane (+X local -> cos(h), sin(h))
    vec3 rotPos = vec3(p2.x * c - p2.z * s, max(0.02, p2.y * uPop + bobY * uPop), p2.x * s + p2.z * c);
    vec3 rotNorm = vec3(aNormal.x * c - aNormal.z * s, aNormal.y, aNormal.x * s + aNormal.z * c);

    vec3 worldPos = vec3(uBoatPos.x + rotPos.x, rotPos.y, uBoatPos.y + rotPos.z);
    vWorldPos = worldPos;
    vNormal = normalize(rotNorm);
    vColor = aColor;
    vUv = aUv;
    vLocalY = aPos.y;
    gl_Position = uViewProj * vec4(worldPos, 1.0);
  }
`;

const BOAT_FS = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec4 vColor;
  varying vec2 vUv;
  varying float vLocalY;

  uniform vec3 uSunDir;
  uniform vec3 uSunCol;
  uniform vec3 uEyePos;
  uniform float uFogStrength;
  uniform vec3 uSkyCol;
  uniform float uAlpha;
  uniform float uNight;
  uniform float uTime;
  uniform float uPhase;
  uniform float uPass;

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

    if (uPass > 0.5) {
      // vColor.r < 0.5 => hull contact shadow + bow foam collar
      // vColor.r >= 0.5 => trailing animated V-wake
      if (vColor.r < 0.5) {
        vec2 p = vUv * 2.0 - 1.0; // x: -1..1 (stern..bow), y: -1..1 (port..starboard)
        // Tapered boat-hull SDF approximation
        float widthAtX = max(0.18, 1.0 - p.x * p.x * 0.72);
        float d = length(vec2(p.x, p.y / widthAtX));
        float shAlpha = (1.0 - smoothstep(0.28, 0.98, d)) * 0.34 * uAlpha * (1.0 - fog);
        float foamRing = smoothstep(0.58, 0.76, d) * (1.0 - smoothstep(0.76, 0.96, d)) * smoothstep(-0.6, 0.65, p.x) * 0.30 * uAlpha * (1.0 - fog);
        float totalA = shAlpha + foamRing;
        if (totalA < 0.01) discard;
        vec3 shCol = mix(vec3(0.14, 0.30, 0.36), vec3(0.06, 0.12, 0.17), uNight * 0.7);
        vec3 foamCol = mix(vec3(0.96, 0.97, 0.94), vec3(0.68, 0.76, 0.82), uNight * 0.65);
        vec3 col = mix(shCol, foamCol, foamRing / max(0.001, totalA));
        gl_FragColor = vec4(mix(col, uSkyCol, fog), totalA);
        return;
      }

      // Trailing V-wake: vUv.x = 0 at stern -> 1 at tail end; vUv.y = -1..1 across
      float u = vUv.x;
      float v = abs(vUv.y * 2.0 - 1.0);
      float spread = mix(0.18, 0.92, pow(u, 0.82));
      float fade = (1.0 - smoothstep(0.12, 1.0, u)) * smoothstep(0.0, 0.08, u);

      // Outer V-crest
      float outerCrest = exp(-pow((v - spread) / (0.09 + u * 0.07), 2.0));
      // Inner secondary ripple
      float innerCrest = exp(-pow((v - spread * 0.56) / (0.08 + u * 0.06), 2.0)) * 0.55;
      // Gentle wave modulation flowing backward
      float ripple = 0.72 + 0.28 * sin(u * 20.0 - uTime * 4.2 + uPhase * 8.0);
      // Center propeller/rudder wash
      float wash = exp(-pow(v / (0.14 + u * 0.18), 2.0)) * (1.0 - smoothstep(0.0, 0.58, u)) * 0.42;

      float foamMask = (outerCrest + innerCrest) * ripple + wash;
      float alpha = clamp(foamMask * fade * 0.42, 0.0, 0.46) * uAlpha * (1.0 - fog);
      if (alpha < 0.012) discard;

      vec3 waterEdge = mix(vec3(0.42, 0.64, 0.70), vec3(0.18, 0.28, 0.36), uNight * 0.7);
      vec3 foamWhite = mix(vec3(0.97, 0.96, 0.92), vec3(0.66, 0.74, 0.80), uNight * 0.65);
      vec3 col = mix(waterEdge, foamWhite, smoothstep(0.25, 0.85, foamMask));
      gl_FragColor = vec4(mix(col, uSkyCol, fog), alpha);
      return;
    }

    // Solid 3D boat cel-shading
    vec3 n = normalize(vNormal);
    vec3 l = normalize(vec3(uSunDir.x, abs(uSunDir.y) + 0.62, uSunDir.z));
    float diff = max(dot(n, l), 0.0);
    float cel = mix(0.80, 1.07, smoothstep(0.14, 0.44, diff));
    float ao = mix(0.82, 1.0, smoothstep(0.0, 1.6, vLocalY));
    float grain = (hash21(floor(vWorldPos.xz * 3.0)) - 0.5) * 0.032;

    vec3 baseCol = clamp(vColor.rgb + grain, 0.0, 1.0);
    vec3 litCol = baseCol * cel * ao * uSunCol;

    // Warm bow lantern & cabin windows glow at dusk/night
    float emissive = vColor.a;
    if (emissive > 0.05) {
      float glowStrength = smoothstep(0.12, 0.65, uNight) * emissive;
      vec3 warmGlow = vec3(1.0, 0.84, 0.48);
      litCol = mix(litCol, warmGlow * 1.12, glowStrength * 0.92);
    }

    gl_FragColor = vec4(mix(litCol, uSkyCol, fog), uAlpha);
  }
`;

function createMeshBuilder() {
  return { pos: [], norm: [], col: [], uv: [], idx: [] };
}

function computeNormal(p0, p1, p2) {
  const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
  const bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
  const nx = ay * bz - az * by;
  const ny = az * bx - ax * bz;
  const nz = ax * by - ay * bx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

function pushQuad(m, p0, p1, p2, p3, color, emissive = 0, uvRect = [0, 0, 1, 1], forcedNormal = null) {
  const base = m.pos.length / 3;
  const n = forcedNormal || computeNormal(p0, p1, p2);
  const pts = [p0, p1, p2, p3];
  const [u0, v0, u1, v1] = uvRect;
  const uvs = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  for (let i = 0; i < 4; i++) {
    m.pos.push(pts[i][0], pts[i][1], pts[i][2]);
    m.norm.push(n[0], n[1], n[2]);
    m.col.push(color[0], color[1], color[2], emissive);
    m.uv.push(uvs[i][0], uvs[i][1]);
  }
  m.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function pushBox(m, cx, y0, cz, hx, hy, hz, color, emissive = 0, topColor = null) {
  const x0 = cx - hx, x1 = cx + hx;
  const y1 = y0 + hy;
  const z0 = cz - hz, z1 = cz + hz;
  const tc = topColor || color;
  pushQuad(m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], tc, emissive, [0, 0, 1, 1], [0, 1, 0]);
  pushQuad(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color, emissive, [0, 0, 1, 1], [0, 0, 1]);
  pushQuad(m, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], color, emissive, [0, 0, 1, 1], [0, 0, -1]);
  pushQuad(m, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], color, emissive, [0, 0, 1, 1], [1, 0, 0]);
  pushQuad(m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], color, emissive, [0, 0, 1, 1], [-1, 0, 0]);
}

// Build a swept wooden Vietnamese boat hull from cross-section stations:
// each station: { x, wTop, wBot, yTop, yBot }
function pushSweptHull(m, stations, palette) {
  const { hullLower, hullUpper, bowRed, deckWood, gunwale } = palette;
  for (let i = 0; i < stations.length - 1; i++) {
    const a = stations[i];
    const b = stations[i + 1];
    const isBowSeg = i >= stations.length - 2;
    const upperCol = isBowSeg ? bowRed : hullUpper;

    const aMidY = (a.yBot + a.yTop) * 0.45;
    const bMidY = (b.yBot + b.yTop) * 0.45;
    const aMidW = (a.wBot + a.wTop) * 0.56;
    const bMidW = (b.wBot + b.wTop) * 0.56;

    // Starboard (+Z) lower & upper strakes
    pushQuad(m, [a.x, a.yBot, a.wBot], [b.x, b.yBot, b.wBot], [b.x, bMidY, bMidW], [a.x, aMidY, aMidW], hullLower);
    pushQuad(m, [a.x, aMidY, aMidW], [b.x, bMidY, bMidW], [b.x, b.yTop, b.wTop], [a.x, a.yTop, a.wTop], upperCol);

    // Port (-Z) lower & upper strakes
    pushQuad(m, [b.x, b.yBot, -b.wBot], [a.x, a.yBot, -a.wBot], [a.x, aMidY, -aMidW], [b.x, bMidY, -bMidW], hullLower);
    pushQuad(m, [b.x, bMidY, -bMidW], [a.x, aMidY, -aMidW], [a.x, a.yTop, -a.wTop], [b.x, b.yTop, -b.wTop], upperCol);

    // Deck surface (slightly recessed below gunwale)
    const deckYA = a.yTop - 0.14;
    const deckYB = b.yTop - 0.14;
    pushQuad(
      m,
      [a.x, deckYA, a.wTop * 0.88],
      [b.x, deckYB, b.wTop * 0.88],
      [b.x, deckYB, -b.wTop * 0.88],
      [a.x, deckYA, -a.wTop * 0.88],
      deckWood,
      0,
      [0, 0, 1, 1],
      [0, 1, 0]
    );

    // Warm cream/wood gunwale trim rails on both sides
    const gw = 0.14;
    pushQuad(
      m,
      [a.x, a.yTop, a.wTop],
      [b.x, b.yTop, b.wTop],
      [b.x, b.yTop, Math.max(0.02, b.wTop - gw)],
      [a.x, a.yTop, Math.max(0.02, a.wTop - gw)],
      gunwale,
      0,
      [0, 0, 1, 1],
      [0, 1, 0]
    );
    pushQuad(
      m,
      [b.x, b.yTop, -b.wTop],
      [a.x, a.yTop, -a.wTop],
      [a.x, a.yTop, -Math.max(0.02, a.wTop - gw)],
      [b.x, b.yTop, -Math.max(0.02, b.wTop - gw)],
      gunwale,
      0,
      [0, 0, 1, 1],
      [0, 1, 0]
    );
  }

  // Transom stern cap
  const st = stations[0];
  pushQuad(
    m,
    [st.x, st.yBot, -st.wBot],
    [st.x, st.yBot, st.wBot],
    [st.x, st.yTop, st.wTop],
    [st.x, st.yTop, -st.wTop],
    hullUpper,
    0,
    [0, 0, 1, 1],
    [-1, 0, 0]
  );
}

// Build Archetype 1: Ghe go danh ca Cha Va (Long Son coastal wooden trawler)
function buildTrawlerGeometry() {
  const solid = createMeshBuilder();
  const water = createMeshBuilder();

  const stations = [
    { x: -5.4, wTop: 1.05, wBot: 0.72, yTop: 1.32, yBot: 0.18 },
    { x: -3.2, wTop: 1.56, wBot: 1.08, yTop: 1.18, yBot: 0.14 },
    { x:  0.0, wTop: 1.72, wBot: 1.18, yTop: 1.15, yBot: 0.12 },
    { x:  2.8, wTop: 1.38, wBot: 0.88, yTop: 1.38, yBot: 0.16 },
    { x:  4.6, wTop: 0.68, wBot: 0.36, yTop: 1.72, yBot: 0.24 },
    { x:  5.8, wTop: 0.08, wBot: 0.04, yTop: 2.15, yBot: 0.45 },
  ];

  const PAL = {
    hullLower: [0.54, 0.24, 0.19], // Deep brick-red waterline
    hullUpper: [0.25, 0.45, 0.50], // Traditional Ba Ria - Vung Tau sea-teal hull
    bowRed:    [0.74, 0.25, 0.19], // Vermilion red bow (mui do son)
    deckWood:  [0.78, 0.63, 0.44], // Warm sunlit timber deck
    gunwale:   [0.92, 0.85, 0.70], // Cream trim rail
    cabinWall: [0.91, 0.86, 0.75], // Warm cream wheelhouse
    cabinTrim: [0.48, 0.33, 0.21], // Timber framing
    cabinRoof: [0.76, 0.34, 0.24], // Terracotta roof
    windowCol: [0.20, 0.31, 0.36], // Deep teal glass (glows warm at night)
    netTeal:   [0.28, 0.50, 0.44], // Rolled fishing net
    basket:    [0.82, 0.68, 0.44], // Bamboo fish basket
    eyeWhite:  [0.97, 0.95, 0.90],
    eyePupil:  [0.14, 0.12, 0.11],
    lantern:   [1.00, 0.86, 0.50],
  };

  pushSweptHull(solid, stations, PAL);

  // Iconic Long Son / Vung Tau boat eyes (Mat Ghe) on both sides of the red bow
  for (const side of [-1, 1]) {
    const zBase = side * 0.94;
    const zEye = side * 0.98;
    const n = [0.42, 0.12, side * 0.90];
    // White sclera
    if (side > 0) {
      pushQuad(solid, [3.55, 1.16, zBase], [4.35, 1.30, zBase - 0.34], [4.35, 1.54, zBase - 0.34], [3.55, 1.40, zBase], PAL.eyeWhite, 0, [0, 0, 1, 1], n);
      pushQuad(solid, [3.78, 1.24, zEye], [4.14, 1.31, zEye - 0.16], [4.14, 1.45, zEye - 0.16], [3.78, 1.38, zEye], PAL.eyePupil, 0, [0, 0, 1, 1], n);
    } else {
      pushQuad(solid, [4.35, 1.30, zBase + 0.34], [3.55, 1.16, zBase], [3.55, 1.40, zBase], [4.35, 1.54, zBase + 0.34], PAL.eyeWhite, 0, [0, 0, 1, 1], n);
      pushQuad(solid, [4.14, 1.31, zEye + 0.16], [3.78, 1.24, zEye], [3.78, 1.38, zEye], [4.14, 1.45, zEye + 0.16], PAL.eyePupil, 0, [0, 0, 1, 1], n);
    }
  }

  // Wheelhouse cabin (slightly aft of center)
  pushBox(solid, -0.75, 1.05, 0.0, 1.45, 1.45, 1.02, PAL.cabinWall, 0, PAL.cabinWall);
  // Warm glowing cabin windows (front + sides)
  pushBox(solid, 0.72, 1.55, 0.0, 0.05, 0.56, 0.72, PAL.windowCol, 0.95);
  pushBox(solid, -0.55, 1.55, 1.04, 0.82, 0.52, 0.04, PAL.windowCol, 0.90);
  pushBox(solid, -0.55, 1.55, -1.04, 0.82, 0.52, 0.04, PAL.windowCol, 0.90);

  // Overhanging cabin roof (terracotta) with slight ridge
  pushBox(solid, -0.70, 2.50, 0.0, 1.72, 0.18, 1.18, PAL.cabinRoof, 0, PAL.cabinRoof);
  pushBox(solid, -0.75, 2.68, 0.0, 1.25, 0.10, 0.65, PAL.cabinRoof, 0, PAL.cabinRoof);

  // Short exhaust stack behind cabin
  pushBox(solid, -2.35, 1.08, 0.32, 0.14, 1.65, 0.14, PAL.cabinTrim);

  // Forward wooden mast & warm bow lantern
  pushBox(solid, 1.65, 1.12, 0.0, 0.09, 2.55, 0.09, PAL.cabinTrim);
  pushBox(solid, 1.65, 3.45, 0.0, 0.22, 0.22, 0.22, PAL.lantern, 1.0);
  // Small red pennant flag on mast
  pushQuad(solid, [1.58, 3.15, 0.02], [0.70, 3.05, 0.02], [0.70, 3.35, 0.02], [1.58, 3.42, 0.02], PAL.bowRed, 0, [0, 0, 1, 1], [0, 0, 1]);
  pushQuad(solid, [0.70, 3.05, -0.02], [1.58, 3.15, -0.02], [1.58, 3.42, -0.02], [0.70, 3.35, -0.02], PAL.bowRed, 0, [0, 0, 1, 1], [0, 0, -1]);

  // Stern cargo: rolled fishing net & bamboo fish baskets
  pushBox(solid, -3.55, 1.08, -0.35, 0.72, 0.55, 0.56, PAL.netTeal);
  pushBox(solid, -3.45, 1.08,  0.52, 0.42, 0.46, 0.42, PAL.basket);
  pushBox(solid, -4.35, 1.12,  0.22, 0.38, 0.42, 0.38, PAL.basket);

  // Water contact shadow + bow foam quad (vColor.r = 0.0)
  pushQuad(water, [-6.6, 0, -2.5], [6.8, 0, -2.5], [6.8, 0, 2.5], [-6.6, 0, 2.5], [0, 0, 0], 0, [0, 0, 1, 1], [0, 1, 0]);
  // Trailing animated V-wake quad behind stern (vColor.r = 1.0, uv.x: 0 at stern -> 1 at tail)
  pushQuad(water, [-4.8, 0, -6.2], [-24.5, 0, -6.2], [-24.5, 0, 6.2], [-4.8, 0, 6.2], [1, 0, 0], 0, [0, 0, 1, 1], [0, 1, 0]);

  return { solid, water };
}

// Build Archetype 2: Ghe bau / xuong go mui vom (Traditional curved-canopy wooden sampan)
function buildSampanGeometry() {
  const solid = createMeshBuilder();
  const water = createMeshBuilder();

  const stations = [
    { x: -4.5, wTop: 0.14, wBot: 0.06, yTop: 1.38, yBot: 0.32 },
    { x: -3.0, wTop: 0.82, wBot: 0.52, yTop: 0.96, yBot: 0.14 },
    { x:  0.0, wTop: 1.18, wBot: 0.78, yTop: 0.88, yBot: 0.10 },
    { x:  2.8, wTop: 0.76, wBot: 0.46, yTop: 1.02, yBot: 0.15 },
    { x:  4.6, wTop: 0.10, wBot: 0.04, yTop: 1.56, yBot: 0.36 },
  ];

  const PAL = {
    hullLower: [0.42, 0.28, 0.18], // Dark seasoned timber
    hullUpper: [0.62, 0.43, 0.27], // Warm sao wood
    bowRed:    [0.72, 0.28, 0.20], // Subtle vermilion bow accent
    deckWood:  [0.79, 0.66, 0.48], // Bamboo floorboards
    gunwale:   [0.88, 0.79, 0.62], // Light rattan trim
    canopy:    [0.93, 0.88, 0.76], // Woven nipa-palm / canvas arched canopy
    canopyRib: [0.66, 0.52, 0.35],
    basket:    [0.83, 0.69, 0.45],
    lantern:   [1.00, 0.85, 0.48],
  };

  pushSweptHull(solid, stations, PAL);

  // Arched bamboo/palm-leaf canopy (5 curved segments)
  const cx0 = -1.9, cx1 = 1.4;
  const archPts = [
    [-1.08, 0.90],
    [-0.96, 1.58],
    [-0.48, 2.02],
    [ 0.00, 2.16],
    [ 0.48, 2.02],
    [ 0.96, 1.58],
    [ 1.08, 0.90],
  ];
  for (let i = 0; i < archPts.length - 1; i++) {
    const [zA, yA] = archPts[i];
    const [zB, yB] = archPts[i + 1];
    const col = i === 0 || i === archPts.length - 2 ? PAL.canopyRib : PAL.canopy;
    pushQuad(solid, [cx0, yA, zA], [cx1, yA, zA], [cx1, yB, zB], [cx0, yB, zB], col);
    // Inner face so front/back opening never looks hollow
    pushQuad(solid, [cx1, yA, zA], [cx0, yA, zA], [cx0, yB, zB], [cx1, yB, zB], PAL.canopyRib);
  }

  // Warm lantern hanging under front lip of canopy
  pushBox(solid, 1.42, 1.72, 0.0, 0.16, 0.22, 0.16, PAL.lantern, 1.0);

  // Two woven baskets at the bow
  pushBox(solid, 2.15, 0.82,  0.22, 0.30, 0.34, 0.30, PAL.basket);
  pushBox(solid, 2.48, 0.84, -0.18, 0.24, 0.28, 0.24, PAL.basket);

  // Water shadow & trailing V-wake
  pushQuad(water, [-5.4, 0, -1.9], [5.4, 0, -1.9], [5.4, 0, 1.9], [-5.4, 0, 1.9], [0, 0, 0], 0, [0, 0, 1, 1], [0, 1, 0]);
  pushQuad(water, [-3.8, 0, -4.6], [-18.5, 0, -4.6], [-18.5, 0, 4.6], [-3.8, 0, 4.6], [1, 0, 0], 0, [0, 0, 1, 1], [0, 1, 0]);

  return { solid, water };
}

// Compute smooth stadium-loop position & tangent heading so boats turn gracefully instead of snapping 180deg
function sampleBoatRoute(b, tSec) {
  const dx = b.x1 - b.x0;
  const dy = b.y1 - b.y0;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  // Perpendicular lane offset (narrow ellipse along the river corridor)
  const lane = b.laneOffset ?? 9.5;
  const px = -uy * lane;
  const py = ux * lane;

  const cx = (b.x0 + b.x1) * 0.5;
  const cy = (b.y0 + b.y1) * 0.5;
  const halfLen = len * 0.5;

  // Angular phase in [0, 2*PI)
  const theta = (tSec * b.speed * Math.PI + b.phase * Math.PI * 2) % (Math.PI * 2);
  const ct = Math.cos(theta);
  const st = Math.sin(theta);

  const x = cx + ux * (halfLen * ct) + px * st;
  const z = cy + uy * (halfLen * ct) + py * st;

  // Analytical derivative for exact tangent heading
  const vx = -ux * (halfLen * st) + px * ct;
  const vz = -uy * (halfLen * st) + py * ct;
  const heading = Math.atan2(vz, vx);

  return { x, z, heading };
}

export function createRiverBoatsLayer(gl, compileShader) {
  let disposed = false;

  const vs = compileShader(gl.VERTEX_SHADER, BOAT_VS);
  const fs = compileShader(gl.FRAGMENT_SHADER, BOAT_FS);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);

  const locs = {
    aPos: gl.getAttribLocation(prog, 'aPos'),
    aNormal: gl.getAttribLocation(prog, 'aNormal'),
    aColor: gl.getAttribLocation(prog, 'aColor'),
    aUv: gl.getAttribLocation(prog, 'aUv'),
    uViewProj: gl.getUniformLocation(prog, 'uViewProj'),
    uBoatPos: gl.getUniformLocation(prog, 'uBoatPos'),
    uHeading: gl.getUniformLocation(prog, 'uHeading'),
    uScale: gl.getUniformLocation(prog, 'uScale'),
    uPop: gl.getUniformLocation(prog, 'uPop'),
    uTime: gl.getUniformLocation(prog, 'uTime'),
    uPhase: gl.getUniformLocation(prog, 'uPhase'),
    uPass: gl.getUniformLocation(prog, 'uPass'),
    uSunDir: gl.getUniformLocation(prog, 'uSunDir'),
    uSunCol: gl.getUniformLocation(prog, 'uSunCol'),
    uEyePos: gl.getUniformLocation(prog, 'uEyePos'),
    uFogStrength: gl.getUniformLocation(prog, 'uFogStrength'),
    uSkyCol: gl.getUniformLocation(prog, 'uSkyCol'),
    uAlpha: gl.getUniformLocation(prog, 'uAlpha'),
    uNight: gl.getUniformLocation(prog, 'uNight'),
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

    const uv = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uv);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.uv), gl.STATIC_DRAW);

    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.idx), gl.STATIC_DRAW);

    return { pos, norm, col, uv, ibo, count: m.idx.length };
  }

  const trawlerGeo = buildTrawlerGeometry();
  const sampanGeo = buildSampanGeometry();
  const MODELS = {
    trawler: { solid: upload(trawlerGeo.solid), water: upload(trawlerGeo.water) },
    sampan:  { solid: upload(sampanGeo.solid),  water: upload(sampanGeo.water)  },
  };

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

    gl.bindBuffer(gl.ARRAY_BUFFER, b.uv);
    gl.enableVertexAttribArray(locs.aUv);
    gl.vertexAttribPointer(locs.aUv, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ibo);
  }

  function draw(basis, cam, light, now = 0) {
    if (disposed || !gl || gl.isContextLost()) return;
    // Fade in smoothly once zoomed slightly beyond full-island overview
    const zoomAlpha = Math.max(0, Math.min(1, (cam.zoom - 1.15) / 0.45));
    if (zoomAlpha <= 0.01) return;

    const tiltPop = Math.max(0.45, Math.min(1.0, 0.45 + (cam.tilt / 40) * 0.55));
    const fogTilt = Math.max(0, Math.min(1, (cam.tilt - 20) / 36));
    const tSec = now * 0.001;

    gl.useProgram(prog);
    gl.uniformMatrix4fv(locs.uViewProj, false, basis.vp);
    gl.uniform3fv(locs.uSunDir, light.dir);
    gl.uniform3fv(locs.uSunCol, light.sun);
    gl.uniform3f(locs.uEyePos, basis.eye[0], basis.eye[1], basis.eye[2]);
    gl.uniform1f(locs.uFogStrength, 0.00011 + fogTilt * 0.00072);
    gl.uniform3fv(locs.uSkyCol, light.sky);
    gl.uniform1f(locs.uAlpha, zoomAlpha);
    gl.uniform1f(locs.uNight, light.night ?? 0);
    gl.uniform1f(locs.uPop, tiltPop);
    gl.uniform1f(locs.uTime, tSec);

    const sampled = LIVING_BOATS.map((b) => ({
      boat: b,
      model: MODELS[b.type] || MODELS.trawler,
      pose: sampleBoatRoute(b, tSec),
    }));

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // Pass 1: Water contact shadows & animated V-wakes
    gl.uniform1f(locs.uPass, 1.0);
    gl.depthMask(false);
    for (const { boat, model, pose } of sampled) {
      gl.uniform2f(locs.uBoatPos, pose.x, pose.z);
      gl.uniform1f(locs.uHeading, pose.heading);
      gl.uniform1f(locs.uScale, (boat.scale ?? 1.0) * 1.15);
      gl.uniform1f(locs.uPhase, boat.phase ?? 0);
      bindBuf(model.water);
      gl.drawElements(gl.TRIANGLES, model.water.count, gl.UNSIGNED_SHORT, 0);
    }

    // Pass 2: Solid 3D cel-shaded boats
    gl.uniform1f(locs.uPass, 0.0);
    gl.depthMask(true);
    for (const { boat, model, pose } of sampled) {
      gl.uniform2f(locs.uBoatPos, pose.x, pose.z);
      gl.uniform1f(locs.uHeading, pose.heading);
      gl.uniform1f(locs.uScale, (boat.scale ?? 1.0) * 1.15);
      gl.uniform1f(locs.uPhase, boat.phase ?? 0);
      bindBuf(model.solid);
      gl.drawElements(gl.TRIANGLES, model.solid.count, gl.UNSIGNED_SHORT, 0);
    }

    gl.disable(gl.BLEND);
    gl.disableVertexAttribArray(locs.aPos);
    gl.disableVertexAttribArray(locs.aNormal);
    gl.disableVertexAttribArray(locs.aColor);
    gl.disableVertexAttribArray(locs.aUv);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (gl && !gl.isContextLost()) {
      for (const m of Object.values(MODELS)) {
        for (const b of [m.solid, m.water]) {
          gl.deleteBuffer(b.pos);
          gl.deleteBuffer(b.norm);
          gl.deleteBuffer(b.col);
          gl.deleteBuffer(b.uv);
          gl.deleteBuffer(b.ibo);
        }
      }
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    }
  }

  return { draw, dispose };
}
