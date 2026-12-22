
const X0 = 1534;
const X1 = 1728;
const SPAN_LEN = X1 - X0; // 194 map units (river water: 1556..1705)
const Z_CENTER = 716.5;   // Measured centerline of Đường Trường Sa on overview.webp
const HALF_W = 3.9;       // Road half-width matching map road (713..720)
const H_BASE = 0.20;
const H_MAX = 8.6;
const PIER_TS = [0.22, 0.40, 0.60, 0.78]; // 4 piers in deep water (wider central navigation span)

function deckY(t) {
  const s = Math.sin(Math.PI * Math.max(0, Math.min(1, t)));
  return H_BASE + H_MAX * Math.pow(s, 1.32);
}

function girderDepth(t) {
  const supports = [0.0, ...PIER_TS, 1.0];
  let idx = 0;
  for (let i = 0; i < supports.length - 1; i++) {
    if (t >= supports[i] && t <= supports[i + 1]) {
      idx = i;
      break;
    }
  }
  const a = supports[idx];
  const b = supports[idx + 1];
  const half = Math.max(0.01, (b - a) * 0.5);
  const dA = (t - a) / half;
  const dB = (b - t) / half;
  const endWeightA = a === 0.0 ? 0.25 : 1.0;
  const endWeightB = b === 1.0 ? 0.25 : 1.0;
  const haunchA = Math.pow(Math.max(0, 1 - dA), 2.3) * endWeightA;
  const haunchB = Math.pow(Math.max(0, 1 - dB), 2.3) * endWeightB;
  const raw = 0.76 + 2.05 * Math.max(haunchA, haunchB);
  const endFade = Math.min(1, Math.min(t / 0.09, (1 - t) / 0.09));
  return 0.16 + (raw - 0.16) * endFade;
}

function soffitY(t) {
  return Math.max(0.12, deckY(t) - girderDepth(t));
}

const BRIDGE_VS = `
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute vec4 aMat; // x = matId, y = u (or r), z = v (or g), w = ao (or b)

  uniform mat4 uViewProj;
  uniform float uPop;
  uniform float uShadowPass;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec4 vMat;

  void main() {
    float wy = uShadowPass > 0.5 ? 0.07 : (aPos.y * uPop);
    vec3 worldPos = vec3(aPos.x, wy, aPos.z);
    vNormal = aNormal;
    vWorldPos = worldPos;
    vMat = aMat;
    gl_Position = uViewProj * vec4(worldPos, 1.0);
  }
`;

const BRIDGE_FS = `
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

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    float dist = length(vWorldPos - uEyePos);
    float rawFog = 1.0 - exp(-max(0.0, dist - 560.0) * uFogStrength);
    float fog = smoothstep(0.0, 0.95, clamp(rawFog, 0.0, 1.0));

    if (uShadowPass > 0.5) {
      float u = vMat.y;
      float v = vMat.z;
      if (vMat.x < 0.5) {
        float across = 1.0 - smoothstep(0.25, 1.0, abs(v));
        float along = smoothstep(0.0, 0.07, u) * (1.0 - smoothstep(0.93, 1.0, u));
        float a = across * along * 0.28 * uAlpha * (1.0 - fog);
        gl_FragColor = vec4(0.14, 0.28, 0.34, a);
      } else {
        vec2 p = abs(vec2(u, v) * 2.0 - 1.0);
        vec2 q = max(p - vec2(0.45, 0.42), 0.0);
        float d = length(q);
        float sh = (1.0 - smoothstep(0.02, 0.52, d)) * 0.42 * uAlpha * (1.0 - fog);
        float foam = smoothstep(0.18, 0.28, d) * (1.0 - smoothstep(0.28, 0.40, d)) * 0.34 * uAlpha * (1.0 - fog);
        vec3 col = mix(vec3(0.13, 0.27, 0.33), vec3(0.96, 0.97, 0.94), foam / max(0.001, sh + foam));
        gl_FragColor = vec4(col, sh + foam);
      }
      return;
    }

    float matId = vMat.x;
    float grain = (hash21(floor(vWorldPos.xz * 2.4)) - 0.5) * 0.045;
    vec3 albedo = vec3(0.86, 0.83, 0.76);
    float ao = vMat.w;

    if (matId < 0.5) {
      float u = vMat.y;
      float v = abs(vMat.z);
      albedo = vec3(0.93, 0.88, 0.77) + grain * 0.65;
      float dash = step(0.45, fract(u * 22.0));
      float centerLine = (1.0 - smoothstep(0.025, 0.05, v)) * dash;
      albedo = mix(albedo, vec3(0.70, 0.61, 0.48), centerLine * 0.34);
      float edgeInk = smoothstep(0.74, 0.78, v) * (1.0 - smoothstep(0.84, 0.88, v));
      albedo = mix(albedo, vec3(0.58, 0.49, 0.37), edgeInk * 0.65);
      float curb = smoothstep(0.86, 0.89, v);
      albedo = mix(albedo, vec3(0.95, 0.91, 0.83) + grain * 0.35, curb);
      ao = 1.0;
    } else if (matId < 1.5) {
      float streak = (hash21(vec2(floor(vWorldPos.x * 1.4), floor(vWorldPos.y * 0.6))) - 0.5) * 0.032;
      albedo = vec3(0.92, 0.88, 0.79) + grain * 0.5 + streak;
    } else if (matId < 2.5) {
      albedo = vec3(0.68, 0.65, 0.57) + grain * 0.6;
    } else if (matId < 3.5) {
      albedo = vec3(0.56, 0.48, 0.38);
    } else if (matId < 4.5) {
      vec3 lamp = mix(vec3(0.99, 0.93, 0.78), uSkyCol, fog);
      gl_FragColor = vec4(lamp, uAlpha);
      return;
    } else {
      albedo = vMat.yzw;
      ao = 1.0;
    }

    vec3 n = normalize(vNormal);
    vec3 l = normalize(vec3(uSunDir.x, abs(uSunDir.y) + 0.58, uSunDir.z));
    float ndl = dot(n, l);
    float lit = smoothstep(-0.18, 0.48, ndl);
    vec3 shade = mix(vec3(0.84, 0.79, 0.72), uSunCol * 1.03, lit);

    vec3 col = albedo * shade * ao;
    col = mix(col, uSkyCol, fog);
    gl_FragColor = vec4(col, uAlpha);
  }
`;

function buildBridgeGeometry() {
  const mesh = { positions: [], normals: [], mats: [], indices: [] };
  const shadow = { positions: [], normals: [], mats: [], indices: [] };

  function pushQuad(target, p0, p1, p2, p3, normal, m0, m1, m2, m3) {
    const base = target.positions.length / 3;
    const pts = [p0, p1, p2, p3];
    const ms = [m0, m1 || m0, m2 || m0, m3 || m0];
    for (let i = 0; i < 4; i++) {
      target.positions.push(pts[i][0], pts[i][1], pts[i][2]);
      target.normals.push(normal[0], normal[1], normal[2]);
      target.mats.push(ms[i][0], ms[i][1], ms[i][2], ms[i][3]);
    }
    target.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  function pushBox(target, cx, y0, cz, bx, by, bz, matId, ao0 = 0.88, ao1 = 1.0) {
    const x0 = cx - bx, x1 = cx + bx;
    const y1 = y0 + by;
    const z0 = cz - bz, z1 = cz + bz;
    const mTop = [matId, 0, 0, ao1];
    const mBot = [matId, 0, 0, ao0];
    pushQuad(target, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], mTop);
    pushQuad(target, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], mBot, mBot, mTop, mTop);
    pushQuad(target, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], mBot, mBot, mTop, mTop);
    pushQuad(target, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], mBot, mBot, mTop, mTop);
    pushQuad(target, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], mBot, mBot, mTop, mTop);
  }

  const shZ = Z_CENTER + 4.8;
  const shW = HALF_W + 2.4;
  pushQuad(
    shadow,
    [1554, 0, shZ + shW],
    [1708, 0, shZ + shW],
    [1708, 0, shZ - shW],
    [1554, 0, shZ - shW],
    [0, 1, 0],
    [0, 0, 1, 1],
    [0, 1, 1, 1],
    [0, 1, -1, 1],
    [0, 0, -1, 1]
  );

  const SEGS = 48;
  const girderHalfW = HALF_W * 0.62;
  const deckSlabH = 0.42;
  const parapetH = 0.72;
  const parapetW = 0.28;

  for (let i = 0; i < SEGS; i++) {
    const t0 = i / SEGS;
    const t1 = (i + 1) / SEGS;
    const x0 = X0 + t0 * SPAN_LEN;
    const x1 = X0 + t1 * SPAN_LEN;
    const y0 = deckY(t0);
    const y1 = deckY(t1);
    const s0 = soffitY(t0);
    const s1 = soffitY(t1);

    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const ny = dx / len;
    const nx = -dy / len;

    const zN = Z_CENTER - HALF_W;
    const zS = Z_CENTER + HALF_W;
    const gN = Z_CENTER - girderHalfW;
    const gS = Z_CENTER + girderHalfW;

    pushQuad(
      mesh,
      [x0, y0, zS],
      [x1, y1, zS],
      [x1, y1, zN],
      [x0, y0, zN],
      [nx, ny, 0],
      [0, t0, 1, 1],
      [0, t1, 1, 1],
      [0, t1, -1, 1],
      [0, t0, -1, 1]
    );

    const f0 = Math.max(s0, y0 - deckSlabH);
    const f1 = Math.max(s1, y1 - deckSlabH);
    pushQuad(mesh, [x0, f0, zS], [x1, f1, zS], [x1, y1, zS], [x0, y0, zS], [0, 0, 1], [1, 0, 0, 0.90], [1, 0, 0, 0.90], [1, 0, 0, 1.0], [1, 0, 0, 1.0]);
    pushQuad(mesh, [x1, f1, zN], [x0, f0, zN], [x0, y0, zN], [x1, y1, zN], [0, 0, -1], [1, 0, 0, 0.86], [1, 0, 0, 0.86], [1, 0, 0, 0.96], [1, 0, 0, 0.96]);

    pushQuad(mesh, [x1, f1, zS], [x0, f0, zS], [x0, f0 - 0.12, gS], [x1, f1 - 0.12, gS], [0, -1, 0], [1, 0, 0, 0.72]);
    pushQuad(mesh, [x0, f0, zN], [x1, f1, zN], [x1, f1 - 0.12, gN], [x0, f0 - 0.12, gN], [0, -1, 0], [1, 0, 0, 0.72]);

    const gBotN = gN + 0.35;
    const gBotS = gS - 0.35;
    pushQuad(mesh, [x0, s0, gBotS], [x1, s1, gBotS], [x1, f1, gS], [x0, f0, gS], [0, -0.25, 0.97], [1, 0, 0, 0.78], [1, 0, 0, 0.78], [1, 0, 0, 0.90], [1, 0, 0, 0.90]);
    pushQuad(mesh, [x1, s1, gBotN], [x0, s0, gBotN], [x0, f0, gN], [x1, f1, gN], [0, -0.25, -0.97], [1, 0, 0, 0.74], [1, 0, 0, 0.74], [1, 0, 0, 0.86], [1, 0, 0, 0.86]);
    pushQuad(mesh, [x1, s1, gBotS], [x0, s0, gBotS], [x0, s0, gBotN], [x1, s1, gBotN], [0, -1, 0], [1, 0, 0, 0.68]);

    const pFade0 = Math.min(1, Math.min(t0 / 0.06, (1 - t0) / 0.06));
    const pFade1 = Math.min(1, Math.min(t1 / 0.06, (1 - t1) / 0.06));
    for (const side of [-1, 1]) {
      const zOut = Z_CENTER + side * HALF_W;
      const zIn = Z_CENTER + side * (HALF_W - parapetW);
      const pTop0 = y0 + parapetH * pFade0;
      const pTop1 = y1 + parapetH * pFade1;
      const nOut = [0, 0, side];
      const nIn = [0, 0, -side];
      if (side > 0) {
        pushQuad(mesh, [x0, y0, zOut], [x1, y1, zOut], [x1, pTop1, zOut], [x0, pTop0, zOut], nOut, [1, 0, 0, 0.94], [1, 0, 0, 0.94], [1, 0, 0, 1.0], [1, 0, 0, 1.0]);
        pushQuad(mesh, [x1, y1, zIn], [x0, y0, zIn], [x0, pTop0, zIn], [x1, pTop1, zIn], nIn, [1, 0, 0, 0.88]);
        pushQuad(mesh, [x0, pTop0, zOut], [x1, pTop1, zOut], [x1, pTop1, zIn], [x0, pTop0, zIn], [0, 1, 0], [1, 0, 0, 1.0]);
      } else {
        pushQuad(mesh, [x1, y1, zOut], [x0, y0, zOut], [x0, pTop0, zOut], [x1, pTop1, zOut], nOut, [1, 0, 0, 0.90], [1, 0, 0, 0.90], [1, 0, 0, 0.98], [1, 0, 0, 0.98]);
        pushQuad(mesh, [x0, y0, zIn], [x1, y1, zIn], [x1, pTop1, zIn], [x0, pTop0, zIn], nIn, [1, 0, 0, 0.92]);
        pushQuad(mesh, [x0, pTop0, zIn], [x1, pTop1, zIn], [x1, pTop1, zOut], [x0, pTop0, zOut], [0, 1, 0], [1, 0, 0, 1.0]);
      }

      if (pFade0 > 0.4 && pFade1 > 0.4) {
        const rZ = Z_CENTER + side * (HALF_W - parapetW * 0.5);
        const rY0 = pTop0 + 0.30;
        const rY1 = pTop1 + 0.30;
        const rH = 0.08;
        pushQuad(mesh, [x0, rY0, rZ + 0.05], [x1, rY1, rZ + 0.05], [x1, rY1 + rH, rZ + 0.05], [x0, rY0 + rH, rZ + 0.05], [0, 0, 1], [3, 0, 0, 0.95]);
        pushQuad(mesh, [x1, rY1, rZ - 0.05], [x0, rY0, rZ - 0.05], [x0, rY0 + rH, rZ - 0.05], [x1, rY1 + rH, rZ - 0.05], [0, 0, -1], [3, 0, 0, 0.90]);
        pushQuad(mesh, [x0, rY0 + rH, rZ + 0.05], [x1, rY1 + rH, rZ + 0.05], [x1, rY1 + rH, rZ - 0.05], [x0, rY0 + rH, rZ - 0.05], [0, 1, 0], [3, 0, 0, 1.0]);
      }
    }
  }

  const POST_COUNT = 26;
  for (let i = 1; i < POST_COUNT; i++) {
    const t = i / POST_COUNT;
    const x = X0 + t * SPAN_LEN;
    const y = deckY(t) + parapetH;
    for (const side of [-1, 1]) {
      const rZ = Z_CENTER + side * (HALF_W - parapetW * 0.5);
      pushBox(mesh, x, y, rZ, 0.07, 0.40, 0.07, 3, 0.90, 0.98);
    }
  }

  const LAMP_COUNT = 10;
  for (let i = 1; i <= LAMP_COUNT; i++) {
    const t = 0.08 + ((i - 1) / (LAMP_COUNT - 1)) * 0.84;
    const x = X0 + t * SPAN_LEN;
    const baseY = deckY(t) + parapetH;
    const poleH = 3.15;
    for (const side of [-1, 1]) {
      const pz = Z_CENTER + side * (HALF_W - 0.14);
      pushBox(mesh, x, baseY, pz, 0.08, poleH, 0.08, 3, 0.88, 1.0);
      const armZ = pz - side * 0.65;
      pushBox(mesh, x, baseY + poleH - 0.08, (pz + armZ) * 0.5, 0.07, 0.09, 0.65, 3, 0.95, 1.0);
      pushBox(mesh, x, baseY + poleH - 0.18, armZ - side * 0.18, 0.24, 0.15, 0.16, 4, 1.0, 1.0);
    }
  }

  for (const pt of PIER_TS) {
    const px = X0 + pt * SPAN_LEN;
    const topY = soffitY(pt) + 0.35; // Embed slightly into box girder soffit for watertight seam
    const footH = 1.35;

    const sw = 4.6;
    const sd = HALF_W + 2.6;
    pushQuad(
      shadow,
      [px - sw, 0, Z_CENTER + sd],
      [px + sw, 0, Z_CENTER + sd],
      [px + sw, 0, Z_CENTER - sd],
      [px - sw, 0, Z_CENTER - sd],
      [0, 1, 0],
      [1, 0, 0, 1],
      [1, 1, 0, 1],
      [1, 1, 1, 1],
      [1, 0, 1, 1]
    );

    pushBox(mesh, px, 0.10, Z_CENTER, 2.05, footH, girderHalfW + 0.55, 2, 0.78, 0.94);

    const bX = 1.65, tX = 1.28;
    const bZ = girderHalfW + 0.18, tZ = girderHalfW - 0.25;
    const y0 = footH;
    const y1 = Math.max(y0 + 0.5, topY);
    const mBot = [1, 0, 0, 0.84];
    const mTop = [1, 0, 0, 0.96];
    pushQuad(mesh, [px - bX, y0, Z_CENTER + bZ], [px + bX, y0, Z_CENTER + bZ], [px + tX, y1, Z_CENTER + tZ], [px - tX, y1, Z_CENTER + tZ], [0, 0.08, 0.99], mBot, mBot, mTop, mTop);
    pushQuad(mesh, [px + bX, y0, Z_CENTER - bZ], [px - bX, y0, Z_CENTER - bZ], [px - tX, y1, Z_CENTER - tZ], [px + tX, y1, Z_CENTER - tZ], [0, 0.08, -0.99], mBot, mBot, mTop, mTop);
    pushQuad(mesh, [px + bX, y0, Z_CENTER + bZ], [px + bX, y0, Z_CENTER - bZ], [px + tX, y1, Z_CENTER - tZ], [px + tX, y1, Z_CENTER + tZ], [0.99, 0.08, 0], mBot, mBot, mTop, mTop);
    pushQuad(mesh, [px - bX, y0, Z_CENTER - bZ], [px - bX, y0, Z_CENTER + bZ], [px - tX, y1, Z_CENTER + tZ], [px - tX, y1, Z_CENTER - tZ], [-0.99, 0.08, 0], mBot, mBot, mTop, mTop);
  }

  const pack = (g) => ({
    positions: new Float32Array(g.positions),
    normals: new Float32Array(g.normals),
    mats: new Float32Array(g.mats),
    indices: new Uint16Array(g.indices),
  });

  return {
    mesh: pack(mesh),
    shadow: pack(shadow),
  };
}

export function createChaVaBridgeLayer(gl, isLowPerf) {
  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  }

  function link(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    return p;
  }

  const prog = link(BRIDGE_VS, BRIDGE_FS);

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
  };

  function upload(g) {
    const mk = (target, data) => {
      const b = gl.createBuffer();
      gl.bindBuffer(target, b);
      gl.bufferData(target, data, gl.STATIC_DRAW);
      return b;
    };
    return {
      pos: mk(gl.ARRAY_BUFFER, g.positions),
      norm: mk(gl.ARRAY_BUFFER, g.normals),
      mat: mk(gl.ARRAY_BUFFER, g.mats),
      ibo: mk(gl.ELEMENT_ARRAY_BUFFER, g.indices),
      count: g.indices.length,
    };
  }

  const built = buildBridgeGeometry();
  const meshBuf = upload(built.mesh);
  const shadowBuf = upload(built.shadow);

  function bindGeo(b, l) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b.pos);
    gl.enableVertexAttribArray(l.aPos);
    gl.vertexAttribPointer(l.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, b.norm);
    gl.enableVertexAttribArray(l.aNormal);
    gl.vertexAttribPointer(l.aNormal, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, b.mat);
    gl.enableVertexAttribArray(l.aMat);
    gl.vertexAttribPointer(l.aMat, 4, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ibo);
  }

  function setCommonUniforms(l, basis, cam, light, pop, alpha) {
    gl.uniformMatrix4fv(l.uViewProj, false, basis.vp);
    gl.uniform1f(l.uPop, pop);
    gl.uniform3fv(l.uSunDir, light.dir);
    gl.uniform3fv(l.uSunCol, light.sun);
    gl.uniform3fv(l.uEyePos, basis.eye);
    const fogTilt = Math.max(0, (cam.tilt - 10) / 50);
    gl.uniform1f(l.uFogStrength, 0.00011 + fogTilt * 0.00072);
    const hT = Math.max(0, Math.min(1, fogTilt * 0.38));
    gl.uniform3f(
      l.uSkyCol,
      light.sky[0] + (0.96 - light.sky[0]) * hT,
      light.sky[1] + (0.91 - light.sky[1]) * hT,
      light.sky[2] + (0.80 - light.sky[2]) * hT
    );
    gl.uniform1f(l.uAlpha, alpha);
  }

  function draw(basis, cam, light, now) {
    if (isLowPerf) return;
    const tiltFactor = Math.max(0, Math.min(1, (cam.tilt - 24) / 16));
    const zoomFactor = Math.max(0, Math.min(1, (cam.zoom - 1.35) / 0.85));
    const rawPop = tiltFactor * zoomFactor;
    if (rawPop <= 0.005) return;

    const pop = rawPop * rawPop * (3 - 2 * rawPop);
    const alphaT = Math.min(1, pop / 0.55);
    const alpha = alphaT * alphaT * (3 - 2 * alphaT);

    gl.useProgram(prog);
    gl.enable(gl.DEPTH_TEST);
    setCommonUniforms(locs, basis, cam, light, pop, alpha);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.uniform1f(locs.uShadowPass, 1.0);
    bindGeo(shadowBuf, locs);
    gl.drawElements(gl.TRIANGLES, shadowBuf.count, gl.UNSIGNED_SHORT, 0);

    gl.uniform1f(locs.uShadowPass, 0.0);
    bindGeo(meshBuf, locs);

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

    gl.disableVertexAttribArray(locs.aNormal);
    gl.disableVertexAttribArray(locs.aMat);
  }

  return { draw };
}
