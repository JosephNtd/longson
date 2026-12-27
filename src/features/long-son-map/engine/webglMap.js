import { MAP_W, MAP_H, FOV_Y, BASE_DIST, DEM_HEIGHT_SCALE, latLngToMapXY } from '../config/mapConfig.js';
import { createPaperTreeLayer } from './paperTrees.js';
import { createGlbLandmarkLayer } from './glbModel.js';
import { createFloatingRaftsLayer } from './floatingRafts.js';
import { createChaVaBridgeLayer } from './chaVaBridge.js';
import { createRiverBoatsLayer } from './riverBoats.js';
import { createOysterFarmsLayer } from './oysterFarms.js';
import { createGatewayBridgesLayer } from './gatewayBridges.js';
import { createNuiNuaMountainLayer } from './nuiNuaMountain.js';
import { createLspIndustrialLayer } from './lspIndustrial.js';
import { createVillageClustersLayer } from './villageClusters.js';

const VS_SRC = `
  attribute vec2 aPos;
  uniform mat4 uViewProj;
  uniform sampler2D uDemTex;
  uniform float uDemScale;
  varying vec2 vWorldXZ;
  varying float vElev;

  void main() {
    vWorldXZ = aPos;
    float y = 0.0;
    float h = 0.0;
    if (uDemScale > 0.001) {
      vec2 uv = vec2(aPos.x / ${MAP_W.toFixed(1)}, aPos.y / ${MAP_H.toFixed(1)});
      float inMap = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
      h = texture2D(uDemTex, clamp(uv, 0.0, 1.0)).r * inMap;
      y = h * uDemScale;
    }
    vElev = h;
    gl_Position = uViewProj * vec4(aPos.x, y, aPos.y, 1.0);
  }
`;

const FS_SRC = `
  precision highp float;
  varying vec2 vWorldXZ;
  varying float vElev;

  uniform sampler2D uOverviewTex;
  uniform sampler2D uQuad00;
  uniform sampler2D uQuad01;
  uniform sampler2D uQuad10;
  uniform sampler2D uQuad11;
  uniform sampler2D uDemTex;
  uniform float uQuadsReady;
  uniform float uZoom;
  uniform float uDemScale;

  uniform vec3 uEyePos;
  uniform float uFogStrength;
  uniform vec3 uSkyCol;
  uniform vec3 uSunCol;
  uniform vec3 uSunDir;
  uniform float uTime;
  uniform float uTiltShift;
  uniform float uViewH;
  uniform float uNight;

  vec3 sampleHighResMap(vec2 uv, float lodBias) {
    vec3 ov = texture2D(uOverviewTex, clamp(uv, 0.001, 0.999), lodBias).rgb;
    if (uQuadsReady < 0.5 || uZoom < 1.8) return ov;

    float qMix = smoothstep(1.8, 2.8, uZoom);
    vec3 qCol;
    if (uv.y < 0.5) {
      qCol = (uv.x < 0.5)
        ? texture2D(uQuad00, clamp(vec2(uv.x * 2.0, uv.y * 2.0), 0.001, 0.999), lodBias).rgb
        : texture2D(uQuad01, clamp(vec2((uv.x - 0.5) * 2.0, uv.y * 2.0), 0.001, 0.999), lodBias).rgb;
    } else {
      qCol = (uv.x < 0.5)
        ? texture2D(uQuad10, clamp(vec2(uv.x * 2.0, (uv.y - 0.5) * 2.0), 0.001, 0.999), lodBias).rgb
        : texture2D(uQuad11, clamp(vec2((uv.x - 0.5) * 2.0, (uv.y - 0.5) * 2.0), 0.001, 0.999), lodBias).rgb;
    }
    return mix(ov, qCol, qMix);
  }

  void main() {
    vec2 uv = vec2(vWorldXZ.x / ${MAP_W.toFixed(1)}, vWorldXZ.y / ${MAP_H.toFixed(1)});

    vec3 outerCol = mix(vec3(0.969, 0.953, 0.914), uSkyCol, uNight * 0.92);

    float inX = smoothstep(-0.02, 0.06, uv.x) * (1.0 - smoothstep(0.94, 1.02, uv.x));
    float inY = smoothstep(-0.02, 0.07, uv.y) * (1.0 - smoothstep(0.93, 1.02, uv.y));
    float inMapMask = inX * inY;

    vec3 baseCol = outerCol;
    if (inMapMask > 0.001) {
      float screenY = gl_FragCoord.y / max(1.0, uViewH);
      float edgeDist = abs(screenY - 0.46);
      float lodBias = smoothstep(0.18, 0.48, edgeDist) * uTiltShift * 2.1;
      vec3 texCol = sampleHighResMap(uv, lodBias);

      float isWaterTex = smoothstep(0.015, 0.045, texCol.b - texCol.r) * step(0.68, texCol.g);
      float isPurpleTex = smoothstep(0.008, 0.032, min(texCol.r, texCol.b) - texCol.g) * step(0.70, texCol.r) * step(0.70, texCol.b);
      float isGreenTex = smoothstep(0.012, 0.040, texCol.g - max(texCol.r, texCol.b)) * step(0.65, texCol.g);
      float lumTex = dot(texCol, vec3(0.299, 0.587, 0.114));
      texCol = mix(vec3(lumTex), texCol, 1.16);
      texCol = mix(texCol, vec3(1.04, 0.90, 0.72) * lumTex, isPurpleTex * 0.92);
      texCol = mix(texCol, texCol * vec3(0.86, 0.96, 0.83), isGreenTex * 0.68);
      vec3 waterBase = texCol * vec3(0.92, 1.03, 1.07);
      vec3 smoothWater = vec3(0.75, 0.87, 0.91);
      texCol = mix(texCol, mix(waterBase, smoothWater, uTiltShift * 0.48), isWaterTex * 0.78);

      float grain = fract(sin(dot(floor(vWorldXZ * 1.4), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      texCol += (1.0 - isWaterTex) * grain * 0.016;

      float shoreShadow = 0.0;
      float bathyContour = 0.0;
      float shallowTint = 0.0;
      if (isWaterTex > 0.05) {
        vec3 nb1 = texture2D(uOverviewTex, clamp(uv + vec2(-0.0020, -0.0028), 0.001, 0.999)).rgb;
        vec3 nb2 = texture2D(uOverviewTex, clamp(uv + vec2(-0.0042, -0.0058), 0.001, 0.999)).rgb;
        float land1 = 1.0 - smoothstep(0.012, 0.040, nb1.b - nb1.r);
        float land2 = 1.0 - smoothstep(0.012, 0.040, nb2.b - nb2.r);
        shoreShadow = (land1 * 0.65 + land2 * 0.35) * isWaterTex;

        vec2 wPx = vec2(1.0 / ${MAP_W.toFixed(1)}, 1.0 / ${MAP_H.toFixed(1)});
        float tideShift = sin(uTime * 0.75) * 1.4;
        float rA = 9.5 + tideShift * 0.4;
        float rB = 22.0 + tideShift * 0.8;

        vec3 sA1 = texture2D(uOverviewTex, clamp(uv + vec2( rA, 0.0) * wPx, 0.001, 0.999)).rgb;
        vec3 sA2 = texture2D(uOverviewTex, clamp(uv + vec2(-rA, 0.0) * wPx, 0.001, 0.999)).rgb;
        vec3 sA3 = texture2D(uOverviewTex, clamp(uv + vec2(0.0,  rA) * wPx, 0.001, 0.999)).rgb;
        vec3 sA4 = texture2D(uOverviewTex, clamp(uv + vec2(0.0, -rA) * wPx, 0.001, 0.999)).rgb;
        float nearA = max(
          max(1.0 - smoothstep(0.012, 0.042, sA1.b - sA1.r), 1.0 - smoothstep(0.012, 0.042, sA2.b - sA2.r)),
          max(1.0 - smoothstep(0.012, 0.042, sA3.b - sA3.r), 1.0 - smoothstep(0.012, 0.042, sA4.b - sA4.r))
        );

        vec3 sB1 = texture2D(uOverviewTex, clamp(uv + vec2( rB, 0.0) * wPx, 0.001, 0.999)).rgb;
        vec3 sB2 = texture2D(uOverviewTex, clamp(uv + vec2(-rB, 0.0) * wPx, 0.001, 0.999)).rgb;
        vec3 sB3 = texture2D(uOverviewTex, clamp(uv + vec2(0.0,  rB) * wPx, 0.001, 0.999)).rgb;
        vec3 sB4 = texture2D(uOverviewTex, clamp(uv + vec2(0.0, -rB) * wPx, 0.001, 0.999)).rgb;
        float nearB = max(
          max(1.0 - smoothstep(0.012, 0.042, sB1.b - sB1.r), 1.0 - smoothstep(0.012, 0.042, sB2.b - sB2.r)),
          max(1.0 - smoothstep(0.012, 0.042, sB3.b - sB3.r), 1.0 - smoothstep(0.012, 0.042, sB4.b - sB4.r))
        );

        float band1 = smoothstep(0.18, 0.50, nearA) * (1.0 - smoothstep(0.50, 0.84, nearA));
        float band2 = smoothstep(0.22, 0.50, nearB) * (1.0 - smoothstep(0.50, 0.82, nearB)) * (1.0 - nearA);
        bathyContour = (band1 * 0.42 + band2 * 0.24) * isWaterTex;
        shallowTint = (nearA * 0.55 + nearB * 0.45) * isWaterTex;
      }

      vec3 shallowCol = vec3(0.80, 0.90, 0.89);
      vec3 deepCol    = vec3(0.64, 0.81, 0.87);
      vec3 contourInk = vec3(0.32, 0.51, 0.58);
      // Soften printed horizontal map hatching on open water at higher zoom so organic ripples shine
      float openWater = (1.0 - clamp(shallowTint * 1.1, 0.0, 1.0)) * isWaterTex;
      texCol = mix(texCol, deepCol, openWater * 0.22);
      texCol = mix(texCol, shallowCol, shallowTint * 0.20);
      texCol = mix(texCol, contourInk, bathyContour * 0.48);

      // Smooth directional estuary wave ribbons (zero grid/polka-dot artifacts!)
      float p1 = vWorldXZ.x * 0.018 + vWorldXZ.y * 0.055;
      float p2 = vWorldXZ.x * 0.031 - vWorldXZ.y * 0.042;
      float wA = sin(p1 - uTime * 0.85 + sin(p2 * 0.6) * 1.4);
      float wB = sin(vWorldXZ.x * 0.012 + vWorldXZ.y * 0.095 - uTime * 1.15 + sin(vWorldXZ.x * 0.025) * 1.8);
      float streak = smoothstep(0.68, 0.99, wA * 0.55 + wB * 0.45) * 0.048 * isWaterTex;
      float shorePulse = (0.5 + 0.5 * sin(vWorldXZ.x * 0.022 + vWorldXZ.y * 0.038 - uTime * 0.95)) * 0.016 * isWaterTex;

      vec3 viewDir = normalize(uEyePos - vec3(vWorldXZ.x, 0.0, vWorldXZ.y));
      vec3 sunL = normalize(vec3(uSunDir.x, abs(uSunDir.y) + 0.34, uSunDir.z));
      vec3 halfV = normalize(viewDir + sunL);
      float sunSheen = pow(max(halfV.y, 0.0), 16.0) * 0.14 * isWaterTex;
      float sunGlint = pow(max(halfV.y, 0.0), 28.0) * smoothstep(0.45, 0.98, wB) * 0.11 * isWaterTex;
      vec3 sheenTint = mix(vec3(1.0, 0.96, 0.86), vec3(1.0, 0.82, 0.56), clamp(1.0 - uSunCol.b, 0.0, 1.0));

      texCol = texCol * (1.0 - shoreShadow * 0.15) * uSunCol + sheenTint * (streak + shorePulse + sunSheen + sunGlint) * (1.0 - uNight * 0.48);

      // Mặt nước đêm ánh chàm dịu + phản chiếu ánh trăng & dải đèn Cầu Chà Và trên sông
      vec3 moonWater = vec3(0.16, 0.26, 0.42) + vec3(0.16, 0.24, 0.36) * (streak + sunSheen + sunGlint * 0.7);
      texCol = mix(texCol, moonWater, isWaterTex * uNight * 0.54);

      if (uNight > 0.10 && isWaterTex > 0.2) {
        float nightGlow = smoothstep(0.10, 0.55, uNight);
        // Phản chiếu hàng đèn Cầu Chà Và (x: 1554..1706, z: 716.5) lung linh trên mặt sông
        float onBridgeSpan = smoothstep(1548.0, 1564.0, vWorldXZ.x) * (1.0 - smoothstep(1698.0, 1714.0, vWorldXZ.x));
        float zDist = abs(vWorldXZ.y - 716.5);
        float zFade = exp(-zDist * 0.032) * smoothstep(2.0, 7.0, zDist);
        float lampCols = 0.55 + 0.45 * pow(0.5 + 0.5 * cos((vWorldXZ.x - 1556.0) * 0.34), 3.0);
        float waterShimmer = 0.62 + 0.38 * sin(vWorldXZ.y * 0.42 + vWorldXZ.x * 0.08 - uTime * 2.8);
        float bridgeRefl = onBridgeSpan * zFade * lampCols * waterShimmer * nightGlow * isWaterTex;
        texCol += vec3(1.0, 0.78, 0.40) * bridgeRefl * 0.42;
      }

      baseCol = mix(outerCol, texCol, inMapMask);
    }

    float dist = length(vec3(vWorldXZ.x, vElev * uDemScale, vWorldXZ.y) - uEyePos);
    float rawFog = 1.0 - exp(-max(0.0, dist - 560.0) * uFogStrength);
    float fog = smoothstep(0.0, 0.95, clamp(rawFog, 0.0, 1.0));
    vec3 horizonSky = mix(uSkyCol, vec3(0.96, 0.91, 0.80), uTiltShift * 0.38 * (1.0 - uNight));
    gl_FragColor = vec4(mix(baseCol, horizonSky, fog), 1.0);
  }
`;

export function detectSoftwareRenderer(gl) {
  if (!gl) return true;
  try {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      if (/swiftshader|llvmpipe|software|microsoft basic render/i.test(renderer)) {
        return true;
      }
    }
    const probe = document.createElement('canvas');
    probe.width = 1;
    probe.height = 1;
    const probeOpts = { failIfMajorPerformanceCaveat: true, antialias: false, alpha: false };
    const probeGl = probe.getContext('webgl2', probeOpts) || probe.getContext('webgl', probeOpts);
    if (!probeGl) return true;
    const loseExt = probeGl.getExtension('WEBGL_lose_context');
    if (loseExt) loseExt.loseContext();
  } catch (_) {}
  return false;
}

export function createWebglMap(glCanvas, isMobile, tilesBase = './tiles') {
  const gl = glCanvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
    || glCanvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  const isSoftwareRenderer = detectSoftwareRenderer(gl);
  const hasWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  const anisoExt = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');

  let disposed = false;
  const pendingImageCancels = new Set();

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  }

  const vs = compileShader(gl.VERTEX_SHADER, VS_SRC);
  const fs = compileShader(gl.FRAGMENT_SHADER, FS_SRC);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const cols = DEM_HEIGHT_SCALE === 0 ? 1 : (isMobile ? 100 : 150);
  const rows = DEM_HEIGHT_SCALE === 0 ? 1 : (isMobile ? 64 : 96);
  const verts = [];
  const indices = [];
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      verts.push((c / cols) * MAP_W, (r / rows) * MAP_H);
    }
  }
  const stride = cols + 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i0 = r * stride + c;
      const i1 = i0 + 1;
      const i2 = i0 + stride;
      const i3 = i2 + 1;
      indices.push(i0, i2, i1, i1, i2, i3);
    }
  }
  const baseIdx = verts.length / 2;
  verts.push(-12000, -12000, 15000, -12000, -12000, 15000, 15000, 15000);
  indices.push(baseIdx, baseIdx + 2, baseIdx + 1, baseIdx + 1, baseIdx + 2, baseIdx + 3);

  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);

  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

  const aPosLoc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPosLoc);
  gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);

  const paperTrees = createPaperTreeLayer(gl, compileShader, isMobile, tilesBase, isSoftwareRenderer);
  const nhaLonGlb = createGlbLandmarkLayer(gl, compileShader, isSoftwareRenderer, tilesBase, { nightGlow: true });
  const chaVaAnchor = latLngToMapXY(10.44925, 107.12130);
  const langBeChaVaGlb = createGlbLandmarkLayer(gl, compileShader, isSoftwareRenderer, tilesBase, {
    originX: chaVaAnchor.x,
    originZ: chaVaAnchor.y,
    rotY: -0.18,
    spanSize: 34.0,
    padMode: 'water',
    texUnit: 10,
    bobAmp: 0.08,
    minTilt: 28,
    minZoom: 1.45,
  });
  const floatingRafts = createFloatingRaftsLayer(gl, isSoftwareRenderer, tilesBase);
  const oysterFarms = createOysterFarmsLayer(gl, compileShader, isSoftwareRenderer, tilesBase);
  const gatewayBridges = createGatewayBridgesLayer(gl, compileShader, isSoftwareRenderer);
  const nuiNuaMountain = createNuiNuaMountainLayer(gl, compileShader);
  const lspIndustrial = createLspIndustrialLayer(gl, compileShader, isSoftwareRenderer);
  const villageClusters = createVillageClustersLayer(gl, compileShader, isSoftwareRenderer);
  const riverBoats = createRiverBoatsLayer(gl, compileShader);
  const chaVaBridge = createChaVaBridgeLayer(gl, isSoftwareRenderer);

  const locs = {
    uViewProj: gl.getUniformLocation(prog, 'uViewProj'),
    uDemTex: gl.getUniformLocation(prog, 'uDemTex'),
    uDemScale: gl.getUniformLocation(prog, 'uDemScale'),
    uOverviewTex: gl.getUniformLocation(prog, 'uOverviewTex'),
    uQuad00: gl.getUniformLocation(prog, 'uQuad00'),
    uQuad01: gl.getUniformLocation(prog, 'uQuad01'),
    uQuad10: gl.getUniformLocation(prog, 'uQuad10'),
    uQuad11: gl.getUniformLocation(prog, 'uQuad11'),
    uQuadsReady: gl.getUniformLocation(prog, 'uQuadsReady'),
    uZoom: gl.getUniformLocation(prog, 'uZoom'),
    uEyePos: gl.getUniformLocation(prog, 'uEyePos'),
    uFogStrength: gl.getUniformLocation(prog, 'uFogStrength'),
    uSkyCol: gl.getUniformLocation(prog, 'uSkyCol'),
    uSunCol: gl.getUniformLocation(prog, 'uSunCol'),
    uSunDir: gl.getUniformLocation(prog, 'uSunDir'),
    uTime: gl.getUniformLocation(prog, 'uTime'),
    uTiltShift: gl.getUniformLocation(prog, 'uTiltShift'),
    uViewH: gl.getUniformLocation(prog, 'uViewH'),
    uNight: gl.getUniformLocation(prog, 'uNight')
  };

  function makePlaceholderTex(r, g, b) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([r, g, b, 255]));
    return t;
  }

  const demTex = makePlaceholderTex(0, 0, 0);
  const overviewTex = makePlaceholderTex(235, 229, 216);
  const quadTex = {
    '0_0': makePlaceholderTex(235, 229, 216),
    '0_1': makePlaceholderTex(235, 229, 216),
    '1_0': makePlaceholderTex(235, 229, 216),
    '1_1': makePlaceholderTex(235, 229, 216)
  };
  let quadsLoaded = 0;

  function bindTexUnit(unit, loc, tex) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(loc, unit);
  }

  function rebindTextures() {
    if (!gl || gl.isContextLost()) return;
    gl.useProgram(prog);
    bindTexUnit(0, locs.uOverviewTex, overviewTex);
    bindTexUnit(1, locs.uDemTex, demTex);
    bindTexUnit(2, locs.uQuad00, quadTex['0_0']);
    bindTexUnit(3, locs.uQuad01, quadTex['0_1']);
    bindTexUnit(4, locs.uQuad10, quadTex['1_0']);
    bindTexUnit(5, locs.uQuad11, quadTex['1_1']);
  }
  rebindTextures();

  function loadImageTexture(url, tex, isDem = false) {
    return new Promise((resolve) => {
      if (disposed || !gl || gl.isContextLost()) return resolve(null);
      const img = new Image();
      let settled = false;
      const finish = (val) => {
        if (settled) return;
        settled = true;
        pendingImageCancels.delete(cancel);
        img.onload = null;
        img.onerror = null;
        resolve(val);
      };
      const cancel = () => {
        img.src = '';
        finish(null);
      };
      pendingImageCancels.add(cancel);
      img.onload = () => {
        if (disposed || !gl || gl.isContextLost()) return finish(null);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        if (hasWebGL2 && !isDem) {
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        } else {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (anisoExt && hasWebGL2 && !isDem) {
          const maxA = gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
          gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(isMobile ? 4 : 16, maxA));
        }
        rebindTextures();
        finish(img);
      };
      img.onerror = () => finish(null);
      img.src = url;
    });
  }

  const _basis = {
    eye: [0, 0, 0],
    Xc: [1, 0, 0],
    Yc: [0, 1, 0],
    Zc: [0, 0, 1],
    fx: 1,
    f: 1,
    vp: new Float32Array(16)
  };

  function computeCameraBasis(cx, cz, zoom, tiltDeg, yawDeg, aspect, activeWp = null) {
    const pitch = (tiltDeg * Math.PI) / 180;
    const yaw = (yawDeg * Math.PI) / 180;
    const sinP = Math.sin(pitch), cosP = Math.cos(pitch);
    const sinY = Math.sin(yaw), cosY = Math.cos(yaw);

    const Xc = _basis.Xc;
    const Yc = _basis.Yc;
    const Zc = _basis.Zc;
    Xc[0] = cosY; Xc[1] = 0; Xc[2] = sinY;
    Zc[0] = -sinP * sinY; Zc[1] = cosP; Zc[2] = sinP * cosY;
    Yc[0] = cosP * sinY; Yc[1] = sinP; Yc[2] = -cosP * cosY;

    const dist = BASE_DIST / zoom;
    const shiftFwd = (tiltDeg / 58) * (145 / Math.max(1, zoom * 0.42));
    const tx = cx + sinY * shiftFwd;
    const tz = cz - cosY * shiftFwd;
    const targetY = (Number(activeWp?.elev) || 0) * DEM_HEIGHT_SCALE * Math.min(1, tiltDeg / 45);

    const eye = _basis.eye;
    eye[0] = tx + dist * Zc[0];
    eye[1] = targetY + dist * Zc[1];
    eye[2] = tz + dist * Zc[2];

    const f = 1.0 / Math.tan(FOV_Y * 0.5);
    const fx = f / aspect;
    const near = 15.0, far = 26000.0;
    const nf = 1.0 / (near - far);
    const A = (far + near) * nf;
    const B = 2.0 * far * near * nf;

    const dotX = -(Xc[0] * eye[0] + Xc[1] * eye[1] + Xc[2] * eye[2]);
    const dotY = -(Yc[0] * eye[0] + Yc[1] * eye[1] + Yc[2] * eye[2]);
    const dotZ = -(Zc[0] * eye[0] + Zc[1] * eye[1] + Zc[2] * eye[2]);

    const vp = _basis.vp;
    vp[0] = Xc[0] * fx; vp[1] = Yc[0] * f; vp[2] = Zc[0] * A; vp[3] = -Zc[0];
    vp[4] = Xc[1] * fx; vp[5] = Yc[1] * f; vp[6] = Zc[1] * A; vp[7] = -Zc[1];
    vp[8] = Xc[2] * fx; vp[9] = Yc[2] * f; vp[10] = Zc[2] * A; vp[11] = -Zc[2];
    vp[12] = dotX * fx; vp[13] = dotY * f; vp[14] = dotZ * A + B; vp[15] = -dotZ;

    _basis.fx = fx;
    _basis.f = f;
    return _basis;
  }

  function projectToScreen(wx, wyElev, wz, basis, width, height, worldYOffset = 0) {
    const wy = wyElev * DEM_HEIGHT_SCALE + worldYOffset;
    const vx = wx - basis.eye[0];
    const vy = wy - basis.eye[1];
    const vz = wz - basis.eye[2];
    const cx = vx * basis.Xc[0] + vy * basis.Xc[1] + vz * basis.Xc[2];
    const cy = vx * basis.Yc[0] + vy * basis.Yc[1] + vz * basis.Yc[2];
    const cz = vx * basis.Zc[0] + vy * basis.Zc[1] + vz * basis.Zc[2];
    const depth = -cz;
    if (depth < 25) return { visible: false, sx: 0, sy: 0, depth, scale: 0 };
    const ndcX = (cx * basis.fx) / depth;
    const ndcY = (cy * basis.f) / depth;
    return {
      visible: true,
      sx: (ndcX * 0.5 + 0.5) * width,
      sy: (0.5 - ndcY * 0.5) * height,
      depth,
      scale: 680 / depth
    };
  }

  function screenToWorldXZ(sx, sy, basis, width, height) {
    const ndcX = (sx / width) * 2 - 1;
    const ndcY = 1 - (sy / height) * 2;
    const cx = ndcX / basis.fx;
    const cy = ndcY / basis.f;
    const dx = cx * basis.Xc[0] + cy * basis.Yc[0] - basis.Zc[0];
    const dy = cx * basis.Xc[1] + cy * basis.Yc[1] - basis.Zc[1];
    const dz = cx * basis.Xc[2] + cy * basis.Yc[2] - basis.Zc[2];
    if (dy >= -0.05) return null;
    const t = -basis.eye[1] / dy;
    return { x: basis.eye[0] + dx * t, z: basis.eye[2] + dz * t };
  }

  function drawTerrain(basis, cam, light, fogTilt, now) {
    if (disposed || !gl || gl.isContextLost()) return;
    gl.viewport(0, 0, glCanvas.width, glCanvas.height);
    gl.clearColor(light.sky[0], light.sky[1], light.sky[2], 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);
    gl.colorMask(true, true, true, true);
    gl.disable(gl.BLEND);

    for (let i = 0; i < 8; i++) {
      if (i !== aPosLoc) gl.disableVertexAttribArray(i);
    }

    rebindTextures();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.enableVertexAttribArray(aPosLoc);
    gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);

    gl.uniform1f(locs.uQuadsReady, quadsLoaded >= 4 ? 1.0 : 0.0);
    gl.uniform1f(locs.uZoom, cam.zoom);
    gl.uniform1f(locs.uDemScale, DEM_HEIGHT_SCALE);
    gl.uniformMatrix4fv(locs.uViewProj, false, basis.vp);
    gl.uniform3f(locs.uEyePos, basis.eye[0], basis.eye[1], basis.eye[2]);
    gl.uniform1f(locs.uFogStrength, 0.00011 + fogTilt * 0.00072);
    gl.uniform3fv(locs.uSkyCol, light.sky);
    gl.uniform3fv(locs.uSunCol, light.sun);
    gl.uniform3fv(locs.uSunDir, light.dir);
    gl.uniform1f(locs.uTime, now * 0.001);
    gl.uniform1f(locs.uTiltShift, Math.max(0, Math.min(1, (cam.tilt - 16) / 36)));
    gl.uniform1f(locs.uViewH, glCanvas.height);
    gl.uniform1f(locs.uNight, light.night ?? 0);

    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

    nuiNuaMountain.draw(basis, cam, light);
    nhaLonGlb.draw(basis, cam, light, demTex, DEM_HEIGHT_SCALE, now);
    langBeChaVaGlb.draw(basis, cam, light, demTex, DEM_HEIGHT_SCALE, now);
    floatingRafts.draw(basis, cam, light, now);
    oysterFarms.draw(basis, cam, light, now);
    lspIndustrial.draw(basis, cam, light, now);
    villageClusters.draw(basis, cam, light);
    riverBoats.draw(basis, cam, light, now);
    gatewayBridges.draw(basis, cam, light, now);
    chaVaBridge.draw(basis, cam, light, now);
    paperTrees.draw(basis, cam, light, demTex, DEM_HEIGHT_SCALE, now);
  }

  async function loadBaseTextures(onExtraReady = null) {
    if (disposed) return;
    const [ovImg] = await Promise.all([
      loadImageTexture(`${tilesBase}/overview.webp`, overviewTex, false),
      loadImageTexture(`${tilesBase}/dem.png`, demTex, true)
    ]);
    if (disposed) return;
    if (ovImg) paperTrees.buildFromOverviewImage(ovImg);
    nhaLonGlb.load(undefined, onExtraReady);
    langBeChaVaGlb.load(`${tilesBase}/lang_be_cha_va.glb?v=2`, onExtraReady);
    floatingRafts.load(onExtraReady);
  }

  function loadQuadTexturesLazy(onQuadReady) {
    if (disposed) return;
    ['0_0', '0_1', '1_0', '1_1'].forEach((key) => {
      loadImageTexture(`${tilesBase}/tile_${key}.webp`, quadTex[key], false).then((img) => {
        if (disposed || !img) return;
        quadsLoaded++;
        if (onQuadReady) onQuadReady();
      });
    });
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    pendingImageCancels.forEach((cancel) => cancel());
    pendingImageCancels.clear();

    paperTrees.dispose?.();
    nhaLonGlb.dispose?.();
    langBeChaVaGlb.dispose?.();
    nuiNuaMountain.dispose?.();
    floatingRafts.dispose?.();
    oysterFarms.dispose?.();
    lspIndustrial.dispose?.();
    villageClusters.dispose?.();
    gatewayBridges.dispose?.();
    riverBoats.dispose?.();
    chaVaBridge.dispose?.();

    if (gl && !gl.isContextLost()) {
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ibo);
      gl.deleteTexture(demTex);
      gl.deleteTexture(overviewTex);
      Object.values(quadTex).forEach((t) => gl.deleteTexture(t));
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    }
    try {
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch (_) {}
    if (glCanvas) {
      glCanvas.width = 0;
      glCanvas.height = 0;
    }
  }

  return {
    gl,
    isSoftwareRenderer,
    computeCameraBasis,
    projectToScreen,
    screenToWorldXZ,
    drawTerrain,
    loadBaseTextures,
    loadQuadTexturesLazy,
    dispose
  };
}
