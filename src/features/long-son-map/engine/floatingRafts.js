import { latLngToMapXY } from '../config/mapConfig.js';

const SCALE = 0.78;

const CLUSTERS = [
  {
    geo: { lat: 10.44215, lng: 107.11305 },
    rafts: [
      { dx: -6.5, dz: -3.2, w: 6.8, d: 4.1, h: 2.75, rotY: 0.14,  phase: 0.2, style: 'gable', roofTint: [0.96, 0.87, 0.72], cageSide: -1, dining: true },
      { dx: 6.2,  dz: 0.8,  w: 5.8, d: 3.6, h: 2.45, rotY: 0.04,  phase: 1.4, style: 'gable', roofTint: [0.78, 0.89, 0.73], cageSide: -1, dining: true },
      { dx: 17.5, dz: -1.6, w: 5.4, d: 3.5, h: 2.40, rotY: -0.10, phase: 2.6, style: 'gable', roofTint: [0.95, 0.82, 0.70], cageSide:  0, dining: true },
      { dx: -2.2, dz: 8.2,  w: 4.9, d: 3.2, h: 2.25, rotY: 0.20,  phase: 3.8, style: 'gable', roofTint: [0.84, 0.90, 0.80], cageSide:  1, dining: true },
      { dx: 10.2, dz: 9.8,  w: 4.1, d: 2.9, h: 2.05, rotY: -0.14, phase: 4.9, style: 'shed',  roofTint: [0.96, 0.89, 0.75], cageSide:  1, dining: false },
      { dx: -17.2, dz: 3.0, w: 4.2, d: 2.8, h: 2.00, rotY: 0.24,  phase: 5.7, style: 'shed',  roofTint: [0.82, 0.89, 0.76], cageSide:  0, dining: false },
    ],
    bridges: [[0, 1], [1, 2], [0, 3], [1, 4], [3, 4], [0, 5]],
    sampans: [
      { dx: -12.5, dz: 8.6, len: 3.8, wid: 1.15, rotY: 0.42,  phase: 1.1 },
      { dx: 16.5,  dz: 6.4, len: 3.4, wid: 1.05, rotY: -0.58, phase: 3.4 },
    ],
  },
];

const RAFT_VS = `
  attribute vec3 aPos;
  attribute vec2 aUv;
  attribute vec3 aNormal;
  attribute vec3 aTint; // rgb tint multiplier (negative r signals warm emissive lantern)
  attribute vec2 aMeta; // x = wave phase, y = local height for AO & ridge highlight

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
    float bob = (sin(uTime * 1.35 + aMeta.x) * 0.5 + 0.5) * 0.12 * uPop;
    float wy = uShadowPass > 0.5 ? 0.08 : (aPos.y * uPop + bob);
    vec3 worldPos = vec3(aPos.x, wy, aPos.z);
    vUv = aUv;
    vNormal = aNormal;
    vWorldPos = worldPos;
    vTint = aTint;
    vLocalY = aMeta.y;
    gl_Position = uViewProj * vec4(worldPos, 1.0);
  }
`;

const RAFT_FS = `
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
  uniform float uShadowPass;

  void main() {
    float dist = length(vWorldPos - uEyePos);
    float rawFog = 1.0 - exp(-max(0.0, dist - 560.0) * uFogStrength);
    float fog = smoothstep(0.0, 0.95, clamp(rawFog, 0.0, 1.0));

    if (uShadowPass > 0.5) {
      vec2 p = abs(vUv * 2.0 - 1.0);
      vec2 q = max(p - vec2(0.50, 0.46), 0.0);
      float d = length(q);
      float shadowAlpha = (1.0 - smoothstep(0.02, 0.48, d)) * 0.42 * uAlpha * (1.0 - fog);
      float foamRing = smoothstep(0.18, 0.27, d) * (1.0 - smoothstep(0.27, 0.37, d)) * 0.26 * uAlpha * (1.0 - fog);
      vec3 shadowCol = vec3(0.13, 0.27, 0.33);
      vec3 foamCol = vec3(0.96, 0.96, 0.92);
      vec3 sCol = mix(shadowCol, foamCol, foamRing / max(0.001, shadowAlpha + foamRing));
      gl_FragColor = vec4(sCol, shadowAlpha + foamRing);
      return;
    }

    if (vTint.r < -0.5) {
      vec3 lanternCol = vec3(1.0, 0.84, 0.48);
      lanternCol = mix(lanternCol, uSkyCol, fog);
      gl_FragColor = vec4(lanternCol, uAlpha);
      return;
    }

    vec3 rawTex = texture2D(uTex, vUv).rgb;
    vec3 crispTex = clamp((rawTex - 0.52) * 1.28 + 0.54, 0.0, 1.0);
    float lum = dot(crispTex, vec3(0.299, 0.587, 0.114));

    float hasTint = step(0.015, abs(vTint.r - 1.0) + abs(vTint.g - 1.0) + abs(vTint.b - 1.0));
    vec3 tinted = mix(crispTex, mix(crispTex * vTint, vec3(lum) * vTint, 0.62), hasTint);

    vec3 n = normalize(vNormal);
    vec3 l = normalize(vec3(uSunDir.x, abs(uSunDir.y) + 0.58, uSunDir.z));
    float ndl = dot(n, l);

    float lit = smoothstep(-0.15, 0.48, ndl);
    vec3 shade = mix(vec3(0.86, 0.81, 0.74), uSunCol * 1.06, lit);

    float ao = mix(0.84, 1.0, smoothstep(0.0, 2.0, vLocalY));
    float ridgeLift = 1.0 + smoothstep(2.6, 4.4, vLocalY) * 0.07;

    vec3 col = tinted * shade * ao * ridgeLift;
    col = mix(col, uSkyCol, fog);
    gl_FragColor = vec4(col, uAlpha);
  }
`;

const UV = {
  ROOF:   [0.02, 0.02, 0.48, 0.48],
  WOOD:   [0.02, 0.52, 0.48, 0.84],
  FLOAT:  [0.02, 0.89, 0.48, 0.98],
  CAGE:   [0.52, 0.52, 0.98, 0.98],
  POST:   [0.54, 0.06, 0.60, 0.44],
};

function buildVillageGeometry() {
  const mesh = { positions: [], uvs: [], normals: [], tints: [], metas: [], indices: [] };
  const shadow = { positions: [], uvs: [], normals: [], tints: [], metas: [], indices: [] };

  function pushQuad(target, p0, p1, p2, p3, uvRect, normal, tint, phase, transform) {
    const base = target.positions.length / 3;
    const [u0, v0, u1, v1] = uvRect;
    const pts = [p0, p1, p2, p3];
    const qUvs = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
    const rn = transform ? transform.rotNormal(normal) : normal;
    for (let i = 0; i < 4; i++) {
      const wp = transform ? transform.point(pts[i]) : pts[i];
      target.positions.push(wp[0], wp[1], wp[2]);
      target.uvs.push(qUvs[i][0], qUvs[i][1]);
      target.normals.push(rn[0], rn[1], rn[2]);
      target.tints.push(tint[0], tint[1], tint[2]);
      target.metas.push(phase, pts[i][1]);
    }
    target.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  function pushBox(cx, cy0, cz, bx, by, bz, uvTop, uvSide, tint, phase, transform) {
    const x0 = cx - bx, x1 = cx + bx;
    const y0 = cy0, y1 = cy0 + by;
    const z0 = cz - bz, z1 = cz + bz;
    if (uvTop) {
      pushQuad(mesh, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], uvTop, [0, 1, 0], tint, phase, transform);
    }
    pushQuad(mesh, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], uvSide, [0, 0, 1], tint, phase, transform);
    pushQuad(mesh, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], uvSide, [0, 0, -1], tint, phase, transform);
    pushQuad(mesh, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], uvSide, [1, 0, 0], tint, phase, transform);
    pushQuad(mesh, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], uvSide, [-1, 0, 0], tint, phase, transform);
  }

  const WHITE = [1, 1, 1];
  const WARM_TRIM = [1.08, 1.02, 0.90];
  const DARK_WOOD = [0.76, 0.66, 0.56];
  const NET_TINT = [0.56, 0.72, 0.70];
  const LANTERN = [-1, 0, 0];

  for (const cluster of CLUSTERS) {
    const anchor = latLngToMapXY(cluster.geo.lat, cluster.geo.lng);
    const RAFTS = cluster.rafts.map((r) => ({
      ...r,
      w: r.w * SCALE,
      d: r.d * SCALE,
      h: r.h * SCALE,
      x: anchor.x + r.dx,
      z: anchor.y + r.dz,
    }));

  for (const r of RAFTS) {
    const c = Math.cos(r.rotY);
    const s = Math.sin(r.rotY);
    const transform = {
      point([lx, ly, lz]) {
        return [r.x + lx * c + lz * s, ly, r.z - lx * s + lz * c];
      },
      rotNormal([nx, ny, nz]) {
        return [nx * c + nz * s, ny, -nx * s + nz * c];
      },
    };

    const dw = r.w;
    const dd = r.d;
    const dh = 0.50; // Low buoyant deck hugging the river

    const sw = dw + 2.4;
    const sd = dd + 2.1;
    pushQuad(shadow, [-sw, 0, sd], [sw, 0, sd], [sw, 0, -sd], [-sw, 0, -sd], [0, 0, 1, 1], [0, 1, 0], WHITE, r.phase, transform);

    pushBox(0, 0, 0, dw, dh, dd, UV.WOOD, UV.FLOAT, WHITE, r.phase, transform);

    if (r.cageSide !== 0) {
      const side = r.cageSide;
      const cageDepth = 3.2;
      const cz0 = side > 0 ? dd + 0.30 : -dd - cageDepth;
      const cz1 = side > 0 ? dd + cageDepth : -dd - 0.30;
      const czMid = (cz0 + cz1) * 0.5;
      const czHalf = (cz1 - cz0) * 0.5;
      const cw = dw * 0.80;
      const beamW = 0.20;
      const beamH = 0.22;
      pushQuad(mesh, [-cw, 0.30, cz1], [cw, 0.30, cz1], [cw, 0.30, cz0], [-cw, 0.30, cz0], UV.CAGE, [0, 1, 0], NET_TINT, r.phase + 0.5, transform);
      pushBox(0, 0.18, cz0, cw, beamH, beamW, UV.WOOD, UV.POST, WARM_TRIM, r.phase + 0.5, transform);
      pushBox(0, 0.18, cz1, cw, beamH, beamW, UV.WOOD, UV.POST, WARM_TRIM, r.phase + 0.5, transform);
      pushBox(-cw, 0.18, czMid, beamW, beamH, czHalf, UV.WOOD, UV.POST, WARM_TRIM, r.phase + 0.5, transform);
      pushBox(cw, 0.18, czMid, beamW, beamH, czHalf, UV.WOOD, UV.POST, WARM_TRIM, r.phase + 0.5, transform);
      pushBox(0, 0.18, czMid, beamW * 0.8, beamH * 0.9, czHalf, UV.WOOD, UV.POST, DARK_WOOD, r.phase + 0.5, transform);
    }

    const px = dw - 0.68;
    const pz = dd - 0.54;
    const postH = r.h;
    const pr = 0.15;
    const postCoords = [
      [-px, -pz], [0, -pz], [px, -pz],
      [-px,  pz], [0,  pz], [px,  pz],
    ];
    for (const [x, z] of postCoords) {
      const hThis = r.style === 'shed' && z > 0 ? postH * 0.78 : postH;
      pushBox(x, dh, z, pr, hThis, pr, null, UV.POST, DARK_WOOD, r.phase, transform);
    }

    const railY = dh + 0.55;
    const railH = 0.13;
    pushBox(0, railY, -pz, px, railH, 0.09, UV.WOOD, UV.POST, WARM_TRIM, r.phase, transform);
    pushBox(-px, railY, 0, 0.09, railH, pz, UV.WOOD, UV.POST, WARM_TRIM, r.phase, transform);
    pushBox(px, railY, 0, 0.09, railH, pz, UV.WOOD, UV.POST, WARM_TRIM, r.phase, transform);

    if (r.dining) {
      const tableCount = dw > 4.8 ? 2 : 1;
      for (let t = 0; t < tableCount; t++) {
        const tx = tableCount === 2 ? (t === 0 ? -1.4 : 1.4) : 0;
        pushBox(tx, dh + 0.02, 0.15, 0.76, 0.42, 0.50, UV.WOOD, UV.POST, WARM_TRIM, r.phase, transform);
      }
      const ly = dh + postH - 0.45;
      pushBox(-px * 0.55, ly, pz + 0.06, 0.13, 0.18, 0.13, UV.WOOD, UV.WOOD, LANTERN, r.phase, transform);
      pushBox(px * 0.55,  ly, pz + 0.06, 0.13, 0.18, 0.13, UV.WOOD, UV.WOOD, LANTERN, r.phase, transform);
    }

    const rw = dw + 0.70;
    const rd = dd + 0.62;
    const underTint = [r.roofTint[0] * 0.68, r.roofTint[1] * 0.68, r.roofTint[2] * 0.68];

    if (r.style === 'shed') {
      const hiY = dh + postH + 0.28;
      const loY = dh + postH * 0.78 - 0.14;
      const slopeLen = Math.hypot(rd * 2, hiY - loY);
      const rny = (rd * 2) / slopeLen;
      const rnz = (hiY - loY) / slopeLen;
      pushQuad(mesh, [-rw, loY, rd], [rw, loY, rd], [rw, hiY, -rd], [-rw, hiY, -rd], UV.ROOF, [0, rny, rnz], r.roofTint, r.phase, transform);
      pushQuad(mesh, [rw, loY - 0.07, rd], [-rw, loY - 0.07, rd], [-rw, hiY - 0.07, -rd], [rw, hiY - 0.07, -rd], UV.WOOD, [0, -1, 0], underTint, r.phase, transform);
      pushBox(0, hiY - 0.03, -rd + 0.06, rw, 0.13, 0.12, UV.WOOD, UV.WOOD, WARM_TRIM, r.phase, transform);
    } else {
      const eaveY = dh + postH - 0.14;
      const ridgeY = dh + postH + 0.78;
      const slopeLen = Math.hypot(rd, ridgeY - eaveY);
      const rny = rd / slopeLen;
      const rnz = (ridgeY - eaveY) / slopeLen;

      pushQuad(mesh, [-rw, eaveY, rd], [rw, eaveY, rd], [rw, ridgeY, 0], [-rw, ridgeY, 0], UV.ROOF, [0, rny, rnz], r.roofTint, r.phase, transform);
      pushQuad(mesh, [rw, eaveY, -rd], [-rw, eaveY, -rd], [-rw, ridgeY, 0], [rw, ridgeY, 0], UV.ROOF, [0, rny, -rnz], r.roofTint, r.phase, transform);
      pushQuad(mesh, [rw, eaveY - 0.07, rd], [-rw, eaveY - 0.07, rd], [-rw, ridgeY - 0.07, 0], [rw, ridgeY - 0.07, 0], UV.WOOD, [0, -1, 0], underTint, r.phase, transform);
      pushQuad(mesh, [-rw, eaveY - 0.07, -rd], [rw, eaveY - 0.07, -rd], [rw, ridgeY - 0.07, 0], [-rw, ridgeY - 0.07, 0], UV.WOOD, [0, -1, 0], underTint, r.phase, transform);
      pushBox(0, ridgeY - 0.02, 0, rw + 0.05, 0.15, 0.18, UV.WOOD, UV.WOOD, WARM_TRIM, r.phase, transform);
      pushBox(0, eaveY - 0.06, rd - 0.04, rw, 0.12, 0.09, UV.WOOD, UV.WOOD, WARM_TRIM, r.phase, transform);
    }
  }

  for (const [iA, iB] of cluster.bridges) {
    const a = RAFTS[iA];
    const b = RAFTS[iB];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = (-dz / len) * 0.54;
    const nz = (dx / len) * 0.54;
    const y = 0.46;
    const ph = (a.phase + b.phase) * 0.5;
    pushQuad(
      mesh,
      [a.x + nx, y, a.z + nz],
      [b.x + nx, y, b.z + nz],
      [b.x - nx, y, b.z - nz],
      [a.x - nx, y, a.z - nz],
      UV.WOOD,
      [0, 1, 0],
      WARM_TRIM,
      ph,
      null
    );
  }

  for (const boat of cluster.sampans) {
    const bx = anchor.x + boat.dx;
    const bz = anchor.y + boat.dz;
    const c = Math.cos(boat.rotY);
    const s = Math.sin(boat.rotY);
    const tr = {
      point([lx, ly, lz]) {
        return [bx + lx * c + lz * s, ly, bz - lx * s + lz * c];
      },
      rotNormal([nx, ny, nz]) {
        return [nx * c + nz * s, ny, -nx * s + nz * c];
      },
    };
    const hl = boat.len * 0.5 * SCALE;
    const hw = boat.wid * 0.5 * SCALE;
    const midL = hl * 0.52;
    const hullY0 = 0.16;
    const hullY1 = 0.48;
    const bowY = 0.64;
    pushQuad(shadow, [-hl - 0.9, 0, hw + 0.75], [hl + 0.9, 0, hw + 0.75], [hl + 0.9, 0, -hw - 0.75], [-hl - 0.9, 0, -hw - 0.75], [0, 0, 1, 1], [0, 1, 0], WHITE, boat.phase, tr);
    pushBox(0, hullY0, 0, midL, hullY1 - hullY0, hw, UV.WOOD, UV.POST, DARK_WOOD, boat.phase, tr);
    pushQuad(mesh, [midL, hullY1, hw], [hl, bowY, 0.07], [hl, bowY, -0.07], [midL, hullY1, -hw], UV.WOOD, [0.15, 0.98, 0], WARM_TRIM, boat.phase, tr);
    pushQuad(mesh, [midL, hullY0, hw], [hl, hullY0 + 0.13, 0.07], [hl, bowY, 0.07], [midL, hullY1, hw], UV.POST, [0.35, 0, 0.93], DARK_WOOD, boat.phase, tr);
    pushQuad(mesh, [hl, hullY0 + 0.13, -0.07], [midL, hullY0, -hw], [midL, hullY1, -hw], [hl, bowY, -0.07], UV.POST, [0.35, 0, -0.93], DARK_WOOD, boat.phase, tr);
    pushQuad(mesh, [-hl, bowY - 0.05, 0.08], [-midL, hullY1, hw], [-midL, hullY1, -hw], [-hl, bowY - 0.05, -0.08], UV.WOOD, [-0.15, 0.98, 0], WARM_TRIM, boat.phase, tr);
    pushQuad(mesh, [-hl, hullY0 + 0.10, 0.08], [-midL, hullY0, hw], [-midL, hullY1, hw], [-hl, bowY - 0.05, 0.08], UV.POST, [-0.35, 0, 0.93], DARK_WOOD, boat.phase, tr);
    pushQuad(mesh, [-midL, hullY0, -hw], [-hl, hullY0 + 0.10, -0.08], [-hl, bowY - 0.05, -0.08], [-midL, hullY1, -hw], UV.POST, [-0.35, 0, -0.93], DARK_WOOD, boat.phase, tr);
    const capY = hullY1 + 0.36;
    const capL = midL * 0.78;
    const capW = hw * 0.88;
    pushQuad(mesh, [-capL, hullY1 + 0.05, capW], [capL, hullY1 + 0.05, capW], [capL, capY, 0], [-capL, capY, 0], UV.ROOF, [0, 0.85, 0.52], [0.98, 0.92, 0.78], boat.phase, tr);
    pushQuad(mesh, [capL, hullY1 + 0.05, -capW], [-capL, hullY1 + 0.05, -capW], [-capL, capY, 0], [capL, capY, 0], UV.ROOF, [0, 0.85, -0.52], [0.98, 0.92, 0.78], boat.phase, tr);
  }
  }

  const pack = (g) => ({
    positions: new Float32Array(g.positions),
    uvs: new Float32Array(g.uvs),
    normals: new Float32Array(g.normals),
    tints: new Float32Array(g.tints),
    metas: new Float32Array(g.metas),
    indices: new Uint16Array(g.indices),
  });

  return { mesh: pack(mesh), shadow: pack(shadow) };
}

export function createFloatingRaftsLayer(gl, isLowPerf, tilesBase = './tiles') {
  let disposed = false;
  let pendingImg = null;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  }

  const vs = compile(gl.VERTEX_SHADER, RAFT_VS);
  const fs = compile(gl.FRAGMENT_SHADER, RAFT_FS);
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
  };

  function uploadBuffers(g) {
    const makeBuf = (target, data) => {
      const b = gl.createBuffer();
      gl.bindBuffer(target, b);
      gl.bufferData(target, data, gl.STATIC_DRAW);
      return b;
    };
    return {
      pos: makeBuf(gl.ARRAY_BUFFER, g.positions),
      uv: makeBuf(gl.ARRAY_BUFFER, g.uvs),
      norm: makeBuf(gl.ARRAY_BUFFER, g.normals),
      tint: makeBuf(gl.ARRAY_BUFFER, g.tints),
      meta: makeBuf(gl.ARRAY_BUFFER, g.metas),
      ibo: makeBuf(gl.ELEMENT_ARRAY_BUFFER, g.indices),
      count: g.indices.length,
    };
  }

  const built = buildVillageGeometry();
  const meshBuf = uploadBuffers(built.mesh);
  const shadowBuf = uploadBuffers(built.shadow);

  let tex = null;
  let ready = false;

  function load(onReady = null) {
    if (isLowPerf || disposed) return;
    const img = new Image();
    pendingImg = img;
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      pendingImg = null;
      if (disposed || !gl || gl.isContextLost()) return;
      tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE9);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      ready = true;
      if (onReady && !disposed) onReady();
    };
    img.onerror = () => {
      pendingImg = null;
    };
    img.src = `${tilesBase}/raft_atlas.webp`;
  }

  function bindGeo(b) {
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

  function draw(basis, cam, light, now) {
    if (disposed || isLowPerf || !ready) return;
    const tiltFactor = Math.max(0, Math.min(1, (cam.tilt - 28) / 16));
    const zoomFactor = Math.max(0, Math.min(1, (cam.zoom - 1.45) / 0.85));
    const rawPop = tiltFactor * zoomFactor;
    if (rawPop <= 0.005) return;

    const pop = rawPop * rawPop * (3 - 2 * rawPop);
    const alphaT = Math.min(1, pop / 0.6);
    const alpha = alphaT * alphaT * (3 - 2 * alphaT);

    gl.useProgram(prog);
    gl.enable(gl.DEPTH_TEST);

    gl.activeTexture(gl.TEXTURE9);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(locs.uTex, 9);

    gl.uniformMatrix4fv(locs.uViewProj, false, basis.vp);
    gl.uniform1f(locs.uPop, pop);
    gl.uniform1f(locs.uTime, now * 0.001);
    gl.uniform3fv(locs.uSunDir, light.dir);
    gl.uniform3fv(locs.uSunCol, light.sun);
    gl.uniform3fv(locs.uEyePos, basis.eye);
    const fogTilt = Math.max(0, (cam.tilt - 10) / 50);
    gl.uniform1f(locs.uFogStrength, 0.00011 + fogTilt * 0.00072);
    const hT = Math.max(0, Math.min(1, fogTilt * 0.38)) * (1 - (light.night ?? 0));
    gl.uniform3f(
      locs.uSkyCol,
      light.sky[0] + (0.96 - light.sky[0]) * hT,
      light.sky[1] + (0.91 - light.sky[1]) * hT,
      light.sky[2] + (0.80 - light.sky[2]) * hT
    );
    gl.uniform1f(locs.uAlpha, alpha);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.uniform1f(locs.uShadowPass, 1.0);
    bindGeo(shadowBuf);
    gl.drawElements(gl.TRIANGLES, shadowBuf.count, gl.UNSIGNED_SHORT, 0);

    gl.uniform1f(locs.uShadowPass, 0.0);
    bindGeo(meshBuf);

    if (alpha < 0.99) {
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.colorMask(false, false, false, false);
      gl.drawElements(gl.TRIANGLES, meshBuf.count, gl.UNSIGNED_SHORT, 0);

      gl.colorMask(true, true, true, true);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawElements(gl.TRIANGLES, meshBuf.count, gl.UNSIGNED_SHORT, 0);

      gl.depthFunc(gl.LESS);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    } else {
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.drawElements(gl.TRIANGLES, meshBuf.count, gl.UNSIGNED_SHORT, 0);
    }

    gl.disableVertexAttribArray(locs.aPos);
    gl.disableVertexAttribArray(locs.aUv);
    gl.disableVertexAttribArray(locs.aNormal);
    gl.disableVertexAttribArray(locs.aTint);
    gl.disableVertexAttribArray(locs.aMeta);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    ready = false;
    if (pendingImg) {
      pendingImg.onload = null;
      pendingImg.onerror = null;
      pendingImg.src = '';
      pendingImg = null;
    }
    if (gl && !gl.isContextLost()) {
      if (tex) gl.deleteTexture(tex);
      for (const b of [meshBuf, shadowBuf]) {
        gl.deleteBuffer(b.pos);
        gl.deleteBuffer(b.uv);
        gl.deleteBuffer(b.norm);
        gl.deleteBuffer(b.tint);
        gl.deleteBuffer(b.meta);
        gl.deleteBuffer(b.ibo);
      }
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    }
    tex = null;
  }

  return { load, draw, dispose };
}
