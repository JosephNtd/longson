import { MAP_W, MAP_H } from '../config/mapConfig.js';
import { getNuiNuaHeight, getNuiNuaPop } from './nuiNuaMountain.js';

const TREE_VS = `
  attribute vec3 aPos;
  attribute vec2 aUv;

  uniform mat4 uViewProj;
  uniform sampler2D uDemTex;
  uniform float uDemScale;
  uniform float uTime;
  uniform float uSwayAmp;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    float groundY = 0.0;
    if (uDemScale > 0.001) {
      vec2 duv = clamp(vec2(aPos.x / ${MAP_W.toFixed(1)}, aPos.z / ${MAP_H.toFixed(1)}), 0.0, 1.0);
      groundY = texture2D(uDemTex, duv).r * uDemScale;
    }
    float tip = max(0.0, 1.0 - aUv.y);
    float sway = sin(uTime * 1.45 + aPos.x * 0.045 + aPos.z * 0.035) * uSwayAmp * tip * tip;
    vec3 worldPos = vec3(aPos.x + sway, groundY + aPos.y, aPos.z + sway * 0.35);
    vUv = aUv;
    vWorldPos = worldPos;
    gl_Position = uViewProj * vec4(worldPos, 1.0);
  }
`;

const TREE_FS = `
  precision mediump float;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  uniform sampler2D uTex;
  uniform float uAlphaCutoff;
  uniform float uAlphaScale;
  uniform float uTintWarm;
  uniform vec3 uSunCol;
  uniform vec3 uEyePos;
  uniform float uFogStrength;
  uniform vec3 uSkyCol;

  void main() {
    vec4 tex = texture2D(uTex, vUv);
    if (tex.a < uAlphaCutoff) discard;

    vec3 rgb = tex.rgb;
    if (uTintWarm > 0.5) {
      float lum = dot(rgb, vec3(0.299, 0.587, 0.114));
      rgb = mix(vec3(lum), rgb, 0.86) * vec3(1.03, 0.99, 0.91);
    }
    vec3 col = rgb * uSunCol;
    float dist = length(vWorldPos - uEyePos);
    float rawFog = 1.0 - exp(-max(0.0, dist - 560.0) * uFogStrength);
    float fog = smoothstep(0.0, 0.95, clamp(rawFog, 0.0, 1.0));
    if (fog > 0.90) discard;
    gl_FragColor = vec4(mix(col, uSkyCol, fog), tex.a * uAlphaScale);
  }
`;

function createShadowCanvas() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
  g.addColorStop(0, 'rgba(28, 44, 18, 0.42)');
  g.addColorStop(0.50, 'rgba(28, 44, 18, 0.20)');
  g.addColorStop(1, 'rgba(28, 44, 18, 0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(32, 32, 28, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

export function createPaperTreeLayer(gl, compileShader, isMobile, tilesBase = './tiles', isLowPerf = false) {
  let disposed = false;
  const vs = compileShader(gl.VERTEX_SHADER, TREE_VS);
  const fs = compileShader(gl.FRAGMENT_SHADER, TREE_FS);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);

  const locs = {
    aPos: gl.getAttribLocation(prog, 'aPos'),
    aUv: gl.getAttribLocation(prog, 'aUv'),
    uViewProj: gl.getUniformLocation(prog, 'uViewProj'),
    uDemTex: gl.getUniformLocation(prog, 'uDemTex'),
    uDemScale: gl.getUniformLocation(prog, 'uDemScale'),
    uTime: gl.getUniformLocation(prog, 'uTime'),
    uSwayAmp: gl.getUniformLocation(prog, 'uSwayAmp'),
    uTex: gl.getUniformLocation(prog, 'uTex'),
    uAlphaCutoff: gl.getUniformLocation(prog, 'uAlphaCutoff'),
    uAlphaScale: gl.getUniformLocation(prog, 'uAlphaScale'),
    uTintWarm: gl.getUniformLocation(prog, 'uTintWarm'),
    uSunCol: gl.getUniformLocation(prog, 'uSunCol'),
    uEyePos: gl.getUniformLocation(prog, 'uEyePos'),
    uFogStrength: gl.getUniformLocation(prog, 'uFogStrength'),
    uSkyCol: gl.getUniformLocation(prog, 'uSkyCol')
  };

  const shadowTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE6);
  gl.bindTexture(gl.TEXTURE_2D, shadowTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, createShadowCanvas());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const spriteTex = gl.createTexture();
  let spriteReady = false;
  const spriteImg = new Image();
  spriteImg.onload = () => {
    if (disposed || !gl || gl.isContextLost()) return;
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, spriteTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, spriteImg);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    spriteReady = true;
  };
  spriteImg.src = `${tilesBase}/trees_sprite.webp?v=5`;

  const shadowVbo = gl.createBuffer();
  const treeVbo = gl.createBuffer();
  const ibo = gl.createBuffer();

  let trees = [];
  let shadowVerts = null;
  let treeVerts = null;

  function buildFromOverviewImage(img) {
    if (disposed || !gl || gl.isContextLost() || !img || !img.width) return;
    const sw = 480;
    const sh = 300;
    const c = document.createElement('canvas');
    c.width = sw;
    c.height = sh;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, sw, sh);
    let data;
    try {
      data = ctx.getImageData(0, 0, sw, sh).data;
    } catch (_) {
      return;
    }

    const isGreenAt = (px, py) => {
      if (px < 2 || py < 2 || px >= sw - 2 || py >= sh - 2) return false;
      const idx = (py * sw + px) * 4;
      const r = data[idx], g = data[idx + 1], b = data[idx + 2];
      return g > Math.max(r, b) + 8 && g > 95 && g < 238;
    };

    const isDeepInsideGreen = (px, py) => {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!isGreenAt(px + dx, py + dy)) return false;
        }
      }
      return true;
    };

    const isWaterAt = (px, py) => {
      if (px < 1 || py < 1 || px >= sw - 1 || py >= sh - 1) return false;
      const idx = (py * sw + px) * 4;
      const r = data[idx], g = data[idx + 1], b = data[idx + 2];
      return b > r + 10 && g > 170;
    };

    const isShoreDryAt = (px, py) => {
      if (px < 3 || py < 3 || px >= sw - 3 || py >= sh - 3) return false;
      const idx = (py * sw + px) * 4;
      const r = data[idx], g = data[idx + 1], b = data[idx + 2];
      if (r < 185 || g < 180 || b > r + 4 || g > r + 8) return false;
      if (r - b > 24) return false; // Avoid paved road stripes
      // Check adjacent 2..3px ring for water (creek or tidal shoreline)
      let nearWater = false;
      for (let dy = -3; dy <= 3 && !nearWater; dy += 2) {
        for (let dx = -3; dx <= 3; dx += 2) {
          if (isWaterAt(px + dx, py + dy)) { nearWater = true; break; }
        }
      }
      if (!nearWater) return false;
      // Ensure immediate 1px neighborhood is dry (not standing in water or on dark text)
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const i2 = ((py + dy) * sw + (px + dx)) * 4;
          if (data[i2] < 165 || data[i2 + 2] > data[i2] + 6) return false;
        }
      }
      return true;
    };

    const nuiNua = [];
    const others = [];
    const mangroves = [];
    const MANGROVE_SLOTS = [1, 2, 3, 5, 7, 10];
    const step = isMobile ? 4 : 3;
    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let py = 12; py < sh - 12; py += step) {
      for (let px = 12; px < sw - 12; px += step) {
        const wx = ((px + (rand() - 0.5) * 0.4) / sw) * MAP_W;
        const wz = ((py + (rand() - 0.5) * 0.4) / sh) * MAP_H;

        if (wx > 2020 && wz > 1230) continue;

        if (isDeepInsideGreen(px, py)) {
          if (Math.hypot(wx - 1045, wz - 720) < 42) continue;
          if (Math.hypot(wx - 925, wz - 770) < 26) continue;

          const inNuiNua = wx > 720 && wx < 1250 && wz > 520 && wz < 970;
          const item = {
            wx,
            wz,
            hw: 7.4 + rand() * 3.8,
            h: 13.5 + rand() * 7.5,
            slot: Math.floor(rand() * 12),
            isRock: false,
            flip: rand() > 0.5
          };
          if (inNuiNua) nuiNua.push(item);
          else others.push(item);
          continue;
        }

        // Coastal mangrove fringe along Go Gang & Long Son tidal creeks / shorelines
        if (wx < 560 && wz < 880) continue; // Keep Military, LSP & Port clean
        if (Math.hypot(wx - 1182, wz - 657) < 46) continue; // Keep Nha Lon clear
        if (wx > 1525 && wx < 1740 && wz > 696 && wz < 738) continue; // Cau Cha Va
        if (wx > 1075 && wx < 1140 && wz > 72 && wz < 165) continue;  // Cau Ba Nanh
        if (wx > 2240 && wx < 2355 && wz > 960 && wz < 1002) continue; // Cau Go Gang
        if (isShoreDryAt(px, py) && rand() > 0.42) {
          mangroves.push({
            wx,
            wz,
            hw: 5.8 + rand() * 2.8,
            h: 9.2 + rand() * 4.8,
            slot: MANGROVE_SLOTS[Math.floor(rand() * MANGROVE_SLOTS.length)],
            isRock: false,
            flip: rand() > 0.5
          });
        }
      }
    }

    const maxNuiNua = isMobile ? 95 : 185;
    const maxOthers = isMobile ? 65 : 135;
    const maxMangroves = isMobile ? 70 : 150;
    const pick = (arr, cap) => {
      if (arr.length <= cap) return arr;
      const out = [];
      const stride = arr.length / cap;
      for (let k = 0; k < cap; k++) out.push(arr[Math.floor(k * stride)]);
      return out;
    };
    const nhaLonGarden = [
      { wx: 1166, wz: 645, hw: 8.2, h: 15.2, slot: 3, isRock: false, flip: false },
      { wx: 1176, wz: 638, hw: 7.6, h: 14.6, slot: 1, isRock: false, flip: true },
      { wx: 1191, wz: 640, hw: 7.0, h: 13.4, slot: 5, isRock: false, flip: false },
      { wx: 1165, wz: 662, hw: 6.8, h: 13.0, slot: 2, isRock: false, flip: true },
      { wx: 1150, wz: 653, hw: 7.5, h: 14.2, slot: 6, isRock: false, flip: false }
    ];
    trees = [...pick(nuiNua, maxNuiNua), ...pick(others, maxOthers), ...pick(mangroves, maxMangroves), ...nhaLonGarden];

    if (trees.length === 0) return;

    shadowVerts = new Float32Array(trees.length * 4 * 5);
    treeVerts = new Float32Array(trees.length * 4 * 5);
    const indices = new Uint16Array(trees.length * 6);

    trees.forEach((t, i) => {
      const vb = i * 4;
      const ib = i * 6;
      indices[ib] = vb;
      indices[ib + 1] = vb + 1;
      indices[ib + 2] = vb + 2;
      indices[ib + 3] = vb;
      indices[ib + 4] = vb + 2;
      indices[ib + 5] = vb + 3;

      const srX = t.isRock ? t.hw * 1.15 : t.hw * 0.72;
      const srZ = t.isRock ? t.hw * 0.85 : t.hw * 0.48;
      const sPts = [
        [t.wx - srX + 0.8, 0.06, t.wz - srZ - 0.5, 0.02, 0.02],
        [t.wx + srX + 0.8, 0.06, t.wz - srZ - 0.5, 0.98, 0.02],
        [t.wx + srX + 0.8, 0.06, t.wz + srZ - 0.5, 0.98, 0.98],
        [t.wx - srX + 0.8, 0.06, t.wz + srZ - 0.5, 0.02, 0.98]
      ];
      for (let k = 0; k < 4; k++) {
        const off = (vb + k) * 5;
        shadowVerts[off] = sPts[k][0];
        shadowVerts[off + 1] = sPts[k][1];
        shadowVerts[off + 2] = sPts[k][2];
        shadowVerts[off + 3] = sPts[k][3];
        shadowVerts[off + 4] = sPts[k][4];
      }
    });

    // Pre-allocate dynamic VBOs once so draw() updates in-place via bufferSubData (no per-frame GPU reallocation)
    gl.bindBuffer(gl.ARRAY_BUFFER, shadowVbo);
    gl.bufferData(gl.ARRAY_BUFFER, shadowVerts, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, treeVbo);
    gl.bufferData(gl.ARRAY_BUFFER, treeVerts.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  }

  function draw(basis, cam, light, demTex, demScale, now = 0) {
    if (disposed || isLowPerf || !spriteReady || trees.length === 0) return;
    const tiltFactor = Math.max(0, Math.min(1, (cam.tilt - 32) / 14));
    const zoomFactor = Math.max(0, Math.min(1, (cam.zoom - 1.5) / 0.8));
    const rawPop = tiltFactor * zoomFactor;
    if (rawPop <= 0.005) return;
    const pop = rawPop * rawPop * (3 - 2 * rawPop);
    const scale = 0.25 + 0.75 * pop;
    const nuiPop = getNuiNuaPop(cam.tilt);

    const xc0 = basis.Xc[0];
    const xc2 = basis.Xc[2];

    const rawSx = -(light.dir?.[0] ?? -0.55);
    const rawSz = -(light.dir?.[2] ?? -0.45);
    const sLen = Math.hypot(rawSx, rawSz) || 1;
    const sunDirX = rawSx / sLen;
    const sunDirZ = rawSz / sLen;

    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      const baseElev = (tr.baseElev ?? (tr.baseElev = getNuiNuaHeight(tr.wx, tr.wz))) * nuiPop;
      const elevBoost = tr.baseElev > 0 ? (1.0 + Math.min(0.22, tr.baseElev * 0.008)) : 1.0;
      const rx = xc0 * tr.hw * scale * elevBoost;
      const rz = xc2 * tr.hw * scale * elevBoost;
      const th = tr.h * scale * elevBoost;
      const slotW = 1 / 12;
      let u0 = tr.slot * slotW + 0.003;
      let u1 = (tr.slot + 1) * slotW - 0.003;
      if (tr.flip) { const tmp = u0; u0 = u1; u1 = tmp; }

      const vb = i * 4;
      const castLen = th * 0.55;
      const shW = tr.hw * scale * 0.78 * elevBoost;
      // neo bóng ôm chặt ngay gốc thân cây (kéo lùi nhẹ phía sau gốc để không bao giờ bị hở lơ lửng)
      const backOff = shW * 0.48;
      const bX = tr.wx - sunDirX * backOff;
      const bZ = tr.wz - sunDirZ * backOff;
      const fX = tr.wx + sunDirX * castLen;
      const fZ = tr.wz + sunDirZ * castLen;
      const sPerpX = -sunDirZ * shW;
      const sPerpZ = sunDirX * shW;
      const shY = baseElev + 0.08;
      const sPts = [
        [bX - sPerpX, shY, bZ - sPerpZ, 0.02, 0.02],
        [bX + sPerpX, shY, bZ + sPerpZ, 0.98, 0.02],
        [fX + sPerpX * 0.78, shY, fZ + sPerpZ * 0.78, 0.98, 0.98],
        [fX - sPerpX * 0.78, shY, fZ - sPerpZ * 0.78, 0.02, 0.98]
      ];
      for (let k = 0; k < 4; k++) {
        const soff = (vb + k) * 5;
        shadowVerts[soff] = sPts[k][0];
        shadowVerts[soff + 1] = sPts[k][1];
        shadowVerts[soff + 2] = sPts[k][2];
        shadowVerts[soff + 3] = sPts[k][3];
        shadowVerts[soff + 4] = sPts[k][4];
      }

      const rootY = baseElev > 0 ? baseElev + 0.04 : -0.18;
      const pts = [
        [tr.wx - rx, rootY, tr.wz - rz, u0, 0.972],
        [tr.wx + rx, rootY, tr.wz + rz, u1, 0.972],
        [tr.wx + rx, rootY + th, tr.wz + rz, u1, 0.02],
        [tr.wx - rx, rootY + th, tr.wz - rz, u0, 0.02]
      ];
      for (let k = 0; k < 4; k++) {
        const off = (vb + k) * 5;
        treeVerts[off] = pts[k][0];
        treeVerts[off + 1] = pts[k][1];
        treeVerts[off + 2] = pts[k][2];
        treeVerts[off + 3] = pts[k][3];
        treeVerts[off + 4] = pts[k][4];
      }
    }

    gl.useProgram(prog);
    gl.enable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, demTex);
    gl.uniform1i(locs.uDemTex, 1);

    gl.uniformMatrix4fv(locs.uViewProj, false, basis.vp);
    gl.uniform1f(locs.uDemScale, demScale);
    gl.uniform1f(locs.uTime, now * 0.001);
    gl.uniform3fv(locs.uSunCol, light.sun);
    gl.uniform3fv(locs.uEyePos, basis.eye);
    const fogTilt = Math.max(0, (cam.tilt - 10) / 50);
    gl.uniform1f(locs.uFogStrength, 0.00011 + fogTilt * 0.00072);
    gl.uniform3fv(locs.uSkyCol, light.sky);

    const stride = 5 * 4;
    const count = trees.length * 6;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindBuffer(gl.ARRAY_BUFFER, shadowVbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, shadowVerts);
    gl.enableVertexAttribArray(locs.aPos);
    gl.vertexAttribPointer(locs.aPos, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(locs.aUv);
    gl.vertexAttribPointer(locs.aUv, 2, gl.FLOAT, false, stride, 12);
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.uniform1i(locs.uTex, 6);
    gl.uniform1f(locs.uAlphaCutoff, 0.02);
    gl.uniform1f(locs.uAlphaScale, pop);
    gl.uniform1f(locs.uTintWarm, 0.0);
    gl.uniform1f(locs.uSwayAmp, 0.0);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);

    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.bindBuffer(gl.ARRAY_BUFFER, treeVbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, treeVerts);
    gl.vertexAttribPointer(locs.aPos, 3, gl.FLOAT, false, stride, 0);
    gl.vertexAttribPointer(locs.aUv, 2, gl.FLOAT, false, stride, 12);
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, spriteTex);
    gl.uniform1i(locs.uTex, 7);
    gl.uniform1f(locs.uAlphaCutoff, 0.45);
    gl.uniform1f(locs.uAlphaScale, 1.0);
    gl.uniform1f(locs.uTintWarm, 1.0);
    gl.uniform1f(locs.uSwayAmp, 1.15 * pop);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);

    gl.disableVertexAttribArray(locs.aPos);
    gl.disableVertexAttribArray(locs.aUv);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    spriteReady = false;
    spriteImg.onload = null;
    spriteImg.onerror = null;
    spriteImg.src = '';
    trees = [];
    shadowVerts = null;
    treeVerts = null;
    if (gl && !gl.isContextLost()) {
      gl.deleteTexture(shadowTex);
      gl.deleteTexture(spriteTex);
      gl.deleteBuffer(shadowVbo);
      gl.deleteBuffer(treeVbo);
      gl.deleteBuffer(ibo);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    }
  }

  return { buildFromOverviewImage, draw, dispose };
}
