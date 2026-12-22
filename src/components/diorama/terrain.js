import * as THREE from 'three';

export const GROUND_SIZE = 220;
export const GROUND_CENTER_Z = -56;
export const GROUND_MIN_X = -GROUND_SIZE / 2;
export const GROUND_MIN_Z = GROUND_CENTER_Z - GROUND_SIZE / 2; // -166

export function buildLongSonRiverPaths() {
  return [
    {
      pts: [
        [0.0, 48.0, 4.9],
        [0.0, 26.0, 4.6],
        [1.2, 11.0, 4.5],
        [7.5, -4.0, 5.1],
        [10.5, -18.0, 5.5],
        [3.0, -33.0, 5.3],
        [-6.5, -49.0, 4.4],
        [-1.5, -69.0, 2.8],
        [-5.0, -89.0, 1.8],
        [1.0, -110.0, 1.0],
      ],
    },
    {
      pts: [
        [10.8, -16.0, 1.6],
        [24.0, -22.0, 1.4],
        [37.0, -34.0, 1.2],
        [56.0, -39.0, 1.0],
        [78.0, -52.0, 0.8],
      ],
    },
  ].map((ch, chIdx) => {
    const curve = new THREE.CatmullRomCurve3(ch.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const samples = [];
    const steps = 80;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const p = curve.getPointAt(t);
      const wIdx = t * (ch.pts.length - 1);
      const i0 = Math.floor(wIdx);
      const i1 = Math.min(ch.pts.length - 1, i0 + 1);
      const frac = wIdx - i0;
      const baseHalfW = ch.pts[i0][2] * (1 - frac) + ch.pts[i1][2] * frac;
      const wobble = t < 0.15 && chIdx === 0 ? 1.0 : 1.0 + Math.sin(t * 14.0 + chIdx * 2.3) * 0.08;
      samples.push({ x: p.x, z: p.z, halfW: baseHalfW * wobble });
    }
    return { curve, samples };
  });
}

export function getMinRiverClearance(riverPaths, x, z) {
  let minClear = 999;
  for (let c = 0; c < riverPaths.length; c += 1) {
    const samples = riverPaths[c].samples;
    for (let i = 0; i < samples.length; i += 1) {
      const s = samples[i];
      const d = Math.hypot(x - s.x, z - s.z) - s.halfW;
      if (d < minClear) minClear = d;
    }
  }
  return minClear;
}

export function createEstuaryGroundTexture(riverPaths, { drawVillageClearing } = {}) {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const toPx = (x, z) => [
    ((x - GROUND_MIN_X) / GROUND_SIZE) * size,
    ((z - GROUND_MIN_Z) / GROUND_SIZE) * size,
  ];
  const scaleW = size / GROUND_SIZE;

  const forestGrad = ctx.createLinearGradient(0, 0, 0, size);
  forestGrad.addColorStop(0.0, '#DCE4D8');
  forestGrad.addColorStop(0.24, '#A1B299');
  forestGrad.addColorStop(0.45, '#687C5C');
  forestGrad.addColorStop(0.75, '#536748');
  forestGrad.addColorStop(1.0, '#5B6F4F');
  ctx.fillStyle = forestGrad;
  ctx.fillRect(0, 0, size, size);

  const [, fgFloodTopY] = toPx(0, -24);
  const [, fgFloodFullY] = toPx(0, 6);
  const fgWaterGrad = ctx.createLinearGradient(0, fgFloodTopY, 0, fgFloodFullY);
  fgWaterGrad.addColorStop(0.0, 'rgba(213, 224, 209, 0.0)');
  fgWaterGrad.addColorStop(0.45, 'rgba(213, 224, 209, 0.42)');
  fgWaterGrad.addColorStop(1.0, 'rgba(213, 224, 209, 1.0)');
  ctx.fillStyle = fgWaterGrad;
  ctx.fillRect(0, fgFloodTopY, size, size - fgFloodTopY);

  const strokeRivers = (widthAdd, style, widthMult = 1.0) => {
    ctx.strokeStyle = style;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    riverPaths.forEach((rp) => {
      for (let i = 0; i < rp.samples.length - 1; i += 1) {
        const a = rp.samples[i];
        const b = rp.samples[i + 1];
        const [ax, ay] = toPx(a.x, a.z);
        const [bx, by] = toPx(b.x, b.z);
        ctx.lineWidth = Math.max(2, (a.halfW * 2 * widthMult + widthAdd) * scaleW);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    });
  };

  for (let i = 0; i < 240; i += 1) {
    const sx = (Math.sin(i * 19.3) * 0.5 + 0.5) * 180 - 90;
    const sz = 10 - (Math.cos(i * 31.7) * 0.5 + 0.5) * 105;
    if (getMinRiverClearance(riverPaths, sx, sz) < 0.2) continue;
    const [px, py] = toPx(sx, sz);
    const rad = (1.6 + (i % 5) * 0.7) * scaleW;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(54, 72, 46, 0.22)' : 'rgba(116, 134, 98, 0.16)';
    ctx.beginPath();
    ctx.ellipse(px, py, rad * 1.4, rad * 0.9, (i % 6) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (typeof drawVillageClearing === 'function') {
    drawVillageClearing(ctx, toPx, scaleW);
  }

  riverPaths.forEach((rp, chIdx) => {
    for (let i = 3; i < rp.samples.length - 3; i += 2) {
      const s = rp.samples[i];
      const side = ((i + chIdx) % 2 === 0 ? 1 : -1) * (s.halfW + 0.15 + ((i * 7) % 4) * 0.28);
      const [px, py] = toPx(s.x + side, s.z);
      const r = (0.85 + ((i * 11 + chIdx * 5) % 4) * 0.42) * scaleW;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(138, 152, 125, 0.32)' : 'rgba(184, 195, 175, 0.38)';
      ctx.beginPath();
      ctx.ellipse(px, py, r * 1.6, r * 0.85, ((i + chIdx) % 6) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  strokeRivers(0.0, '#D5E0D1');

  ctx.save();
  ctx.filter = 'blur(22px)';
  strokeRivers(1.6, 'rgba(68, 86, 62, 0.18)');
  ctx.filter = 'blur(16px)';
  strokeRivers(-0.6, '#D5E0D1');

  ctx.filter = 'blur(14px)';
  strokeRivers(-1.2, 'rgba(202, 217, 200, 0.52)', 0.72);
  ctx.restore();

  const drawSandbarPatch = (cx, cz, rx, rz) => {
    const [px, py] = toPx(cx, cz);
    ctx.beginPath();
    ctx.ellipse(px, py, rx * scaleW, rz * scaleW, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(245, 241, 232, 0.88)';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#D8CEB8';
    ctx.fill();
  };
  drawSandbarPatch(4.3, 25.1, 3.1, 1.65);
  drawSandbarPatch(-5.4, 25.6, 2.4, 1.35);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createContactRingTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  const aoGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 92);
  aoGrad.addColorStop(0.0, 'rgba(25, 27, 25, 0.32)');
  aoGrad.addColorStop(0.55, 'rgba(25, 27, 25, 0.14)');
  aoGrad.addColorStop(1.0, 'rgba(25, 27, 25, 0.0)');
  ctx.fillStyle = aoGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(25, 27, 25, 0.12)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 108, 108, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(245, 241, 232, 0.92)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 108, 108, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(245, 241, 232, 0.68)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 82, 82, 0, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNuaMountainLayerTexture(layer = 'far') {
  const w = 2048;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const drawPoly = (pts, fill) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  const drawSoftLayer = (pts, topColor, bottomColor) => {
    const grad = ctx.createLinearGradient(0, 120, 0, h);
    grad.addColorStop(0.0, topColor);
    grad.addColorStop(0.75, bottomColor);
    grad.addColorStop(1.0, '#E7ECE3');
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  };

  if (layer === 'far') {
    drawSoftLayer(
      [
        [60, h], [310, 410], [560, 345], [800, 390],
        [1030, 260], [1215, 148], [1375, 230], [1550, 320],
        [1740, 295], [1930, 385], [w, h],
      ],
      '#A6BAA1',
      '#D4DFD1'
    );
    drawPoly([[1215, 148], [1375, 230], [1265, 345], [1165, 295]], 'rgba(128, 148, 124, 0.34)');
    drawPoly([[1375, 230], [1550, 320], [1460, 455], [1265, 345]], 'rgba(136, 155, 132, 0.28)');
    drawPoly([[1215, 148], [1165, 295], [1030, 260]], 'rgba(225, 234, 222, 0.30)');
    drawPoly([[1030, 260], [1165, 295], [1060, 430], [880, 410]], 'rgba(218, 228, 215, 0.22)');
    drawPoly([[1265, 345], [1460, 455], [1390, h], [1145, h]], 'rgba(145, 164, 141, 0.22)');
    drawPoly([[560, 345], [800, 390], [670, 465], [470, 455]], 'rgba(142, 160, 138, 0.24)');
    drawPoly([[1740, 295], [1930, 385], [1810, 480], [1640, 430]], 'rgba(138, 156, 134, 0.24)');
  } else if (layer === 'mid') {
    drawSoftLayer(
      [
        [0, h], [0, 310], [190, 265], [380, 325], [560, 290], [740, 385],
        [910, 445], [1040, 475], [1190, 435], [1380, 365],
        [1560, 295], [1760, 255], [1940, 315], [w, 295], [w, h],
      ],
      '#9BB095',
      '#C5D2C0'
    );
    drawPoly([[190, 265], [380, 325], [310, 445], [140, 420]], 'rgba(122, 142, 117, 0.26)');
    drawPoly([[560, 290], [740, 385], [640, 475], [480, 420]], 'rgba(126, 146, 121, 0.22)');
    drawPoly([[1760, 255], [1940, 315], [1860, 455], [1670, 415]], 'rgba(118, 138, 113, 0.28)');
    drawPoly([[1560, 295], [1760, 255], [1670, 415]], 'rgba(215, 226, 212, 0.22)');
  } else {
    drawSoftLayer(
      [
        [0, h], [0, 390], [160, 360], [340, 405], [520, 380], [710, 435],
        [890, 485], [1035, 515], [1185, 480], [1380, 425],
        [1580, 375], [1780, 355], [1960, 390], [w, 375], [w, h],
      ],
      '#7E9272',
      '#A8B8A0'
    );
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildTerrainLayer({ scene, disposables, riverPaths, drawVillageClearing }) {
  const groundTex = createEstuaryGroundTexture(riverPaths, { drawVillageClearing });
  const groundGeom = new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE);
  groundGeom.rotateX(-Math.PI / 2);
  const waterShaderUniforms = { uTime: { value: 0 } };
  const groundMat = new THREE.MeshBasicMaterial({ map: groundTex });
  groundMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterShaderUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWaterWorldPos;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvWaterWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         varying vec3 vWaterWorldPos;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float isWater = smoothstep(-0.008, 0.018, diffuseColor.g - diffuseColor.r);
         float w1 = sin(vWaterWorldPos.z * 0.85 - uTime * 1.15 + sin(vWaterWorldPos.x * 0.35 + uTime * 0.4) * 1.4);
         float w2 = sin(vWaterWorldPos.z * 1.9 - uTime * 1.65 - vWaterWorldPos.x * 0.45);
         float crest = smoothstep(0.55, 0.92, w1 * 0.65 + w2 * 0.35);
         float trough = smoothstep(0.5, 0.95, -w1 * 0.7 + w2 * 0.3);
         vec3 shimmerColor = diffuseColor.rgb + vec3(0.045, 0.042, 0.032) * crest - vec3(0.022, 0.018, 0.016) * trough;
         diffuseColor.rgb = mix(diffuseColor.rgb, shimmerColor, isWater);`
      );
  };
  const groundMesh = new THREE.Mesh(groundGeom, groundMat);
  groundMesh.position.set(0, 0, GROUND_CENTER_Z);
  groundMesh.renderOrder = -10;
  scene.add(groundMesh);
  disposables.push(() => {
    groundGeom.dispose();
    groundMat.dispose();
    groundTex.dispose();
  });

  const ringTex = createContactRingTexture();
  disposables.push(() => ringTex.dispose());

  const mtnLayers = [
    { kind: 'near', w: 220, h: 17, y: -0.4, z: -96, order: -9, opacity: 0.85 },
    { kind: 'mid', w: 260, h: 28, y: -0.6, z: -116, order: -11, opacity: 0.82 },
    { kind: 'far', w: 300, h: 44, y: -0.8, z: -136, order: -12, opacity: 0.93 },
  ];
  const mtnEntries = mtnLayers.map((ml) => {
    const mTex = createNuaMountainLayerTexture(ml.kind);
    const mGeom = new THREE.PlaneGeometry(ml.w, ml.h);
    mGeom.translate(0, ml.h * 0.48, 0);
    const mMat = new THREE.MeshBasicMaterial({
      map: mTex,
      transparent: true,
      opacity: ml.opacity,
      depthWrite: false,
    });
    const mMesh = new THREE.Mesh(mGeom, mMat);
    mMesh.position.set(0, ml.y, ml.z);
    mMesh.renderOrder = ml.order;
    scene.add(mMesh);
    disposables.push(() => {
      mGeom.dispose();
      mMat.dispose();
      mTex.dispose();
    });
    return { mesh: mMesh, mat: mMat, baseOpacity: ml.opacity };
  });

  const mistCanvas = document.createElement('canvas');
  mistCanvas.width = 512;
  mistCanvas.height = 128;
  const mCtx = mistCanvas.getContext('2d');
  const mGrad = mCtx.createLinearGradient(0, 0, 0, 128);
  mGrad.addColorStop(0.0, 'rgba(245, 241, 232, 0.0)');
  mGrad.addColorStop(0.45, 'rgba(245, 241, 232, 0.65)');
  mGrad.addColorStop(0.75, 'rgba(245, 241, 232, 0.38)');
  mGrad.addColorStop(1.0, 'rgba(245, 241, 232, 0.0)');
  mCtx.fillStyle = mGrad;
  mCtx.fillRect(0, 0, 512, 128);
  const mistTex = new THREE.CanvasTexture(mistCanvas);
  mistTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(() => mistTex.dispose());

  const mistEntries = [
    { w: 170, h: 7.5, y: 2.8, z: -62, op: 0.30 },
    { w: 200, h: 10.5, y: 3.6, z: -76, op: 0.42 },
    { w: 240, h: 14.0, y: 4.6, z: -94, op: 0.54 },
  ].map((mb) => {
    const g = new THREE.PlaneGeometry(mb.w, mb.h);
    const m = new THREE.MeshBasicMaterial({
      map: mistTex,
      transparent: true,
      opacity: mb.op,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(0, mb.y, mb.z);
    mesh.renderOrder = Math.round((mb.z + 200) * 10);
    scene.add(mesh);
    disposables.push(() => {
      g.dispose();
      m.dispose();
    });
    return { mesh, mat: m, baseOpacity: mb.op };
  });

  const addRaisedSandbar = (x, z, rx, rz, h = 0.28) => {
    const sg = new THREE.CylinderGeometry(1, 1.24, h, 9, 1);
    const sm = new THREE.MeshLambertMaterial({
      color: 0xd8ceb8,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(sg, sm);
    mesh.scale.set(rx, 1, rz);
    mesh.position.set(x, h * 0.48, z);
    scene.add(mesh);

    const fg = new THREE.RingGeometry(1.18, 1.32, 12);
    fg.rotateX(-Math.PI / 2);
    const fm = new THREE.MeshBasicMaterial({
      color: 0xf5f1e8,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const rim = new THREE.Mesh(fg, fm);
    rim.scale.set(rx, 1, rz);
    rim.position.set(x, 0.018, z);
    rim.renderOrder = -2;
    scene.add(rim);

    disposables.push(() => {
      sg.dispose();
      sm.dispose();
      fg.dispose();
      fm.dispose();
    });
    return mesh;
  };

  addRaisedSandbar(4.1, 25.1, 2.75, 1.45, 0.28);
  addRaisedSandbar(-5.2, 25.6, 2.1, 1.15, 0.24);

  const setMountainOpacity = (mult) => {
    for (let i = 0; i < mtnEntries.length; i += 1) {
      const e = mtnEntries[i];
      e.mat.opacity = e.baseOpacity * mult;
      e.mesh.visible = mult > 0.01;
    }
    for (let i = 0; i < mistEntries.length; i += 1) {
      const e = mistEntries[i];
      e.mat.opacity = e.baseOpacity * mult;
      e.mesh.visible = mult > 0.01;
    }
  };

  return { waterShaderUniforms, ringTex, setMountainOpacity };
}
