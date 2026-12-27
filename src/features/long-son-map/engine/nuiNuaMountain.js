// Sculpted Organic 3D Nui Nua Mountain (183m)
// Strictly bounded inside the exact green mountain silhouette measured on overview.webp
// (max_x = 1129, >= 55 map units clear of Nha Lon at 1182,657; zero dependency on broken dem.png).
// Features: smooth sculpted multi-ridge terrain mesh tapering seamlessly to y=0 at perimeter,
// watercolor hillside shading, delicate topographic contour lines, exposed granite rock slopes,
// summit boulder outcrops, and shared continuous getNuiNuaHeight(wx, wz) for paperTrees.js.

const CENTER_X = 998.0;
const CENTER_Z = 675.0;

// Exact 36-point radial boundary verified 100% inside Nui Nua's green silhouette on overview.webp
const BOUNDARY_PTS = [
  [1125.4, 675.0], [1120.1, 696.5], [1108.8, 715.3], [1090.9, 728.6],
  [1069.0, 734.6], [1047.9, 734.5], [1031.9, 733.8], [1021.5, 739.6],
  [1012.2, 755.5], [998.0, 779.6],  [975.4, 803.1],  [946.7, 816.0],
  [917.0, 815.3],  [890.8, 802.8],  [872.9, 780.0],  [867.1, 750.6],
  [870.6, 721.4],  [876.2, 696.5],  [880.5, 675.0],  [884.7, 655.0],
  [889.6, 635.6],  [895.3, 615.7],  [904.3, 596.4],  [920.4, 582.5],
  [940.5, 575.4],  [958.4, 566.3],  [976.5, 553.2],  [998.0, 546.1],
  [1021.2, 543.2], [1048.8, 535.3], [1081.8, 529.9], [1110.4, 541.0],
  [1125.6, 567.9], [1129.1, 599.3], [1128.2, 627.6], [1127.1, 652.2],
];

const BOUNDARY_RADII = BOUNDARY_PTS.map(([x, z]) => Math.hypot(x - CENTER_X, z - CENTER_Z));

function boundaryRadiusAt(ang) {
  const N = BOUNDARY_RADII.length;
  const norm = ((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const f = (norm / (Math.PI * 2)) * N;
  const i0 = Math.floor(f) % N;
  const i1 = (i0 + 1) % N;
  const t = f - Math.floor(f);
  return BOUNDARY_RADII[i0] * (1 - t) + BOUNDARY_RADII[i1] * t;
}

// Smooth deterministic organic ridge undulation
function ridgeNoise(x, z) {
  const n1 = Math.sin(x * 0.032 + z * 0.024) * Math.cos(x * 0.021 - z * 0.038);
  const n2 = Math.sin(x * 0.068 - z * 0.055 + 1.4) * Math.cos(x * 0.052 + z * 0.071);
  return n1 * 0.65 + n2 * 0.35;
}

// Continuous sculpted elevation function shared by mountain mesh & paperTrees.js
export function getNuiNuaHeight(wx, wz) {
  if (wx < 855 || wx > 1135 || wz < 520 || wz > 825) return 0;
  const dx = wx - CENTER_X;
  const dz = wz - CENTER_Z;
  const r = Math.hypot(dx, dz);
  const maxR = boundaryRadiusAt(Math.atan2(dz, dx));
  if (r >= maxR) return 0;

  // Smooth bell mask fading cleanly to 0 at exact mountain boundary (zero seam!)
  const u = 1.0 - r / maxR;
  const edgeMask = u * u * (3.0 - 2.0 * u);

  // 3 natural peaks matching Nui Nua's real topography (main 183m peak + NE ridge + SW spur)
  const dMain = Math.hypot((wx - 998) / 72, (wz - 686) / 68);
  const dNE   = Math.hypot((wx - 1064) / 62, (wz - 592) / 56);
  const dSW   = Math.hypot((wx - 920) / 58, (wz - 748) / 54);

  const mainPeak = Math.exp(-dMain * dMain * 1.15) * 31.0;
  const neRidge  = Math.exp(-dNE * dNE * 1.35) * 20.5;
  const swSpur   = Math.exp(-dSW * dSW * 1.40) * 16.5;
  const baseDome = Math.pow(edgeMask, 0.72) * 10.0;

  const h = (baseDome + Math.max(mainPeak, neRidge * 0.92, swSpur * 0.90) + ridgeNoise(wx, wz) * 2.4) * edgeMask;
  return Math.max(0, h);
}

export function getNuiNuaPop(camTilt) {
  const raw = Math.max(0, Math.min(1, (camTilt - 14) / 28));
  return raw * raw * (3 - 2 * raw);
}

const MTN_VS = `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute vec2 aMeta; // x = edgeAlpha (0 at foot -> 1 inside), y = isRock (0 = terrain, 1 = boulder)

  uniform mat4 uViewProj;
  uniform float uPop;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vElev;
  varying float vEdgeA;
  varying float vIsRock;

  void main() {
    vec3 wp = vec3(aPos.x, aPos.y * uPop + 0.04, aPos.z);
    // Scale normal Y inversely with uPop so hillshading flattens smoothly at low tilt
    vec3 n = normalize(vec3(aNormal.x * uPop, max(0.15, aNormal.y), aNormal.z * uPop));
    vWorldPos = wp;
    vNormal = n;
    vElev = aPos.y;
    vEdgeA = aMeta.x;
    vIsRock = aMeta.y;
    gl_Position = uViewProj * vec4(wp, 1.0);
  }
`;

const MTN_FS = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vElev;
  varying float vEdgeA;
  varying float vIsRock;

  uniform vec3 uSunDir;
  uniform vec3 uSunCol;
  uniform vec3 uEyePos;
  uniform float uFogStrength;
  uniform vec3 uSkyCol;
  uniform float uPop;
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
    if (fog > 0.94) discard;

    vec3 n = normalize(vNormal);
    vec3 l = normalize(vec3(uSunDir.x, abs(uSunDir.y) + 0.45, uSunDir.z));
    float diff = max(dot(n, l), 0.0);

    float grain = (hash21(floor(vWorldPos.xz * 2.1)) - 0.5) * 0.032;

    if (vIsRock > 0.5) {
      vec3 rockCol = vec3(0.76, 0.74, 0.67) + grain;
      float cel = mix(0.76, 1.08, smoothstep(0.16, 0.48, diff));
      vec3 col = rockCol * cel * uSunCol;
      gl_FragColor = vec4(mix(col, uSkyCol, fog), uPop);
      return;
    }

    // Watercolor elevation gradient matching overview.webp sage-olive palette
    float elevT = clamp(vElev / 32.0, 0.0, 1.0);
    vec3 footCol   = vec3(0.80, 0.86, 0.70); // Matches overview.webp green base seamlessly
    vec3 midCol    = vec3(0.65, 0.77, 0.56); // Lush eucalyptus slope
    vec3 ridgeCol  = vec3(0.55, 0.69, 0.47); // Deep mossy summit forest
    vec3 rockCliff = vec3(0.79, 0.76, 0.68); // Exposed pale granite outcrop on steep faces

    vec3 baseCol = mix(footCol, midCol, smoothstep(0.05, 0.52, elevT));
    baseCol = mix(baseCol, ridgeCol, smoothstep(0.50, 0.95, elevT));

    // Reveal subtle rocky faces on steeper slopes near upper ridges
    float slope = 1.0 - clamp(n.y, 0.0, 1.0);
    float rockMask = smoothstep(0.14, 0.34, slope) * smoothstep(0.20, 0.55, elevT);
    baseCol = mix(baseCol, rockCliff, rockMask * 0.55);

    // Delicate hand-drawn cartographic contour lines every ~5.5 height units
    float contourPhase = fract(vElev / 5.5);
    float contourLine = (1.0 - smoothstep(0.0, 0.06, contourPhase)) + smoothstep(0.94, 1.0, contourPhase);
    contourLine *= smoothstep(1.2, 4.5, vElev) * (1.0 - rockMask * 0.5);
    baseCol = mix(baseCol, vec3(0.42, 0.52, 0.36), contourLine * 0.22);

    // Soft architectural hillshading (warm sunlit face, cool olive shadow face)
    float lit = smoothstep(0.08, 0.72, diff);
    vec3 shadowTint = mix(vec3(0.74, 0.80, 0.74), vec3(0.54, 0.60, 0.72), uNight * 0.55);
    vec3 sunTint = uSunCol * 1.08;
    vec3 col = clamp(baseCol + grain, 0.0, 1.0) * mix(shadowTint, sunTint, lit);

    // Subtle summit atmospheric lift
    col = mix(col, uSkyCol, smoothstep(0.65, 1.0, elevT) * 0.12 * (1.0 - uNight * 0.4));

    float alpha = smoothstep(0.0, 0.14, vEdgeA) * uPop;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(mix(col, uSkyCol, fog), alpha);
  }
`;

function buildSculptedNuiNua() {
  const pos = [];
  const norm = [];
  const meta = [];
  const idx = [];

  // Polar-grid mesh strictly fitted to the 36-point exact boundary (22 radial rings x 48 angular slices)
  const RINGS = 22;
  const SLICES = 48;

  // Compute smooth analytical normal via finite difference
  const sampleNormal = (wx, wz) => {
    const eps = 2.5;
    const hx1 = getNuiNuaHeight(wx + eps, wz);
    const hx0 = getNuiNuaHeight(wx - eps, wz);
    const hz1 = getNuiNuaHeight(wx, wz + eps);
    const hz0 = getNuiNuaHeight(wx, wz - eps);
    const nx = -(hx1 - hx0) / (2 * eps);
    const nz = -(hz1 - hz0) / (2 * eps);
    const len = Math.hypot(nx, 1.0, nz) || 1;
    return [nx / len, 1.0 / len, nz / len];
  };

  // Center vertex (index 0)
  const hc = getNuiNuaHeight(CENTER_X, CENTER_Z);
  const nc = sampleNormal(CENTER_X, CENTER_Z);
  pos.push(CENTER_X, hc, CENTER_Z);
  norm.push(nc[0], nc[1], nc[2]);
  meta.push(1.0, 0.0);

  for (let ri = 1; ri <= RINGS; ri++) {
    const frac = ri / RINGS;
    const edgeA = 1.0 - frac;
    for (let si = 0; si < SLICES; si++) {
      const ang = (si / SLICES) * Math.PI * 2;
      const maxR = boundaryRadiusAt(ang);
      const r = maxR * frac;
      const wx = CENTER_X + Math.cos(ang) * r;
      const wz = CENTER_Z + Math.sin(ang) * r;
      const h = ri === RINGS ? 0.0 : getNuiNuaHeight(wx, wz);
      const n = ri === RINGS ? [0, 1, 0] : sampleNormal(wx, wz);
      pos.push(wx, h, wz);
      norm.push(n[0], n[1], n[2]);
      meta.push(edgeA, 0.0);
    }
  }

  // Center fan triangles
  for (let si = 0; si < SLICES; si++) {
    const i0 = 1 + si;
    const i1 = 1 + ((si + 1) % SLICES);
    idx.push(0, i1, i0);
  }
  // Ring quads
  for (let ri = 1; ri < RINGS; ri++) {
    const rowA = 1 + (ri - 1) * SLICES;
    const rowB = 1 + ri * SLICES;
    for (let si = 0; si < SLICES; si++) {
      const next = (si + 1) % SLICES;
      const a0 = rowA + si, a1 = rowA + next;
      const b0 = rowB + si, b1 = rowB + next;
      idx.push(a0, a1, b1, a0, b1, b0);
    }
  }

  // Stylized granite boulders on the 183m summit & rocky ridge shoulders
  const boulders = [
    [998, 686, 4.6, 3.0],
    [1004, 691, 3.2, 2.2],
    [991, 682, 2.8, 1.8],
    [1062, 590, 3.4, 2.1],
    [920, 746, 3.0, 1.9],
  ];
  for (const [bx, bz, br, bh] of boulders) {
    const by = getNuiNuaHeight(bx, bz) - 0.6;
    const base = pos.length / 3;
    const segs = 6;
    // Peak vertex
    pos.push(bx, by + bh, bz);
    norm.push(0, 1, 0);
    meta.push(1.0, 1.0);
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const rad = br * (0.82 + 0.28 * Math.sin(i * 2.3 + bx));
      const rx = bx + Math.cos(a) * rad;
      const rz = bz + Math.sin(a) * rad;
      pos.push(rx, by, rz);
      norm.push(Math.cos(a) * 0.75, 0.65, Math.sin(a) * 0.75);
      meta.push(1.0, 1.0);
    }
    for (let i = 0; i < segs; i++) {
      idx.push(base, base + 1 + ((i + 1) % segs), base + 1 + i);
    }
  }

  return { pos, norm, meta, idx };
}

export function createNuiNuaMountainLayer(gl, compileShader) {
  let disposed = false;
  const vs = compileShader(gl.VERTEX_SHADER, MTN_VS);
  const fs = compileShader(gl.FRAGMENT_SHADER, MTN_FS);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);

  const locs = {
    aPos: gl.getAttribLocation(prog, 'aPos'),
    aNormal: gl.getAttribLocation(prog, 'aNormal'),
    aMeta: gl.getAttribLocation(prog, 'aMeta'),
    uViewProj: gl.getUniformLocation(prog, 'uViewProj'),
    uPop: gl.getUniformLocation(prog, 'uPop'),
    uSunDir: gl.getUniformLocation(prog, 'uSunDir'),
    uSunCol: gl.getUniformLocation(prog, 'uSunCol'),
    uEyePos: gl.getUniformLocation(prog, 'uEyePos'),
    uFogStrength: gl.getUniformLocation(prog, 'uFogStrength'),
    uSkyCol: gl.getUniformLocation(prog, 'uSkyCol'),
    uNight: gl.getUniformLocation(prog, 'uNight'),
  };

  const geo = buildSculptedNuiNua();
  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(geo.pos), gl.STATIC_DRAW);

  const normBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(geo.norm), gl.STATIC_DRAW);

  const metaBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(geo.meta), gl.STATIC_DRAW);

  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(geo.idx), gl.STATIC_DRAW);
  const count = geo.idx.length;

  function draw(basis, cam, light) {
    if (disposed || !gl || gl.isContextLost()) return;
    const pop = getNuiNuaPop(cam.tilt);
    if (pop <= 0.01) return;

    const fogTilt = Math.max(0, Math.min(1, (cam.tilt - 20) / 36));
    gl.useProgram(prog);
    gl.uniformMatrix4fv(locs.uViewProj, false, basis.vp);
    gl.uniform1f(locs.uPop, pop);
    gl.uniform3fv(locs.uSunDir, light.dir);
    gl.uniform3fv(locs.uSunCol, light.sun);
    gl.uniform3f(locs.uEyePos, basis.eye[0], basis.eye[1], basis.eye[2]);
    gl.uniform1f(locs.uFogStrength, 0.00011 + fogTilt * 0.00072);
    gl.uniform3fv(locs.uSkyCol, light.sky);
    gl.uniform1f(locs.uNight, light.night ?? 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.enableVertexAttribArray(locs.aPos);
    gl.vertexAttribPointer(locs.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.enableVertexAttribArray(locs.aNormal);
    gl.vertexAttribPointer(locs.aNormal, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
    gl.enableVertexAttribArray(locs.aMeta);
    gl.vertexAttribPointer(locs.aMeta, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(true);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);

    gl.disable(gl.BLEND);
    gl.disableVertexAttribArray(locs.aPos);
    gl.disableVertexAttribArray(locs.aNormal);
    gl.disableVertexAttribArray(locs.aMeta);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (gl && !gl.isContextLost()) {
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(normBuf);
      gl.deleteBuffer(metaBuf);
      gl.deleteBuffer(ibo);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    }
  }

  return { draw, dispose };
}
