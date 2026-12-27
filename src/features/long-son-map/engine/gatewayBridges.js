// High-Craft 3D Gateway Bridges (Cau Ba Nanh & Cau Go Gang)
// Exact road centerlines verified to <0.5px directly on overview.webp:
// - Cau Ba Nanh:  (1122.0, 86.0)  -> (1098.0, 148.0), halfW = 3.6
// - Cau Go Gang:  (2254.0, 980.5) -> (2340.0, 980.5), halfW = 3.6
// Built with the exact architectural detail & cel-shaded paper-craft shader language of chaVaBridge.js:
// dashed center markings, raised sidewalks, haunched box girder, T-piers with water foam collars,
// open baluster railings, stone abutment wing-walls, and gooseneck streetlamps with night glow.

const BRIDGES = [
  {
    name: 'Cau Ba Nanh',
    x0: 1122.0, z0: 86.0,
    x1: 1098.0, z1: 148.0,
    halfW: 3.6,
    hBase: 0.06,
    hMax: 3.8,
    pierTs: [0.32, 0.68],
    lampTs: [0.22, 0.50, 0.78],
  },
  {
    name: 'Cau Go Gang',
    x0: 2254.0, z0: 980.5,
    x1: 2340.0, z1: 980.5,
    halfW: 3.6,
    hBase: 0.06,
    hMax: 4.8,
    pierTs: [0.26, 0.50, 0.74],
    lampTs: [0.18, 0.40, 0.60, 0.82],
  },
];

const GB_VS = `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute vec4 aMat; // x = matId, y = u (along bridge or shadow u), z = v (across -1..1 or shadow v), w = ao

  uniform mat4 uViewProj;
  uniform float uPop;
  uniform float uShadowPass;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec4 vMat;

  void main() {
    float wy = uShadowPass > 0.5 ? 0.07 : (aPos.y * uPop);
    vec3 wp = vec3(aPos.x, wy, aPos.z);
    vNormal = aNormal;
    vWorldPos = wp;
    vMat = aMat;
    gl_Position = uViewProj * vec4(wp, 1.0);
  }
`;

const GB_FS = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec4 vMat;

  uniform vec3 uSunDir;
  uniform vec3 uSunCol;
  uniform vec3 uEyePos;
  uniform float uFogStrength;
  uniform vec3 uSkyCol;
  uniform float uAlpha;
  uniform float uShadowPass;
  uniform float uNight;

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
      float u = vMat.y;
      float v = vMat.z;
      if (vMat.x < 0.5) {
        // Soft bridge deck shadow on water
        float across = 1.0 - smoothstep(0.25, 1.0, abs(v));
        float along = smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.92, 1.0, u));
        float a = across * along * 0.26 * uAlpha * (1.0 - fog);
        if (a < 0.01) discard;
        gl_FragColor = vec4(mix(vec3(0.14, 0.28, 0.34), uSkyCol, fog), a);
      } else {
        // Pier water shadow + white river foam collar
        vec2 p = abs(vec2(u, v) * 2.0 - 1.0);
        vec2 q = max(p - vec2(0.44, 0.40), 0.0);
        float d = length(q);
        float sh = (1.0 - smoothstep(0.02, 0.52, d)) * 0.38 * uAlpha * (1.0 - fog);
        float foam = smoothstep(0.18, 0.28, d) * (1.0 - smoothstep(0.28, 0.42, d)) * 0.30 * uAlpha * (1.0 - fog);
        float totalA = sh + foam;
        if (totalA < 0.01) discard;
        vec3 col = mix(vec3(0.13, 0.27, 0.33), vec3(0.96, 0.97, 0.94), foam / max(0.001, totalA));
        gl_FragColor = vec4(mix(col, uSkyCol, fog), totalA);
      }
      return;
    }

    float matId = vMat.x;
    float ao = vMat.w;
    float grain = (hash21(floor(vWorldPos.xz * 2.5)) - 0.5) * 0.036;
    vec3 albedo = vec3(0.86, 0.83, 0.76);

    if (matId < 0.5) {
      // Road asphalt + crisp dashed center lane + white shoulder lines + sidewalks
      float u = vMat.y;
      float av = abs(vMat.z);
      albedo = vec3(0.84, 0.80, 0.73) + grain * 0.7;
      // Sidewalks (outer 22%)
      if (av > 0.76) {
        albedo = vec3(0.93, 0.90, 0.82) + grain * 0.45;
      } else {
        // Crisp white edge lines
        float edgeLine = smoothstep(0.68, 0.71, av) * (1.0 - smoothstep(0.73, 0.75, av));
        // Dashed center divider
        float dash = step(0.45, fract(u * 14.0));
        float centerLine = (1.0 - smoothstep(0.03, 0.06, av)) * dash;
        albedo = mix(albedo, vec3(0.98, 0.96, 0.90), max(edgeLine * 0.75, centerLine * 0.88));
      }
    } else if (matId < 1.5) {
      // Concrete box girder & piers (warm sunlit architectural concrete)
      albedo = vec3(0.88, 0.85, 0.78) + grain * 0.55;
    } else if (matId < 2.5) {
      // Steel/painted railing & lamp posts (slate-bronze)
      albedo = vec3(0.36, 0.40, 0.42);
    } else if (matId < 3.5) {
      // Stone abutment wing walls
      albedo = vec3(0.77, 0.73, 0.65) + grain * 0.8;
    } else {
      // Warm emissive streetlamp head
      float nb = mix(0.72, 1.25, smoothstep(0.10, 0.55, uNight));
      vec3 glowCol = vec3(1.0, 0.86, 0.50) * nb;
      gl_FragColor = vec4(mix(glowCol, uSkyCol, fog), uAlpha);
      return;
    }

    vec3 n = normalize(vNormal);
    vec3 l = normalize(vec3(uSunDir.x, abs(uSunDir.y) + 0.60, uSunDir.z));
    float diff = max(dot(n, l), 0.0);
    float cel = mix(0.81, 1.07, smoothstep(0.16, 0.44, diff));
    vec3 col = clamp(albedo, 0.0, 1.0) * cel * ao * uSunCol;

    // Warm golden lamp glow on bridge roadway at dusk/night
    if (matId < 0.5 && uNight > 0.12) {
      float ng = smoothstep(0.12, 0.60, uNight);
      float lampPool = pow(0.5 + 0.5 * cos(vMat.y * 18.85), 2.2) * (1.0 - smoothstep(0.55, 0.95, abs(vMat.z)));
      col += vec3(0.34, 0.24, 0.08) * lampPool * ng;
    }

    gl_FragColor = vec4(mix(col, uSkyCol, fog), uAlpha);
  }
`;

const TRAFFIC_VS = `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute vec4 aColor; // rgb = vehicle color, a = emissive (0 = body, 1 = lamp, 2 = beam)

  uniform mat4 uViewProj;
  uniform vec3 uVehOrigin; // x, y, z on bridge deck
  uniform vec2 uVehDir;    // ux, uz along travel direction
  uniform float uVehPitch; // slope angle along bridge arch
  uniform float uPop;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec4 vColor;

  void main() {
    float cp = cos(uVehPitch), sp = sin(uVehPitch);
    vec3 lp = vec3(aPos.x * cp - aPos.y * sp, aPos.x * sp + aPos.y * cp, aPos.z);
    vec2 u = uVehDir;
    vec2 p = vec2(-u.y, u.x);
    vec3 wp = vec3(
      uVehOrigin.x + u.x * lp.x + p.x * lp.z,
      uVehOrigin.y * uPop + lp.y * uPop,
      uVehOrigin.z + u.y * lp.x + p.y * lp.z
    );
    vec3 rn = vec3(
      u.x * aNormal.x + p.x * aNormal.z,
      aNormal.y,
      u.y * aNormal.x + p.y * aNormal.z
    );
    vWorldPos = wp;
    vNormal = normalize(rn);
    vColor = aColor;
    gl_Position = uViewProj * vec4(wp, 1.0);
  }
`;

const TRAFFIC_FS = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec4 vColor;

  uniform vec3 uSunDir;
  uniform vec3 uSunCol;
  uniform vec3 uEyePos;
  uniform float uFogStrength;
  uniform vec3 uSkyCol;
  uniform float uAlpha;
  uniform float uNight;

  void main() {
    float dist = length(vWorldPos - uEyePos);
    float rawFog = 1.0 - exp(-max(0.0, dist - 560.0) * uFogStrength);
    float fog = smoothstep(0.0, 0.95, clamp(rawFog, 0.0, 1.0));
    if (fog > 0.93) discard;

    if (vColor.a > 1.5) {
      // Soft headlight cone on deck at dusk/night
      float ng = smoothstep(0.10, 0.55, uNight);
      float a = 0.24 * ng * uAlpha * (1.0 - fog);
      if (a < 0.01) discard;
      gl_FragColor = vec4(mix(vec3(1.0, 0.88, 0.56), uSkyCol, fog), a);
      return;
    }

    if (vColor.a > 0.5) {
      float boost = mix(0.85, 1.35, smoothstep(0.10, 0.55, uNight));
      gl_FragColor = vec4(mix(vColor.rgb * boost, uSkyCol, fog), uAlpha);
      return;
    }

    vec3 n = normalize(vNormal);
    vec3 l = normalize(vec3(uSunDir.x, abs(uSunDir.y) + 0.60, uSunDir.z));
    float diff = max(dot(n, l), 0.0);
    float cel = mix(0.80, 1.08, smoothstep(0.16, 0.44, diff));
    vec3 col = vColor.rgb * cel * uSunCol;
    gl_FragColor = vec4(mix(col, uSkyCol, fog), uAlpha);
  }
`;

function deckHeight(b, t) {
  const s = Math.sin(Math.PI * Math.max(0, Math.min(1, t)));
  return b.hBase + b.hMax * Math.pow(s, 1.28);
}

function girderDepth(b, t) {
  const supports = [0.0, ...b.pierTs, 1.0];
  let idx = 0;
  for (let i = 0; i < supports.length - 1; i++) {
    if (t >= supports[i] && t <= supports[i + 1]) {
      idx = i;
      break;
    }
  }
  const a = supports[idx];
  const c = supports[idx + 1];
  const half = Math.max(0.01, (c - a) * 0.5);
  const dA = (t - a) / half;
  const dC = (c - t) / half;
  const wA = a === 0.0 ? 0.3 : 1.0;
  const wC = c === 1.0 ? 0.3 : 1.0;
  const haunch = Math.max(Math.pow(Math.max(0, 1 - dA), 2.2) * wA, Math.pow(Math.max(0, 1 - dC), 2.2) * wC);
  const raw = 0.55 + 1.15 * haunch;
  const endFade = Math.min(1, Math.min(t / 0.10, (1 - t) / 0.10));
  return 0.12 + (raw - 0.12) * endFade;
}

function pushQuad(m, p0, p1, p2, p3, n, mat0, mat1, mat2, mat3) {
  const base = m.pos.length / 3;
  const pts = [p0, p1, p2, p3];
  const mats = [mat0, mat1, mat2, mat3];
  for (let i = 0; i < 4; i++) {
    m.pos.push(pts[i][0], pts[i][1], pts[i][2]);
    m.norm.push(n[0], n[1], n[2]);
    m.mat.push(mats[i][0], mats[i][1], mats[i][2], mats[i][3]);
  }
  m.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function pushOrientedBox(m, cx, y0, cz, hl, hy, hw, ux, uz, px, pz, matId, ao = 1.0) {
  const pt = (dl, y, dw) => [cx + ux * dl + px * dw, y, cz + uz * dl + pz * dw];
  const y1 = y0 + hy;
  const M = [matId, 0, 0, ao];
  const Mbot = [matId, 0, 0, ao * 0.85];
  // Top
  pushQuad(m, pt(-hl, y1, hw), pt(hl, y1, hw), pt(hl, y1, -hw), pt(-hl, y1, -hw), [0, 1, 0], M, M, M, M);
  // Sides (+perp, -perp)
  pushQuad(m, pt(-hl, y0, hw), pt(hl, y0, hw), pt(hl, y1, hw), pt(-hl, y1, hw), [px, 0, pz], Mbot, Mbot, M, M);
  pushQuad(m, pt(hl, y0, -hw), pt(-hl, y0, -hw), pt(-hl, y1, -hw), pt(hl, y1, -hw), [-px, 0, -pz], Mbot, Mbot, M, M);
  // Ends (+u, -u)
  pushQuad(m, pt(hl, y0, hw), pt(hl, y0, -hw), pt(hl, y1, -hw), pt(hl, y1, hw), [ux, 0, uz], Mbot, Mbot, M, M);
  pushQuad(m, pt(-hl, y0, -hw), pt(-hl, y0, hw), pt(-hl, y1, hw), pt(-hl, y1, -hw), [-ux, 0, -uz], Mbot, Mbot, M, M);
}

function buildGatewayBridgesGeometry() {
  const solid = { pos: [], norm: [], mat: [], idx: [] };
  const shadow = { pos: [], norm: [], mat: [], idx: [] };

  for (const b of BRIDGES) {
    const dx = b.x1 - b.x0;
    const dz = b.z1 - b.z0;
    const len = Math.hypot(dx, dz);
    const ux = dx / len;
    const uz = dz / len;
    const px = -uz;
    const pz = ux;
    const hw = b.halfW;
    const swW = hw * 0.76; // Inner road half-width (outer 24% is raised sidewalk)

    const segs = 20;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const ax = b.x0 + dx * t0, az = b.z0 + dz * t0;
      const bx = b.x0 + dx * t1, bz = b.z0 + dz * t1;
      const ay = deckHeight(b, t0);
      const by = deckHeight(b, t1);
      const asof = Math.max(0.04, ay - girderDepth(b, t0));
      const bsof = Math.max(0.04, by - girderDepth(b, t1));

      // 1. Roadway deck with exact (u, v) for crisp lane markings
      pushQuad(
        solid,
        [ax - px * hw, ay, az - pz * hw],
        [bx - px * hw, by, bz - pz * hw],
        [bx + px * hw, by, bz + pz * hw],
        [ax + px * hw, ay, az + pz * hw],
        [0, 1, 0],
        [0, t0, -1, 1.0], [0, t1, -1, 1.0], [0, t1, 1, 1.0], [0, t0, 1, 1.0]
      );

      // 2. Raised concrete sidewalks & curbs on both sides
      const curbH = 0.24;
      for (const sgn of [-1, 1]) {
        const wIn = swW * sgn;
        const wOut = hw * sgn;
        // Sidewalk top
        pushQuad(
          solid,
          [ax + px * wIn, ay + curbH, az + pz * wIn],
          [bx + px * wIn, by + curbH, bz + pz * wIn],
          [bx + px * wOut, by + curbH, bz + pz * wOut],
          [ax + px * wOut, ay + curbH, az + pz * wOut],
          [0, 1, 0],
          [1, t0, sgn, 1.0], [1, t1, sgn, 1.0], [1, t1, sgn, 1.0], [1, t0, sgn, 1.0]
        );
        // Inner curb face
        pushQuad(
          solid,
          [ax + px * wIn, ay, az + pz * wIn],
          [bx + px * wIn, by, bz + pz * wIn],
          [bx + px * wIn, by + curbH, bz + pz * wIn],
          [ax + px * wIn, ay + curbH, az + pz * wIn],
          [-px * sgn, 0, -pz * sgn],
          [1, t0, 0, 0.88], [1, t1, 0, 0.88], [1, t1, 0, 0.96], [1, t0, 0, 0.96]
        );

        // 3. Haunched box girder outer fasciae
        const gOut = hw * sgn;
        const gBot = (hw - 0.55) * sgn;
        if (sgn > 0) {
          pushQuad(
            solid,
            [ax + px * gBot, asof, az + pz * gBot],
            [bx + px * gBot, bsof, bz + pz * gBot],
            [bx + px * gOut, by + curbH, bz + pz * gOut],
            [ax + px * gOut, ay + curbH, az + pz * gOut],
            [px * 0.94, -0.34, pz * 0.94],
            [1, t0, 0, 0.80], [1, t1, 0, 0.80], [1, t1, 0, 0.98], [1, t0, 0, 0.98]
          );
        } else {
          pushQuad(
            solid,
            [bx + px * gBot, bsof, bz + pz * gBot],
            [ax + px * gBot, asof, az + pz * gBot],
            [ax + px * gOut, ay + curbH, az + pz * gOut],
            [bx + px * gOut, by + curbH, bz + pz * gOut],
            [-px * 0.94, -0.34, -pz * 0.94],
            [1, t1, 0, 0.80], [1, t0, 0, 0.80], [1, t0, 0, 0.98], [1, t1, 0, 0.98]
          );
        }

        // 4. Open steel bridge railings (top handrail + mid-rail)
        const rOff = (hw - 0.14) * sgn;
        for (const rh of [curbH + 0.42, curbH + 0.82]) {
          const rThick = 0.08;
          pushQuad(
            solid,
            [ax + px * rOff, ay + rh, az + pz * rOff],
            [bx + px * rOff, by + rh, bz + pz * rOff],
            [bx + px * rOff, by + rh + rThick, bz + pz * rOff],
            [ax + px * rOff, ay + rh + rThick, az + pz * rOff],
            [px * sgn, 0.2, pz * sgn],
            [2, 0, 0, 1.0], [2, 0, 0, 1.0], [2, 0, 0, 1.0], [2, 0, 0, 1.0]
          );
        }
      }

      // 5. Soft water shadow band beneath the bridge
      const shW = hw + 2.2;
      pushQuad(
        shadow,
        [ax - px * shW + 1.4, 0, az - pz * shW + 1.6],
        [bx - px * shW + 1.4, 0, bz - pz * shW + 1.6],
        [bx + px * shW + 1.4, 0, bz + pz * shW + 1.6],
        [ax + px * shW + 1.4, 0, az + pz * shW + 1.6],
        [0, 1, 0],
        [0, t0, -1, 1], [0, t1, -1, 1], [0, t1, 1, 1], [0, t0, 1, 1]
      );
    }

    // 6. Vertical railing balusters along both sides
    const balusterCount = Math.max(12, Math.round(len / 4.2));
    for (let i = 0; i <= balusterCount; i++) {
      const t = i / balusterCount;
      const mx = b.x0 + dx * t;
      const mz = b.z0 + dz * t;
      const my = deckHeight(b, t) + 0.22;
      for (const sgn of [-1, 1]) {
        const bx = mx + px * sgn * (hw - 0.14);
        const bz = mz + pz * sgn * (hw - 0.14);
        pushOrientedBox(solid, bx, my, bz, 0.08, 0.72, 0.08, ux, uz, px, pz, 2, 0.95);
      }
    }

    // 7. Stone abutment wing-walls at both bridge ends
    for (const endT of [0.02, 0.98]) {
      const ex = b.x0 + dx * endT;
      const ez = b.z0 + dz * endT;
      for (const sgn of [-1, 1]) {
        const ax = ex + px * sgn * (hw + 0.35);
        const az = ez + pz * sgn * (hw + 0.35);
        pushOrientedBox(solid, ax, 0.0, az, 1.8, 0.85, 0.42, ux, uz, px, pz, 3, 0.92);
      }
    }

    // 8. Detailed T-shaped river piers with wider pile caps + water foam collars
    for (const pt of b.pierTs) {
      const mx = b.x0 + dx * pt;
      const mz = b.z0 + dz * pt;
      const soff = Math.max(0.4, deckHeight(b, pt) - girderDepth(b, pt));
      // Pile cap at waterline
      pushOrientedBox(solid, mx, 0.0, mz, 1.35, 0.55, hw * 0.92, ux, uz, px, pz, 1, 0.85);
      // Twin pier columns
      for (const sgn of [-0.52, 0.52]) {
        const cx = mx + px * sgn * hw;
        const cz = mz + pz * sgn * hw;
        pushOrientedBox(solid, cx, 0.45, cz, 0.72, Math.max(0.3, soff - 0.65), 0.72, ux, uz, px, pz, 1, 0.92);
      }
      // Pier cap beam under girder
      pushOrientedBox(solid, mx, Math.max(0.3, soff - 0.38), mz, 0.92, 0.48, hw * 0.88, ux, uz, px, pz, 1, 0.96);

      // Pier water foam collar
      const fL = 2.8, fW = hw + 1.8;
      const fpt = (dl, dw) => [mx + ux * dl + px * dw, 0, mz + uz * dl + pz * dw];
      pushQuad(
        shadow,
        fpt(-fL, -fW), fpt(fL, -fW), fpt(fL, fW), fpt(-fL, fW),
        [0, 1, 0],
        [1, 0, 0, 1], [1, 1, 0, 1], [1, 1, 1, 1], [1, 0, 1, 1]
      );
    }

    // 9. Curved gooseneck streetlamps arcing over the roadway
    for (const lt of b.lampTs) {
      const mx = b.x0 + dx * lt;
      const mz = b.z0 + dz * lt;
      const my = deckHeight(b, lt) + 0.24;
      for (const sgn of [-1, 1]) {
        const lx = mx + px * sgn * (hw - 0.16);
        const lz = mz + pz * sgn * (hw - 0.16);
        // Vertical slender post
        pushOrientedBox(solid, lx, my, lz, 0.09, 2.35, 0.09, ux, uz, px, pz, 2, 0.95);
        // Horizontal gooseneck arm reaching inward over roadway
        const armCx = lx - px * sgn * 0.55;
        const armCz = lz - pz * sgn * 0.55;
        pushOrientedBox(solid, armCx, my + 2.30, armCz, 0.07, 0.09, 0.58, ux, uz, px, pz, 2, 0.98);
        // Warm amber lamp fixture head
        const headX = lx - px * sgn * 1.05;
        const headZ = lz - pz * sgn * 1.05;
        pushOrientedBox(solid, headX, my + 2.18, headZ, 0.22, 0.14, 0.18, ux, uz, px, pz, 4, 1.0);
      }
    }
  }

  return { solid, shadow };
}

function buildVehicleMesh(bodyCol, roofCol, isTruck = false) {
  const solid = { pos: [], norm: [], col: [], idx: [] };
  const beam = { pos: [], norm: [], col: [], idx: [] };

  const addBox = (m, cx, y0, cz, hx, hy, hz, col, em = 0) => {
    const x0 = cx - hx, x1 = cx + hx, y1 = y0 + hy, z0 = cz - hz, z1 = cz + hz;
    const q = (p0, p1, p2, p3, n) => {
      const base = m.pos.length / 3;
      for (const pt of [p0, p1, p2, p3]) {
        m.pos.push(pt[0], pt[1], pt[2]);
        m.norm.push(n[0], n[1], n[2]);
        m.col.push(col[0], col[1], col[2], em);
      }
      m.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
    q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
    q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
    q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
    q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
  };

  const WHEEL = [0.22, 0.22, 0.23];
  const GLASS = [0.26, 0.36, 0.42];
  const HEAD  = [1.00, 0.90, 0.56];
  const TAIL  = [0.92, 0.26, 0.22];

  if (isTruck) {
    // Compact coastal cargo truck
    addBox(solid,  0.0, 0.16, 0, 1.35, 0.30, 0.58, bodyCol);
    addBox(solid,  0.72, 0.46, 0, 0.48, 0.58, 0.54, bodyCol);
    addBox(solid,  1.21, 0.62, 0, 0.03, 0.32, 0.44, GLASS);
    addBox(solid, -0.45, 0.46, 0, 0.78, 0.66, 0.56, roofCol);
    // Wheels
    for (const wx of [-0.75, 0.78]) for (const wz of [-0.56, 0.56]) addBox(solid, wx, 0.0, wz, 0.22, 0.24, 0.08, WHEEL);
    // Headlights & taillights
    for (const lz of [-0.36, 0.36]) {
      addBox(solid,  1.36, 0.32, lz, 0.05, 0.12, 0.10, HEAD, 1.0);
      addBox(solid, -1.36, 0.30, lz, 0.05, 0.10, 0.10, TAIL, 1.0);
    }
  } else {
    // Sleek sedan car
    addBox(solid,  0.0, 0.14, 0, 1.15, 0.36, 0.54, bodyCol);
    addBox(solid, -0.10, 0.50, 0, 0.58, 0.34, 0.46, roofCol);
    addBox(solid,  0.49, 0.54, 0, 0.03, 0.24, 0.38, GLASS);
    for (const wx of [-0.66, 0.66]) for (const wz of [-0.52, 0.52]) addBox(solid, wx, 0.0, wz, 0.20, 0.22, 0.07, WHEEL);
    for (const lz of [-0.34, 0.34]) {
      addBox(solid,  1.16, 0.28, lz, 0.05, 0.11, 0.10, HEAD, 1.0);
      addBox(solid, -1.16, 0.28, lz, 0.05, 0.10, 0.10, TAIL, 1.0);
    }
  }

  // Forward headlight cone triangle on bridge surface
  const bStart = isTruck ? 1.38 : 1.18;
  const base = beam.pos.length / 3;
  const pts = [
    [bStart, 0.08, -0.35],
    [bStart + 4.2, 0.08, -1.15],
    [bStart + 4.2, 0.08,  1.15],
    [bStart, 0.08,  0.35],
  ];
  for (const pt of pts) {
    beam.pos.push(pt[0], pt[1], pt[2]);
    beam.norm.push(0, 1, 0);
    beam.col.push(1.0, 0.88, 0.56, 2.0);
  }
  beam.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);

  return { solid, beam };
}

const BRIDGE_TRAFFIC = [
  // Cau Ba Nanh (bridgeIdx 0)
  { bIdx: 0, dir:  1, speed: 0.11, phase: 0.08, style: 0 },
  { bIdx: 0, dir:  1, speed: 0.09, phase: 0.62, style: 2 },
  { bIdx: 0, dir: -1, speed: 0.12, phase: 0.30, style: 1 },
  { bIdx: 0, dir: -1, speed: 0.10, phase: 0.82, style: 3 },
  // Cau Go Gang (bridgeIdx 1)
  { bIdx: 1, dir:  1, speed: 0.10, phase: 0.15, style: 1 },
  { bIdx: 1, dir:  1, speed: 0.085, phase: 0.55, style: 3 },
  { bIdx: 1, dir:  1, speed: 0.115, phase: 0.88, style: 0 },
  { bIdx: 1, dir: -1, speed: 0.105, phase: 0.22, style: 2 },
  { bIdx: 1, dir: -1, speed: 0.09, phase: 0.72, style: 0 },
];

export function createGatewayBridgesLayer(gl, compileShader, isLowPerf = false) {
  let disposed = false;
  const vs = compileShader(gl.VERTEX_SHADER, GB_VS);
  const fs = compileShader(gl.FRAGMENT_SHADER, GB_FS);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);

  const locs = {
    aPos: gl.getAttribLocation(prog, 'aPos'),
    aNormal: gl.getAttribLocation(prog, 'aNormal'),
    aMat: gl.getAttribLocation(prog, 'aMat'),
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
  };

  function upload(m) {
    const pos = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pos);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.pos), gl.STATIC_DRAW);

    const norm = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, norm);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.norm), gl.STATIC_DRAW);

    const mat = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, mat);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.mat), gl.STATIC_DRAW);

    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.idx), gl.STATIC_DRAW);

    return { pos, norm, mat, ibo, count: m.idx.length };
  }

  const geo = buildGatewayBridgesGeometry();
  const solidBuf = upload(geo.solid);
  const shadowBuf = upload(geo.shadow);

  // Traffic program & 4 vehicle styles (sedans + coastal cargo trucks)
  const tVs = compileShader(gl.VERTEX_SHADER, TRAFFIC_VS);
  const tFs = compileShader(gl.FRAGMENT_SHADER, TRAFFIC_FS);
  const trafficProg = gl.createProgram();
  gl.attachShader(trafficProg, tVs);
  gl.attachShader(trafficProg, tFs);
  gl.linkProgram(trafficProg);

  const tLocs = {
    aPos: gl.getAttribLocation(trafficProg, 'aPos'),
    aNormal: gl.getAttribLocation(trafficProg, 'aNormal'),
    aColor: gl.getAttribLocation(trafficProg, 'aColor'),
    uViewProj: gl.getUniformLocation(trafficProg, 'uViewProj'),
    uVehOrigin: gl.getUniformLocation(trafficProg, 'uVehOrigin'),
    uVehDir: gl.getUniformLocation(trafficProg, 'uVehDir'),
    uVehPitch: gl.getUniformLocation(trafficProg, 'uVehPitch'),
    uPop: gl.getUniformLocation(trafficProg, 'uPop'),
    uSunDir: gl.getUniformLocation(trafficProg, 'uSunDir'),
    uSunCol: gl.getUniformLocation(trafficProg, 'uSunCol'),
    uEyePos: gl.getUniformLocation(trafficProg, 'uEyePos'),
    uFogStrength: gl.getUniformLocation(trafficProg, 'uFogStrength'),
    uSkyCol: gl.getUniformLocation(trafficProg, 'uSkyCol'),
    uAlpha: gl.getUniformLocation(trafficProg, 'uAlpha'),
    uNight: gl.getUniformLocation(trafficProg, 'uNight'),
  };

  function uploadVeh(m) {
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

  const VEH_STYLES = [
    buildVehicleMesh([0.92, 0.89, 0.82], [0.96, 0.94, 0.89], false), // Warm ivory sedan
    buildVehicleMesh([0.74, 0.36, 0.28], [0.80, 0.44, 0.35], false), // Terracotta sedan
    buildVehicleMesh([0.36, 0.54, 0.58], [0.46, 0.62, 0.65], false), // Coastal teal sedan
    buildVehicleMesh([0.32, 0.48, 0.52], [0.92, 0.88, 0.78], true),  // Coastal cargo truck
  ].map((v) => ({ solid: uploadVeh(v.solid), beam: uploadVeh(v.beam) }));

  function bindVeh(b) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b.pos);
    gl.enableVertexAttribArray(tLocs.aPos);
    gl.vertexAttribPointer(tLocs.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b.norm);
    gl.enableVertexAttribArray(tLocs.aNormal);
    gl.vertexAttribPointer(tLocs.aNormal, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b.col);
    gl.enableVertexAttribArray(tLocs.aColor);
    gl.vertexAttribPointer(tLocs.aColor, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ibo);
  }

  function bindBuf(b) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b.pos);
    gl.enableVertexAttribArray(locs.aPos);
    gl.vertexAttribPointer(locs.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, b.norm);
    gl.enableVertexAttribArray(locs.aNormal);
    gl.vertexAttribPointer(locs.aNormal, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, b.mat);
    gl.enableVertexAttribArray(locs.aMat);
    gl.vertexAttribPointer(locs.aMat, 4, gl.FLOAT, false, 0, 0);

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
    const night = light.night ?? 0;
    gl.useProgram(prog);
    gl.uniformMatrix4fv(locs.uViewProj, false, basis.vp);
    gl.uniform1f(locs.uPop, pop);
    gl.uniform3fv(locs.uSunDir, light.dir);
    gl.uniform3fv(locs.uSunCol, light.sun);
    gl.uniform3f(locs.uEyePos, basis.eye[0], basis.eye[1], basis.eye[2]);
    gl.uniform1f(locs.uFogStrength, 0.00011 + fogTilt * 0.00072);
    gl.uniform3fv(locs.uSkyCol, light.sky);
    gl.uniform1f(locs.uAlpha, pop);
    gl.uniform1f(locs.uNight, night);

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

    gl.disableVertexAttribArray(locs.aPos);
    gl.disableVertexAttribArray(locs.aNormal);
    gl.disableVertexAttribArray(locs.aMat);

    // Animated 2-way 3D traffic gliding smoothly across Cau Ba Nanh & Cau Go Gang
    if (pop > 0.25) {
      const tSec = now * 0.001;
      gl.useProgram(trafficProg);
      gl.uniformMatrix4fv(tLocs.uViewProj, false, basis.vp);
      gl.uniform1f(tLocs.uPop, pop);
      gl.uniform3fv(tLocs.uSunDir, light.dir);
      gl.uniform3fv(tLocs.uSunCol, light.sun);
      gl.uniform3f(tLocs.uEyePos, basis.eye[0], basis.eye[1], basis.eye[2]);
      gl.uniform1f(tLocs.uFogStrength, 0.00011 + fogTilt * 0.00072);
      gl.uniform3fv(tLocs.uSkyCol, light.sky);
      gl.uniform1f(tLocs.uNight, night);

      for (const v of BRIDGE_TRAFFIC) {
        const b = BRIDGES[v.bIdx];
        const rawT = (tSec * v.speed + v.phase) % 1.0;
        const t = v.dir > 0 ? rawT : 1.0 - rawT;
        const edgeFade = Math.min(1, Math.min(t / 0.08, (1.0 - t) / 0.08));
        if (edgeFade <= 0.01) continue;

        const dx = b.x1 - b.x0;
        const dz = b.z1 - b.z0;
        const len = Math.hypot(dx, dz);
        const ux = (dx / len) * v.dir;
        const uz = (dz / len) * v.dir;
        const px = -uz;
        const pz = ux;
        const laneOff = b.halfW * 0.36; // Right-hand traffic lane

        const y0 = deckHeight(b, t);
        const tNext = Math.max(0, Math.min(1, t + 0.02 * v.dir));
        const yNext = deckHeight(b, tNext);
        const pitch = Math.atan2(yNext - y0, len * Math.abs(tNext - t) + 0.001);

        const ox = b.x0 + dx * t + px * laneOff;
        const oz = b.z0 + dz * t + pz * laneOff;
        const style = VEH_STYLES[v.style % VEH_STYLES.length];

        gl.uniform3f(tLocs.uVehOrigin, ox, y0 + 0.04, oz);
        gl.uniform2f(tLocs.uVehDir, ux, uz);
        gl.uniform1f(tLocs.uVehPitch, pitch);
        gl.uniform1f(tLocs.uAlpha, pop * edgeFade);

        gl.depthMask(true);
        bindVeh(style.solid);
        gl.drawElements(gl.TRIANGLES, style.solid.count, gl.UNSIGNED_SHORT, 0);

        if (night > 0.12) {
          gl.depthMask(false);
          bindVeh(style.beam);
          gl.drawElements(gl.TRIANGLES, style.beam.count, gl.UNSIGNED_SHORT, 0);
          gl.depthMask(true);
        }
      }

      gl.disableVertexAttribArray(tLocs.aPos);
      gl.disableVertexAttribArray(tLocs.aNormal);
      gl.disableVertexAttribArray(tLocs.aColor);
    }

    gl.disable(gl.BLEND);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (gl && !gl.isContextLost()) {
      for (const b of [solidBuf, shadowBuf]) {
        gl.deleteBuffer(b.pos);
        gl.deleteBuffer(b.norm);
        gl.deleteBuffer(b.mat);
        gl.deleteBuffer(b.ibo);
      }
      for (const v of VEH_STYLES) {
        for (const b of [v.solid, v.beam]) {
          gl.deleteBuffer(b.pos);
          gl.deleteBuffer(b.norm);
          gl.deleteBuffer(b.col);
          gl.deleteBuffer(b.ibo);
        }
      }
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(trafficProg);
      gl.deleteShader(tVs);
      gl.deleteShader(tFs);
    }
  }

  return { draw, dispose };
}
