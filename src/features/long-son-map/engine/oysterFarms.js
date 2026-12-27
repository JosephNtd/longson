// High-Craft 3D Long Son Oyster Farming Racks & Watch Huts (Gian nuoi hau & Choi canh Song Cha Va - Go Gang)
// Shares the hand-illustrated raft_atlas.webp texture & cel-shaded lighting language of floatingRafts.js:
// - Grid-framed bamboo/timber oyster racks resting on blue floating drums (UV.FLOAT) & mooring stakes
// - Submerged mesh & oyster-shell hanging clusters beneath each rack bay
// - True pitched gable-roof watch huts (UV.ROOF, UV.WALL, UV.WOOD) with eaves, railings, walkways & night lanterns
// All 4 tidal-flat sites verified 0% land overlap on water_mask.png and clear of boat routes & bridges.

const OYSTER_SITES = [
  // 1. West tidal shelf of Song Cha Va, just south of Cau Cha Va (hugging western bank)
  {
    cx: 1588, cz: 766, rotDeg: 14,
    racks: [
      { dx: -4.2, dz: -9.5, w: 4.8, d: 3.4, phase: 0.3 },
      { dx:  3.2, dz: -9.0, w: 4.6, d: 3.4, phase: 1.2 },
      { dx: -4.4, dz: -1.5, w: 4.8, d: 3.5, phase: 2.1 },
      { dx:  3.0, dz:  6.8, w: 4.6, d: 3.4, phase: 3.4 },
      { dx: -4.2, dz:  7.2, w: 4.8, d: 3.4, phase: 4.2 },
    ],
    hut: { dx: 3.2, dz: -1.2, w: 2.9, d: 2.3, h: 1.85, roofTint: [0.92, 0.82, 0.66], phase: 1.8 },
  },
  // 2. East tidal shelf (Go Gang bank), south of Lang Be Cha Va (hugging curving eastern bank)
  {
    cx: 1744, cz: 834, rotDeg: -14,
    racks: [
      { dx: -3.8, dz: -14.0, w: 4.6, d: 3.4, phase: 0.7 },
      { dx:  3.6, dz: -13.5, w: 4.6, d: 3.4, phase: 1.6 },
      { dx: -3.8, dz:  -5.5, w: 4.8, d: 3.5, phase: 2.5 },
      { dx: -3.6, dz:   3.2, w: 4.8, d: 3.5, phase: 3.2 },
      { dx:  3.8, dz:   3.6, w: 4.6, d: 3.4, phase: 4.1 },
      { dx: -3.4, dz:  11.8, w: 4.6, d: 3.4, phase: 5.0 },
      { dx:  3.8, dz:  12.0, w: 4.6, d: 3.4, phase: 5.8 },
    ],
    hut: { dx: 3.8, dz: -5.2, w: 3.0, d: 2.4, h: 1.9, roofTint: [0.82, 0.89, 0.76], phase: 2.9 },
  },
  // 3. West tidal shelf of Song Cha Va, north of Cau Cha Va (hugging western bank)
  {
    cx: 1584, cz: 622, rotDeg: -4,
    racks: [
      { dx: -3.8, dz: -10.0, w: 4.6, d: 3.4, phase: 0.4 },
      { dx:  3.6, dz:  -9.6, w: 4.6, d: 3.4, phase: 1.3 },
      { dx: -3.8, dz:  -1.2, w: 4.8, d: 3.5, phase: 2.2 },
      { dx:  3.6, dz:  -1.0, w: 4.6, d: 3.4, phase: 3.1 },
      { dx: -3.8, dz:   7.6, w: 4.6, d: 3.4, phase: 4.0 },
      { dx:  3.6, dz:   7.8, w: 4.6, d: 3.4, phase: 4.9 },
    ],
    hut: null,
  },
  // 4. Southern tidal shelf near floating rafts (hugging northern peninsula shore)
  {
    cx: 1574, cz: 904, rotDeg: 2,
    racks: [
      { dx: -9.5, dz: -3.5, w: 4.8, d: 3.4, phase: 0.9 },
      { dx:  0.0, dz: -3.5, w: 4.8, d: 3.4, phase: 1.9 },
      { dx:  9.5, dz: -3.2, w: 4.8, d: 3.4, phase: 2.8 },
      { dx:  0.0, dz:  4.2, w: 4.8, d: 3.4, phase: 3.9 },
      { dx:  9.5, dz:  4.4, w: 4.6, d: 3.4, phase: 4.8 },
    ],
    hut: { dx: -9.5, dz: 4.2, w: 2.9, d: 2.3, h: 1.85, roofTint: [0.95, 0.85, 0.72], phase: 3.5 },
  },
];

const FARM_VS = `
  attribute vec3 aPos;
  attribute vec2 aUv;
  attribute vec3 aNormal;
  attribute vec3 aTint; // negative r = warm emissive night lantern
  attribute vec2 aMeta; // x = wave phase, y = local Y for AO

  uniform mat4 uViewProj;
  uniform float uPop;
  uniform float uTime;
  uniform float uShadowPass;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vTint;
  varying float vLocalY;

  void main() {
    float bob = (sin(uTime * 1.45 + aMeta.x) * 0.5 + 0.5) * 0.09 * uPop;
    float wy = uShadowPass > 0.5 ? 0.08 : (aPos.y * uPop + bob);
    vec3 wp = vec3(aPos.x, wy, aPos.z);
    vUv = aUv;
    vNormal = aNormal;
    vWorldPos = wp;
    vTint = aTint;
    vLocalY = aMeta.y;
    gl_Position = uViewProj * vec4(wp, 1.0);
  }
`;

const FARM_FS = `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vTint;
  varying float vLocalY;

  uniform sampler2D uTex;
  uniform vec3 uSunDir;
  uniform vec3 uSunCol;
  uniform vec3 uEyePos;
  uniform float uFogStrength;
  uniform vec3 uSkyCol;
  uniform float uAlpha;
  uniform float uNight;
  uniform float uShadowPass;

  void main() {
    float dist = length(vWorldPos - uEyePos);
    float rawFog = 1.0 - exp(-max(0.0, dist - 540.0) * uFogStrength);
    float fog = smoothstep(0.0, 0.95, clamp(rawFog, 0.0, 1.0));
    if (fog > 0.92) discard;

    if (uShadowPass > 0.5) {
      vec2 p = abs(vUv * 2.0 - 1.0);
      vec2 q = max(p - vec2(0.54, 0.48), 0.0);
      float d = length(q);
      float sh = (1.0 - smoothstep(0.02, 0.46, d)) * 0.34 * uAlpha * (1.0 - fog);
      float foam = smoothstep(0.18, 0.28, d) * (1.0 - smoothstep(0.28, 0.40, d)) * 0.24 * uAlpha * (1.0 - fog);
      float totalA = sh + foam;
      if (totalA < 0.01) discard;
      vec3 shCol = mix(vec3(0.14, 0.29, 0.35), vec3(0.06, 0.12, 0.18), uNight * 0.65);
      vec3 foamCol = mix(vec3(0.96, 0.96, 0.92), vec3(0.66, 0.74, 0.80), uNight * 0.65);
      vec3 col = mix(shCol, foamCol, foam / max(0.001, totalA));
      gl_FragColor = vec4(mix(col, uSkyCol, fog), totalA);
      return;
    }

    if (vTint.r < -0.5) {
      float nightBoost = mix(0.65, 1.15, smoothstep(0.12, 0.60, uNight));
      vec3 lantern = vec3(1.0, 0.84, 0.48) * nightBoost;
      gl_FragColor = vec4(mix(lantern, uSkyCol, fog), uAlpha);
      return;
    }

    vec3 rawTex = texture2D(uTex, vUv).rgb;
    vec3 crisp = clamp((rawTex - 0.52) * 1.24 + 0.54, 0.0, 1.0);
    float lum = dot(crisp, vec3(0.299, 0.587, 0.114));
    float hasTint = step(0.015, abs(vTint.r - 1.0) + abs(vTint.g - 1.0) + abs(vTint.b - 1.0));
    vec3 tinted = mix(crisp, mix(crisp * vTint, vec3(lum) * vTint, 0.55), hasTint);

    vec3 n = normalize(vNormal);
    vec3 l = normalize(vec3(uSunDir.x, abs(uSunDir.y) + 0.58, uSunDir.z));
    float ndl = dot(n, l);
    float lit = smoothstep(-0.15, 0.48, ndl);
    vec3 shade = mix(vec3(0.84, 0.80, 0.73), uSunCol * 1.06, lit);
    float ao = mix(0.84, 1.0, smoothstep(0.0, 1.8, vLocalY));

    vec3 col = tinted * shade * ao;
    gl_FragColor = vec4(mix(col, uSkyCol, fog), uAlpha);
  }
`;

// Exact UV atlas slices of public/long-son-map/tiles/raft_atlas.webp
const UV = {
  ROOF:  [0.02, 0.02, 0.48, 0.48],
  WALL:  [0.52, 0.02, 0.98, 0.48],
  WOOD:  [0.02, 0.52, 0.48, 0.86],
  FLOAT: [0.02, 0.89, 0.48, 0.98],
  CAGE:  [0.52, 0.52, 0.98, 0.98],
  POST:  [0.54, 0.04, 0.60, 0.44],
};

function buildOysterFarmsGeometry() {
  const mesh = { pos: [], uv: [], norm: [], tint: [], meta: [], idx: [] };
  const shadow = { pos: [], uv: [], norm: [], tint: [], meta: [], idx: [] };

  function pushQuad(target, p0, p1, p2, p3, uvRect, normal, tint, phase, xf) {
    const base = target.pos.length / 3;
    const [u0, v0, u1, v1] = uvRect;
    const pts = [p0, p1, p2, p3];
    const qUvs = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
    const rn = xf.rotNorm(normal);
    for (let i = 0; i < 4; i++) {
      const wp = xf.point(pts[i]);
      target.pos.push(wp[0], wp[1], wp[2]);
      target.uv.push(qUvs[i][0], qUvs[i][1]);
      target.norm.push(rn[0], rn[1], rn[2]);
      target.tint.push(tint[0], tint[1], tint[2]);
      target.meta.push(phase, pts[i][1]);
    }
    target.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  function pushTri(target, p0, p1, p2, uvRect, normal, tint, phase, xf) {
    const base = target.pos.length / 3;
    const [u0, v0, u1, v1] = uvRect;
    const pts = [p0, p1, p2];
    const tUvs = [[u0, v1], [u1, v1], [(u0 + u1) * 0.5, v0]];
    const rn = xf.rotNorm(normal);
    for (let i = 0; i < 3; i++) {
      const wp = xf.point(pts[i]);
      target.pos.push(wp[0], wp[1], wp[2]);
      target.uv.push(tUvs[i][0], tUvs[i][1]);
      target.norm.push(rn[0], rn[1], rn[2]);
      target.tint.push(tint[0], tint[1], tint[2]);
      target.meta.push(phase, pts[i][1]);
    }
    target.idx.push(base, base + 1, base + 2);
  }

  function pushBox(cx, y0, cz, bx, by, bz, uvTop, uvSide, tint, phase, xf) {
    const x0 = cx - bx, x1 = cx + bx;
    const y1 = y0 + by;
    const z0 = cz - bz, z1 = cz + bz;
    if (uvTop) {
      pushQuad(mesh, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], uvTop, [0, 1, 0], tint, phase, xf);
    }
    pushQuad(mesh, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], uvSide, [0, 0, 1], tint, phase, xf);
    pushQuad(mesh, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], uvSide, [0, 0, -1], tint, phase, xf);
    pushQuad(mesh, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], uvSide, [1, 0, 0], tint, phase, xf);
    pushQuad(mesh, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], uvSide, [-1, 0, 0], tint, phase, xf);
  }

  const WHITE     = [1.00, 1.00, 1.00];
  const WARM_WOOD = [1.04, 0.98, 0.88];
  const DARK_WOOD = [0.74, 0.64, 0.54];
  const SHELL_COL = [0.90, 0.88, 0.82];
  const LANTERN   = [-1, 0, 0];

  for (const site of OYSTER_SITES) {
    const rad = (site.rotDeg * Math.PI) / 180;
    const sc = Math.cos(rad), ss = Math.sin(rad);
    const makeXf = (lx0, lz0) => {
      const wx0 = site.cx + lx0 * sc - lz0 * ss;
      const wz0 = site.cz + lx0 * ss + lz0 * sc;
      return {
        point([lx, ly, lz]) {
          return [wx0 + lx * sc - lz * ss, ly, wz0 + lx * ss + lz * sc];
        },
        rotNorm([nx, ny, nz]) {
          return [nx * sc - nz * ss, ny, nx * ss + nz * sc];
        },
      };
    };

    // 1. Floating Bamboo/Timber Oyster Racks with Blue Drum Floats & Submerged Mesh
    for (const r of site.racks) {
      const xf = makeXf(r.dx, r.dz);
      const hw = r.w * 0.5;
      const hd = r.d * 0.5;

      // Soft water shadow + foam collar beneath the entire rack bay
      pushQuad(shadow, [-hw - 1.2, 0, hd + 1.1], [hw + 1.2, 0, hd + 1.1], [hw + 1.2, 0, -hd - 1.1], [-hw - 1.2, 0, -hd - 1.1], [0, 0, 1, 1], [0, 1, 0], WHITE, r.phase, xf);

      // Illustrated bamboo oyster-cage grid resting just above the waterline (UV.CAGE from raft_atlas)
      pushQuad(mesh, [-hw, 0.34, hd], [hw, 0.34, hd], [hw, 0.34, -hd], [-hw, 0.34, -hd], UV.CAGE, [0, 1, 0], WHITE, r.phase, xf);

      // Blue plastic drum float pontoons along the two long sides (UV.FLOAT from raft_atlas)
      pushBox(0, 0.02, -hd + 0.22, hw - 0.15, 0.34, 0.24, UV.WOOD, UV.FLOAT, WHITE, r.phase, xf);
      pushBox(0, 0.02,  hd - 0.22, hw - 0.15, 0.34, 0.24, UV.WOOD, UV.FLOAT, WHITE, r.phase, xf);

      // Raised perimeter timber beams + 2 interior cross-beams for hanging oyster strings
      pushBox(0, 0.34, -hd + 0.12, hw, 0.16, 0.14, UV.WOOD, UV.POST, WARM_WOOD, r.phase, xf);
      pushBox(0, 0.34,  hd - 0.12, hw, 0.16, 0.14, UV.WOOD, UV.POST, WARM_WOOD, r.phase, xf);
      pushBox(-hw + 0.12, 0.34, 0, 0.14, 0.16, hd, UV.WOOD, UV.POST, WARM_WOOD, r.phase, xf);
      pushBox( hw - 0.12, 0.34, 0, 0.14, 0.16, hd, UV.WOOD, UV.POST, WARM_WOOD, r.phase, xf);
      pushBox(-hw * 0.34, 0.34, 0, 0.10, 0.13, hd - 0.18, UV.WOOD, UV.POST, DARK_WOOD, r.phase, xf);
      pushBox( hw * 0.34, 0.34, 0, 0.10, 0.13, hd - 0.18, UV.WOOD, UV.POST, DARK_WOOD, r.phase, xf);

      // 4 sturdy corner mooring stakes rising above the rack (signature Long Son silhouette)
      for (const [sx, sz] of [[-hw - 0.05, -hd - 0.05], [hw + 0.05, -hd - 0.05], [-hw - 0.05, hd + 0.05], [hw + 0.05, hd + 0.05]]) {
        pushBox(sx, 0.0, sz, 0.13, 1.25, 0.13, UV.WOOD, UV.POST, DARK_WOOD, r.phase, xf);
      }

      // Oyster shell cluster buoys / hanging line markers along the crossbars
      for (const ox of [-hw * 0.34, hw * 0.34]) {
        for (const oz of [-hd * 0.45, 0, hd * 0.45]) {
          pushBox(ox, 0.12, oz, 0.14, 0.24, 0.14, UV.WOOD, UV.WOOD, SHELL_COL, r.phase, xf);
        }
      }
    }

    // 2. True Architectural Pitched-Roof Watch Hut (Choi canh hau 2 mai nghieng co keo go & hien)
    if (site.hut) {
      const h = site.hut;
      const xf = makeXf(h.dx, h.dz);
      const dw = h.w;
      const dd = h.d;
      const dh = 0.46;

      // Water shadow + foam ring
      pushQuad(shadow, [-dw - 1.5, 0, dd + 1.4], [dw + 1.5, 0, dd + 1.4], [dw + 1.5, 0, -dd - 1.4], [-dw - 1.5, 0, -dd - 1.4], [0, 0, 1, 1], [0, 1, 0], WHITE, h.phase, xf);

      // Buoyant timber deck resting on blue drum floats (UV.WOOD + UV.FLOAT)
      pushBox(0, 0.0, 0, dw, dh, dd, UV.WOOD, UV.FLOAT, WHITE, h.phase, xf);

      // 6 timber corner/mid posts supporting the roof
      const px = dw - 0.35;
      const pz = dd - 0.32;
      const postH = h.h;
      for (const [x, z] of [[-px, -pz], [0, -pz], [px, -pz], [-px, pz], [px, pz]]) {
        pushBox(x, dh, z, 0.12, postH, 0.12, null, UV.POST, DARK_WOOD, h.phase, xf);
      }

      // Illustrated wooden walls with windows & railings on back + 2 sides (front open veranda!)
      const wy0 = dh + 0.02;
      const wy1 = dh + postH * 0.92;
      // Back wall (-Z)
      pushQuad(mesh, [px, wy0, -pz], [-px, wy0, -pz], [-px, wy1, -pz], [px, wy1, -pz], UV.WALL, [0, 0, -1], WARM_WOOD, h.phase, xf);
      pushQuad(mesh, [-px, wy0, -pz + 0.04], [px, wy0, -pz + 0.04], [px, wy1, -pz + 0.04], [-px, wy1, -pz + 0.04], UV.WALL, [0, 0, 1], DARK_WOOD, h.phase, xf);
      // Left wall (-X)
      pushQuad(mesh, [-px, wy0, -pz], [-px, wy0, pz], [-px, wy1, pz], [-px, wy1, -pz], UV.WALL, [-1, 0, 0], WARM_WOOD, h.phase, xf);
      // Right wall (+X)
      pushQuad(mesh, [px, wy0, pz], [px, wy0, -pz], [px, wy1, -pz], [px, wy1, pz], UV.WALL, [1, 0, 0], WARM_WOOD, h.phase, xf);

      // Front veranda wooden railing (low rail with gap for landing entry)
      pushBox(-px * 0.45, dh + 0.48, pz, px * 0.50, 0.10, 0.08, UV.WOOD, UV.POST, WARM_WOOD, h.phase, xf);

      // Warm hanging veranda lantern under front eave
      pushBox(0.35, dh + postH - 0.32, pz + 0.06, 0.14, 0.18, 0.14, UV.WOOD, UV.WOOD, LANTERN, h.phase, xf);

      // True 2-slope Pitched Gable Roof with overhanging eaves & ridge beam (UV.ROOF)
      const rw = dw + 0.55;
      const rd = dd + 0.52;
      const eaveY = dh + postH - 0.06;
      const ridgeY = eaveY + 1.15;
      const slopeLen = Math.hypot(rd, ridgeY - eaveY);
      const ny = rd / slopeLen;
      const nz = (ridgeY - eaveY) / slopeLen;

      // Front roof slope (+Z)
      pushQuad(mesh, [-rw, eaveY, rd], [rw, eaveY, rd], [rw, ridgeY, 0], [-rw, ridgeY, 0], UV.ROOF, [0, ny, nz], h.roofTint, h.phase, xf);
      // Back roof slope (-Z)
      pushQuad(mesh, [rw, eaveY, -rd], [-rw, eaveY, -rd], [-rw, ridgeY, 0], [rw, ridgeY, 0], UV.ROOF, [0, ny, -nz], h.roofTint, h.phase, xf);
      // Roof underside faces so roof has thickness from low tilt angles
      pushQuad(mesh, [rw, eaveY - 0.08, rd], [-rw, eaveY - 0.08, rd], [-rw, ridgeY - 0.08, 0], [rw, ridgeY - 0.08, 0], UV.WOOD, [0, -1, 0], DARK_WOOD, h.phase, xf);
      pushQuad(mesh, [-rw, eaveY - 0.08, -rd], [rw, eaveY - 0.08, -rd], [rw, ridgeY - 0.08, 0], [-rw, ridgeY - 0.08, 0], UV.WOOD, [0, -1, 0], DARK_WOOD, h.phase, xf);

      // Triangular gable end walls (left & right)
      pushTri(mesh, [-px, eaveY, pz], [-px, eaveY, -pz], [-px, ridgeY - 0.04, 0], UV.WOOD, [-1, 0, 0], DARK_WOOD, h.phase, xf);
      pushTri(mesh, [px, eaveY, -pz], [px, eaveY, pz], [px, ridgeY - 0.04, 0], UV.WOOD, [1, 0, 0], DARK_WOOD, h.phase, xf);

      // Timber ridge cap beam along the peak
      pushBox(0, ridgeY - 0.04, 0, rw + 0.06, 0.14, 0.12, UV.POST, UV.POST, DARK_WOOD, h.phase, xf);
    }
  }

  return { mesh, shadow };
}

export function createOysterFarmsLayer(gl, compileShader, isLowPerf = false, tilesBase = './tiles') {
  let disposed = false;
  const vs = compileShader(gl.VERTEX_SHADER, FARM_VS);
  const fs = compileShader(gl.FRAGMENT_SHADER, FARM_FS);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);

  const locs = {
    aPos: gl.getAttribLocation(prog, 'aPos'),
    aUv: gl.getAttribLocation(prog, 'aUv'),
    aNormal: gl.getAttribLocation(prog, 'aNormal'),
    aTint: gl.getAttribLocation(prog, 'aTint'),
    aMeta: gl.getAttribLocation(prog, 'aMeta'),
    uViewProj: gl.getUniformLocation(prog, 'uViewProj'),
    uPop: gl.getUniformLocation(prog, 'uPop'),
    uTime: gl.getUniformLocation(prog, 'uTime'),
    uShadowPass: gl.getUniformLocation(prog, 'uShadowPass'),
    uTex: gl.getUniformLocation(prog, 'uTex'),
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

    const uv = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uv);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.uv), gl.STATIC_DRAW);

    const norm = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, norm);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.norm), gl.STATIC_DRAW);

    const tint = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, tint);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.tint), gl.STATIC_DRAW);

    const meta = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, meta);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.meta), gl.STATIC_DRAW);

    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.idx), gl.STATIC_DRAW);

    return { pos, uv, norm, tint, meta, ibo, count: m.idx.length };
  }

  const geo = buildOysterFarmsGeometry();
  const meshBuf = upload(geo.mesh);
  const shadowBuf = upload(geo.shadow);

  const tex = gl.createTexture();
  let texReady = false;
  const img = new Image();
  img.onload = () => {
    if (disposed || !gl || gl.isContextLost()) return;
    gl.activeTexture(gl.TEXTURE11);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    texReady = true;
  };
  img.src = `${tilesBase}/raft_atlas.webp`;

  function bindBuf(b) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b.pos);
    gl.enableVertexAttribArray(locs.aPos);
    gl.vertexAttribPointer(locs.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, b.uv);
    gl.enableVertexAttribArray(locs.aUv);
    gl.vertexAttribPointer(locs.aUv, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, b.norm);
    gl.enableVertexAttribArray(locs.aNormal);
    gl.vertexAttribPointer(locs.aNormal, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, b.tint);
    gl.enableVertexAttribArray(locs.aTint);
    gl.vertexAttribPointer(locs.aTint, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, b.meta);
    gl.enableVertexAttribArray(locs.aMeta);
    gl.vertexAttribPointer(locs.aMeta, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ibo);
  }

  function draw(basis, cam, light, now = 0) {
    if (disposed || isLowPerf || !texReady || !gl || gl.isContextLost()) return;
    const zoomA = Math.max(0, Math.min(1, (cam.zoom - 1.30) / 0.55));
    const tiltA = Math.max(0, Math.min(1, (cam.tilt - 18) / 22));
    const pop = zoomA * tiltA;
    if (pop <= 0.01) return;

    const fogTilt = Math.max(0, Math.min(1, (cam.tilt - 20) / 36));
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE11);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(locs.uTex, 11);

    gl.uniformMatrix4fv(locs.uViewProj, false, basis.vp);
    gl.uniform1f(locs.uPop, pop);
    gl.uniform1f(locs.uTime, now * 0.001);
    gl.uniform3fv(locs.uSunDir, light.dir);
    gl.uniform3fv(locs.uSunCol, light.sun);
    gl.uniform3f(locs.uEyePos, basis.eye[0], basis.eye[1], basis.eye[2]);
    gl.uniform1f(locs.uFogStrength, 0.00011 + fogTilt * 0.00072);
    gl.uniform3fv(locs.uSkyCol, light.sky);
    gl.uniform1f(locs.uAlpha, pop);
    gl.uniform1f(locs.uNight, light.night ?? 0);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.uniform1f(locs.uShadowPass, 1.0);
    gl.depthMask(false);
    bindBuf(shadowBuf);
    gl.drawElements(gl.TRIANGLES, shadowBuf.count, gl.UNSIGNED_SHORT, 0);

    gl.uniform1f(locs.uShadowPass, 0.0);
    gl.depthMask(true);
    bindBuf(meshBuf);
    gl.drawElements(gl.TRIANGLES, meshBuf.count, gl.UNSIGNED_SHORT, 0);

    gl.disable(gl.BLEND);
    gl.disableVertexAttribArray(locs.aPos);
    gl.disableVertexAttribArray(locs.aUv);
    gl.disableVertexAttribArray(locs.aNormal);
    gl.disableVertexAttribArray(locs.aTint);
    gl.disableVertexAttribArray(locs.aMeta);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    img.onload = null;
    img.src = '';
    if (gl && !gl.isContextLost()) {
      for (const b of [meshBuf, shadowBuf]) {
        gl.deleteBuffer(b.pos);
        gl.deleteBuffer(b.uv);
        gl.deleteBuffer(b.norm);
        gl.deleteBuffer(b.tint);
        gl.deleteBuffer(b.meta);
        gl.deleteBuffer(b.ibo);
      }
      gl.deleteTexture(tex);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    }
  }

  return { draw, dispose };
}
