import { MAP_W, MAP_H } from '../config/mapConfig.js';

const GLB_VS = `
  attribute vec3 aPos;
  attribute vec2 aUv;
  attribute vec3 aNormal;

  uniform mat4 uViewProj;
  uniform sampler2D uDemTex;
  uniform float uDemScale;
  uniform float uPop;
  uniform vec2 uOrigin;
  uniform float uScale;
  uniform float uXzScale;
  uniform vec3 uCenterOffset;
  uniform float uRotY;
  uniform float uPadPass;
  uniform float uBob;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec2 vPadLocal;

  void main() {
    float groundY = 0.0;
    if (uDemScale > 0.001) {
      vec2 duv = clamp(vec2(uOrigin.x / ${MAP_W.toFixed(1)}, uOrigin.y / ${MAP_H.toFixed(1)}), 0.0, 1.0);
      groundY = texture2D(uDemTex, duv).r * uDemScale;
    }

    float c = cos(uRotY);
    float s = sin(uRotY);

    if (uPadPass > 0.5) {
      vPadLocal = aPos.xz;
      vec2 rotXZ = vec2(aPos.x * c + aPos.z * s, -aPos.x * s + aPos.z * c) * uXzScale;
      vec3 worldPos = vec3(uOrigin.x + rotXZ.x, groundY + 0.06, uOrigin.y + rotXZ.y);
      vWorldPos = worldPos;
      vUv = aUv;
      vNormal = vec3(0.0, 1.0, 0.0);
      vLocalPos = vec3(0.0);
      gl_Position = uViewProj * vec4(worldPos, 1.0);
      return;
    }

    vec3 raw = (aPos - uCenterOffset) * uScale;
    vec3 rotPos = vec3((raw.x * c + raw.z * s) * uXzScale, raw.y, (-raw.x * s + raw.z * c) * uXzScale);
    vec3 rotNorm = vec3(aNormal.x * c + aNormal.z * s, aNormal.y, -aNormal.x * s + aNormal.z * c);

    vec3 worldPos = vec3(uOrigin.x + rotPos.x, groundY + rotPos.y * uPop + uBob * uPop, uOrigin.y + rotPos.z);
    vUv = aUv;
    vNormal = rotNorm;
    vWorldPos = worldPos;
    vLocalPos = raw;
    vPadLocal = vec2(0.0);
    gl_Position = uViewProj * vec4(worldPos, 1.0);
  }
`;

const GLB_FS = `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec2 vPadLocal;

  uniform sampler2D uTex;
  uniform vec3 uSunDir;
  uniform vec3 uSunCol;
  uniform vec3 uEyePos;
  uniform float uFogStrength;
  uniform vec3 uSkyCol;
  uniform float uPadPass;
  uniform float uPadMode;
  uniform float uPop;
  uniform float uAlpha;
  uniform vec2 uShadowShift;
  uniform float uNight;
  uniform float uNightGlow;

  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    float dist = length(vWorldPos - uEyePos);
    float rawFog = 1.0 - exp(-max(0.0, dist - 560.0) * uFogStrength);
    float fog = smoothstep(0.0, 0.95, clamp(rawFog, 0.0, 1.0));
    if (fog > 0.92) discard;

    if (uPadPass > 0.5) {
      if (uPadMode > 0.5) {
        float dSh = sdRoundBox(vPadLocal - uShadowShift * 0.35, vec2(12.5, 8.8), 4.2);
        float shAlpha = (1.0 - smoothstep(-1.0, 4.8, dSh)) * 0.14 * uPop;
        float foam = smoothstep(-0.6, 1.0, dSh) * (1.0 - smoothstep(1.0, 2.8, dSh)) * 0.12 * uPop;
        float totalA = shAlpha + foam;
        if (totalA < 0.01) discard;
        vec3 col = mix(vec3(0.24, 0.44, 0.50), vec3(0.95, 0.97, 0.96), foam / max(0.001, totalA));
        gl_FragColor = vec4(mix(col, uSkyCol, fog), totalA);
        return;
      }

      float dPad = sdRoundBox(vPadLocal, vec2(15.2, 15.8), 2.6);
      float padAlpha = (1.0 - smoothstep(-1.4, 2.2, dPad)) * 0.94;

      float dSh = sdRoundBox(vPadLocal - uShadowShift, vec2(14.0, 14.6), 3.4);
      float shAlpha = (1.0 - smoothstep(-2.0, 5.2, dSh)) * 0.34;

      float dAo = sdRoundBox(vPadLocal, vec2(13.2, 13.8), 1.8);
      float aoAlpha = (1.0 - smoothstep(-1.2, 2.0, dAo)) * 0.22;

      float totalA = max(padAlpha, shAlpha) * uPop;
      if (totalA < 0.015) discard;

      vec3 padCol = vec3(0.935, 0.902, 0.830) * uSunCol;
      float darkMix = clamp((shAlpha + aoAlpha) / max(0.001, padAlpha + shAlpha), 0.0, 0.42);
      vec3 finalPad = mix(padCol, vec3(0.30, 0.27, 0.21) * uSunCol, darkMix);
      gl_FragColor = vec4(mix(finalPad, uSkyCol, fog), totalA);
      return;
    }

    vec3 tex = texture2D(uTex, vUv).rgb;
    vec3 n = normalize(vNormal);
    vec3 l = normalize(vec3(uSunDir.x, abs(uSunDir.y) + 0.62, uSunDir.z));
    float diff = max(dot(n, l), 0.0);

    float cel = mix(0.85, 1.04, smoothstep(0.18, 0.34, diff));
    float baseAo = mix(0.78, 1.0, smoothstep(0.0, 3.8, vLocalPos.y));
    vec3 col = tex * cel * baseAo * uSunCol;

    // Chỉ ửng ánh đèn vàng dịu từ lõi gian chính Nhà Lớn (tường rào sân ngoài giữ tối tự nhiên)
    if (uNightGlow > 0.5 && uNight > 0.01) {
      float radial = length(vLocalPos.xz);
      float innerHall = 1.0 - smoothstep(4.2, 8.8, radial);
      float wallBand = smoothstep(0.4, 1.8, vLocalPos.y) * (1.0 - smoothstep(4.0, 7.6, vLocalPos.y));
      float warmMask = innerHall * wallBand * (0.45 + 0.55 * (1.0 - abs(n.y)));
      vec3 lanternWarm = vec3(1.0, 0.80, 0.48) * max(tex, vec3(0.36));
      col = mix(col, lanternWarm, warmMask * uNight * 0.58);
      col += vec3(0.18, 0.11, 0.03) * innerHall * wallBand * uNight * 0.45;
    }

    gl_FragColor = vec4(mix(col, uSkyCol, fog), uAlpha);
  }
`;

export function createGlbLandmarkLayer(gl, compileShader, isLowPerf = false, tilesBase = './tiles', opts = {}) {
  const ORIGIN_X = opts.originX ?? 1182;
  const ORIGIN_Z = opts.originZ ?? 657;
  const ROT_Y = opts.rotY ?? 0.28;
  const SPAN_SIZE = opts.spanSize ?? 27.0;
  const PAD_MODE = opts.padMode === 'water' ? 1.0 : 0.0;
  const TEX_UNIT = opts.texUnit ?? 8;
  const BOB_AMP = opts.bobAmp ?? 0.0;
  const MIN_TILT = opts.minTilt ?? 31;
  const MIN_ZOOM = opts.minZoom ?? 1.45;
  const NIGHT_GLOW = opts.nightGlow ? 1.0 : 0.0;

  let disposed = false;
  let fetchAc = null;
  let pendingImg = null;
  let pendingBlobUrl = null;

  const vs = compileShader(gl.VERTEX_SHADER, GLB_VS);
  const fs = compileShader(gl.FRAGMENT_SHADER, GLB_FS);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error('GLB shader link error:', gl.getProgramInfoLog(prog));
  }

  const locs = {
    aPos: gl.getAttribLocation(prog, 'aPos'),
    aUv: gl.getAttribLocation(prog, 'aUv'),
    aNormal: gl.getAttribLocation(prog, 'aNormal'),
    uViewProj: gl.getUniformLocation(prog, 'uViewProj'),
    uDemTex: gl.getUniformLocation(prog, 'uDemTex'),
    uDemScale: gl.getUniformLocation(prog, 'uDemScale'),
    uPop: gl.getUniformLocation(prog, 'uPop'),
    uOrigin: gl.getUniformLocation(prog, 'uOrigin'),
    uScale: gl.getUniformLocation(prog, 'uScale'),
    uXzScale: gl.getUniformLocation(prog, 'uXzScale'),
    uCenterOffset: gl.getUniformLocation(prog, 'uCenterOffset'),
    uRotY: gl.getUniformLocation(prog, 'uRotY'),
    uPadPass: gl.getUniformLocation(prog, 'uPadPass'),
    uPadMode: gl.getUniformLocation(prog, 'uPadMode'),
    uBob: gl.getUniformLocation(prog, 'uBob'),
    uShadowShift: gl.getUniformLocation(prog, 'uShadowShift'),
    uTex: gl.getUniformLocation(prog, 'uTex'),
    uSunDir: gl.getUniformLocation(prog, 'uSunDir'),
    uSunCol: gl.getUniformLocation(prog, 'uSunCol'),
    uEyePos: gl.getUniformLocation(prog, 'uEyePos'),
    uFogStrength: gl.getUniformLocation(prog, 'uFogStrength'),
    uSkyCol: gl.getUniformLocation(prog, 'uSkyCol'),
    uAlpha: gl.getUniformLocation(prog, 'uAlpha'),
    uNight: gl.getUniformLocation(prog, 'uNight'),
    uNightGlow: gl.getUniformLocation(prog, 'uNightGlow')
  };

  let ready = false;
  let idxCount = 0;
  let idxType = gl.UNSIGNED_SHORT;
  let posVbo = null, uvVbo = null, normVbo = null, ibo = null, tex = null;
  let centerOffset = [0, 0, 0];
  let modelScale = 1.0;

  const R = 24.0;
  const padPosVbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, padPosVbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -R, 0, -R,
     R, 0, -R,
     R, 0,  R,
    -R, 0,  R
  ]), gl.STATIC_DRAW);

  const padDummyVbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, padDummyVbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(12), gl.STATIC_DRAW);

  const padIbo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, padIbo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);

  function revokePendingBlob() {
    if (pendingBlobUrl) {
      URL.revokeObjectURL(pendingBlobUrl);
      pendingBlobUrl = null;
    }
  }

  async function load(url = `${tilesBase}/nha_lon.glb?v=5`, onReady = null) {
    if (isLowPerf || disposed) return;
    try {
      fetchAc?.abort();
      fetchAc = new AbortController();
      const res = await fetch(url, { signal: fetchAc.signal });
      if (!res.ok || disposed) return;
      const buf = await res.arrayBuffer();
      if (disposed || !gl || gl.isContextLost()) return;
      const dv = new DataView(buf);
      if (dv.getUint32(0, true) !== 0x46546C67) return;
      const jLen = dv.getUint32(12, true);
      const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jLen)));
      const binStart = 20 + jLen + 8;
      const bin = new Uint8Array(buf, binStart);

      const getSlice = (accIdx) => {
        const acc = gltf.accessors[accIdx];
        const bv = gltf.bufferViews[acc.bufferView];
        const off = (bv.byteOffset || 0) + (acc.byteOffset || 0);
        return { acc, bytes: bin.subarray(off, off + bv.byteLength) };
      };

      const prim = gltf.meshes[0].primitives[0];
      const posData = getSlice(prim.attributes.POSITION);
      const uvData = getSlice(prim.attributes.TEXCOORD_0);
      const normData = getSlice(prim.attributes.NORMAL);
      const idxData = getSlice(prim.indices);

      const min = posData.acc.min || [-1, 0, -1];
      const max = posData.acc.max || [1, 1, 1];
      centerOffset = [(min[0] + max[0]) * 0.5, min[1], (min[2] + max[2]) * 0.5];
      const spanXZ = Math.max(max[0] - min[0], max[2] - min[2]) || 1;
      modelScale = SPAN_SIZE / spanXZ;

      const makeVbo = (bytes, target = gl.ARRAY_BUFFER) => {
        const b = gl.createBuffer();
        gl.bindBuffer(target, b);
        gl.bufferData(target, bytes, gl.STATIC_DRAW);
        return b;
      };
      posVbo = makeVbo(posData.bytes);
      uvVbo = makeVbo(uvData.bytes);
      normVbo = makeVbo(normData.bytes);
      ibo = makeVbo(idxData.bytes, gl.ELEMENT_ARRAY_BUFFER);
      idxCount = idxData.acc.count;
      idxType = idxData.acc.componentType === 5125 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;

      const imgInfo = gltf.images[0];
      const imgBv = gltf.bufferViews[imgInfo.bufferView];
      const imgBytes = bin.subarray(imgBv.byteOffset || 0, (imgBv.byteOffset || 0) + imgBv.byteLength);
      const blob = new Blob([imgBytes], { type: imgInfo.mimeType || 'image/webp' });
      const imgUrl = URL.createObjectURL(blob);
      pendingBlobUrl = imgUrl;
      const img = new Image();
      pendingImg = img;
      img.onload = () => {
        revokePendingBlob();
        pendingImg = null;
        if (disposed || !gl || gl.isContextLost()) return;
        tex = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + TEX_UNIT);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        const isPot = (img.width & (img.width - 1)) === 0 && (img.height & (img.height - 1)) === 0;
        if (isPot) {
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        } else {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        ready = true;
        if (onReady && !disposed) onReady();
      };
      img.onerror = () => {
        revokePendingBlob();
        pendingImg = null;
      };
      img.src = imgUrl;
    } catch (_) {
      revokePendingBlob();
    }
  }

  function draw(basis, cam, light, demTex, demScale, now = 0) {
    if (disposed || isLowPerf || !ready) return;
    const tiltFactor = Math.max(0, Math.min(1, (cam.tilt - MIN_TILT) / 14));
    const zoomFactor = Math.max(0, Math.min(1, (cam.zoom - MIN_ZOOM) / 0.8));
    const rawPop = tiltFactor * zoomFactor;
    if (rawPop <= 0.005) return;
    const pop = rawPop * rawPop * (3 - 2 * rawPop);
    const alphaT = Math.min(1, pop / 0.65);
    const alpha = alphaT * alphaT * (3 - 2 * alphaT);
    const xzScale = 0.78 + 0.22 * pop;
    const bob = BOB_AMP > 0 ? (Math.sin(now * 0.00135) * 0.5 + 0.5) * BOB_AMP + 0.14 : 0.0;

    gl.useProgram(prog);
    gl.enable(gl.DEPTH_TEST);

    gl.activeTexture(gl.TEXTURE0 + TEX_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(locs.uTex, TEX_UNIT);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, demTex);
    gl.uniform1i(locs.uDemTex, 1);

    gl.uniformMatrix4fv(locs.uViewProj, false, basis.vp);
    gl.uniform1f(locs.uDemScale, demScale);
    gl.uniform1f(locs.uPop, pop);
    gl.uniform1f(locs.uPadMode, PAD_MODE);
    gl.uniform1f(locs.uBob, bob);
    gl.uniform1f(locs.uNight, light.night ?? 0);
    gl.uniform1f(locs.uNightGlow, NIGHT_GLOW);
    gl.uniform2f(locs.uOrigin, ORIGIN_X, ORIGIN_Z);
    gl.uniform1f(locs.uScale, modelScale);
    gl.uniform1f(locs.uXzScale, xzScale);
    gl.uniform3fv(locs.uCenterOffset, centerOffset);
    gl.uniform1f(locs.uRotY, ROT_Y);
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

    const rawSx = -(light.dir?.[0] ?? -0.55);
    const rawSz = -(light.dir?.[2] ?? -0.45);
    const sLen = Math.hypot(rawSx, rawSz) || 1;
    const wx = (rawSx / sLen) * 3.8 * pop;
    const wz = (rawSz / sLen) * 3.8 * pop;
    const c = Math.cos(ROT_Y), s = Math.sin(ROT_Y);
    gl.uniform2f(locs.uShadowShift, wx * c - wz * s, wx * s + wz * c);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.uniform1f(locs.uPadPass, 1.0);

    gl.bindBuffer(gl.ARRAY_BUFFER, padPosVbo);
    gl.enableVertexAttribArray(locs.aPos);
    gl.vertexAttribPointer(locs.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, padDummyVbo);
    gl.enableVertexAttribArray(locs.aUv);
    gl.vertexAttribPointer(locs.aUv, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(locs.aNormal);
    gl.vertexAttribPointer(locs.aNormal, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, padIbo);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);

    gl.uniform1f(locs.uPadPass, 0.0);
    gl.uniform1f(locs.uAlpha, alpha);

    gl.bindBuffer(gl.ARRAY_BUFFER, posVbo);
    gl.vertexAttribPointer(locs.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, uvVbo);
    gl.vertexAttribPointer(locs.aUv, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, normVbo);
    gl.vertexAttribPointer(locs.aNormal, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);

    if (alpha < 0.99) {
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.colorMask(false, false, false, false);
      gl.drawElements(gl.TRIANGLES, idxCount, idxType, 0);

      gl.colorMask(true, true, true, true);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawElements(gl.TRIANGLES, idxCount, idxType, 0);

      gl.depthFunc(gl.LESS);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    } else {
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.drawElements(gl.TRIANGLES, idxCount, idxType, 0);
    }

    gl.disableVertexAttribArray(locs.aPos);
    gl.disableVertexAttribArray(locs.aUv);
    gl.disableVertexAttribArray(locs.aNormal);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    ready = false;
    fetchAc?.abort();
    fetchAc = null;
    if (pendingImg) {
      pendingImg.onload = null;
      pendingImg.onerror = null;
      pendingImg.src = '';
      pendingImg = null;
    }
    revokePendingBlob();
    if (gl && !gl.isContextLost()) {
      if (posVbo) gl.deleteBuffer(posVbo);
      if (uvVbo) gl.deleteBuffer(uvVbo);
      if (normVbo) gl.deleteBuffer(normVbo);
      if (ibo) gl.deleteBuffer(ibo);
      if (tex) gl.deleteTexture(tex);
      gl.deleteBuffer(padPosVbo);
      gl.deleteBuffer(padDummyVbo);
      gl.deleteBuffer(padIbo);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    }
    posVbo = uvVbo = normVbo = ibo = tex = null;
  }

  return { load, draw, dispose };
}
