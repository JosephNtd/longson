import { memo, useEffect, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const SHOW_DEV_TAGS = false;

// Desktop dựng cảnh cho màn ngang với góc nhìn dọc 42°. Màn dọc (điện thoại) mà giữ 42° thì
// góc ngang chỉ còn ~20°, nên nới góc dọc cho góc ngang đạt ~38° (tối đa 72°) và lùi camera
// ra xa điểm nhìn theo tỷ lệ màn (tối đa 45% quãng camera → điểm nhìn).
const BASE_FOV = 42;
const PORTRAIT_H_FOV = 38;
const fovForAspect = (aspect) => {
  if (!(aspect > 0) || aspect >= 1) return BASE_FOV;
  const halfH = THREE.MathUtils.degToRad(PORTRAIT_H_FOV / 2);
  const v = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(halfH) / aspect));
  return Math.min(72, Math.max(BASE_FOV, v));
};
const dollyForAspect = (aspect) => (!(aspect > 0) || aspect >= 1 ? 0 : Math.min(0.45, (1 - aspect) * 0.6));

function createDevTag(label, yOffset) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(156, 66, 43, 0.92)';
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 48, 24);
  ctx.fill();

  ctx.strokeStyle = '#FDFBF7';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#FDFBF7';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.25, 0.32, 1);
  sprite.position.set(0, yOffset, 0.25);
  sprite.renderOrder = 999;

  return {
    sprite,
    dispose() {
      mat.dispose();
      tex.dispose();
    },
  };
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function createCutout(
  loader,
  url,
  height,
  { flipX = false, alphaTest = 0.06, softBlend = false, windSway = false, windAmp = 0.14, windSpeed = 1.35, windPhase = 0 } = {}
) {
  const group = new THREE.Group();
  const ySegments = windSway ? 14 : 1;
  const geom = new THREE.PlaneGeometry(height, height, 1, ySegments);
  geom.translate(0, height / 2, 0);

  const tex = loader.load(url, (loaded) => {
    const img = loaded.image;
    if (img && img.width && img.height) {
      const aspect = img.width / img.height;
      mesh.scale.x = flipX ? -aspect : aspect;
    }
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: softBlend ? 0 : alphaTest,
    depthWrite: !softBlend,
    opacity: softBlend ? 0.78 : 1,
    side: THREE.DoubleSide,
  });

  let windUniforms = null;
  if (windSway) {
    windUniforms = {
      uTime: { value: 0 },
      uWindAmp: { value: windAmp },
      uWindSpeed: { value: windSpeed },
      uWindPhase: { value: windPhase },
    };
  }

  mat.onBeforeCompile = (shader) => {
    if (windUniforms) {
      shader.uniforms.uTime = windUniforms.uTime;
      shader.uniforms.uWindAmp = windUniforms.uWindAmp;
      shader.uniforms.uWindSpeed = windUniforms.uWindSpeed;
      shader.uniforms.uWindPhase = windUniforms.uWindPhase;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uTime;
           uniform float uWindAmp;
           uniform float uWindSpeed;
           uniform float uWindPhase;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float foliageMask = smoothstep(0.36, 0.96, uv.y);
           float gust = sin(uTime * uWindSpeed + uWindPhase + uv.y * 3.2) * 0.7
                      + sin(uTime * (uWindSpeed * 1.9) + uWindPhase * 1.7 + uv.y * 5.0) * 0.3;
           transformed.x += gust * uWindAmp * foliageMask * foliageMask;
           transformed.y -= abs(gust) * uWindAmp * 0.08 * foliageMask;`
        );
    }

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
       float edgeZone = 1.0 - smoothstep(0.45, 0.94, diffuseColor.a);
       if (edgeZone > 0.01) {
         float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
         float maxC = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
         float minC = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
         float sat = maxC - minC;
         float whiteHalo = smoothstep(0.60, 0.88, luma) * (1.0 - smoothstep(0.05, 0.22, sat)) * edgeZone;
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.27, 0.24), whiteHalo * 0.65);
         diffuseColor.a *= (1.0 - whiteHalo * 0.86);
       }`
    );
  };
  mat.customProgramCacheKey = () => (windSway ? 'cutout-wind-defringe-v1' : 'cutout-defringe-v1');

  const mesh = new THREE.Mesh(geom, mat);
  if (flipX) mesh.scale.x = -1;
  group.add(mesh);

  return { group, mesh, mat, geom, tex, windUniforms };
}

function createWaterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0, '#D4E2DF');
  baseGrad.addColorStop(0.5, '#C3D7D4');
  baseGrad.addColorStop(1, '#CFE0DD');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  const washes = [
    [120, 90, 180, 42, 0.22],
    [360, 170, 210, 48, 0.2],
    [220, 290, 230, 52, 0.24],
    [90, 410, 190, 44, 0.2],
    [390, 440, 175, 40, 0.22],
  ];
  washes.forEach(([cx, cy, rx, ry, alpha]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
    g.addColorStop(0, `rgba(67, 133, 138, ${alpha})`);
    g.addColorStop(1, 'rgba(67, 133, 138, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  ctx.lineCap = 'round';
  for (let i = 0; i < 48; i += 1) {
    const x = (i * 73) % 460;
    const y = (i * 37) % 500;
    const len = 34 + (i % 5) * 26;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(46, 102, 108, 0.36)' : 'rgba(58, 53, 47, 0.16)';
    ctx.lineWidth = i % 4 === 0 ? 2.0 : 1.25;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y + (i % 2 === 0 ? 2.5 : -2.5), x + len, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 6);
  return tex;
}

function createDistantShorelineTexture(seed = 1, tint = 'rgba(84, 108, 98, 0.55)', reflectionTint = 'rgba(67, 133, 138, 0.22)') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const waterY = 172;
  const rand = (i) => {
    const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  const segments = [
    { x0: 40, x1: 270, peak: 52 },
    { x0: 250, x1: 520, peak: 68 },
    { x0: 540, x1: 790, peak: 44 },
    { x0: 780, x1: 985, peak: 60 },
  ];

  segments.forEach((seg, sIdx) => {
    const span = seg.x1 - seg.x0;
    const steps = 28;
    const pts = [];
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const x = seg.x0 + t * span;
      const arch = Math.sin(t * Math.PI);
      const canopy = (0.55 + 0.45 * rand(sIdx * 40 + i)) * seg.peak * Math.pow(arch, 0.72);
      pts.push([x, waterY - canopy]);
    }

    const grad = ctx.createLinearGradient(0, waterY - seg.peak, 0, waterY + 4);
    grad.addColorStop(0, tint);
    grad.addColorStop(0.75, tint);
    grad.addColorStop(1, 'rgba(245, 241, 232, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(seg.x0, waterY);
    pts.forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.lineTo(seg.x1, waterY);
    ctx.closePath();
    ctx.fill();

    const refGrad = ctx.createLinearGradient(0, waterY, 0, waterY + seg.peak * 0.62);
    refGrad.addColorStop(0, reflectionTint);
    refGrad.addColorStop(1, 'rgba(245, 241, 232, 0)');
    ctx.fillStyle = refGrad;
    ctx.beginPath();
    ctx.moveTo(seg.x0, waterY);
    pts.forEach(([px, py]) => ctx.lineTo(px, waterY + (waterY - py) * 0.48));
    ctx.lineTo(seg.x1, waterY);
    ctx.closePath();
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBoatWakeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  const g = ctx.createRadialGradient(128, 48, 8, 128, 48, 108);
  g.addColorStop(0, 'rgba(58, 78, 76, 0.28)');
  g.addColorStop(0.55, 'rgba(67, 133, 138, 0.14)');
  g.addColorStop(1, 'rgba(67, 133, 138, 0)');
  ctx.fillStyle = g;
  ctx.save();
  ctx.translate(128, 48);
  ctx.scale(1, 0.32);
  ctx.beginPath();
  ctx.arc(0, 0, 108, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(255, 252, 245, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(24, 52);
  ctx.quadraticCurveTo(128, 66, 232, 50);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(67, 133, 138, 0.32)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(42, 60);
  ctx.quadraticCurveTo(128, 74, 214, 58);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMistCloudTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const puffs = [
    [120, 76, 120, 38, 0.42],
    [256, 70, 170, 44, 0.5],
    [390, 78, 120, 36, 0.4],
  ];
  puffs.forEach(([cx, cy, rx, ry, alpha]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const grad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
    grad.addColorStop(0, `rgba(222, 232, 229, ${alpha})`);
    grad.addColorStop(0.6, `rgba(232, 236, 231, ${alpha * 0.55})`);
    grad.addColorStop(1, 'rgba(232, 236, 231, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBird() {
  const bird = new THREE.Group();
  const wingMat = new THREE.MeshBasicMaterial({
    color: 0x3a352f,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
  });

  const leftGeom = new THREE.BufferGeometry();
  leftGeom.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([0, 0, 0, -0.32, 0.06, -0.05, -0.14, 0, 0.1]), 3)
  );
  const rightGeom = new THREE.BufferGeometry();
  rightGeom.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0.32, 0.06, -0.05, 0.14, 0, 0.1]), 3)
  );

  const leftWing = new THREE.Mesh(leftGeom, wingMat);
  const rightWing = new THREE.Mesh(rightGeom, wingMat);
  bird.add(leftWing, rightWing);

  return {
    group: bird,
    leftWing,
    rightWing,
    dispose() {
      leftGeom.dispose();
      rightGeom.dispose();
      wingMat.dispose();
    },
  };
}

const FormationDiorama3D = memo(function FormationDiorama3D({
  stageRef,
  beats,
  onBeatChange,
}) {
  const canvasWrapRef = useRef(null);

  useEffect(() => {
    const stageEl = stageRef.current;
    const wrapEl = canvasWrapRef.current;
    if (!stageEl || !wrapEl) return undefined;

    // Mobile cũng dựng cảnh 3D (trước đây chỉ desktop >960px). Giảm chuyển động thì
    // FormationDiorama hiện danh sách FormationMobileStory thay cho cảnh (CSS).
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;
    const isDesktop = window.matchMedia('(min-width: 961px)').matches;

    const width = wrapEl.clientWidth || window.innerWidth;
    const height = wrapEl.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const paperColor = new THREE.Color(0xf5f1e8);
    scene.background = paperColor;
    scene.fog = new THREE.FogExp2(0xf5f1e8, 0.025);

    const camera = new THREE.PerspectiveCamera(fovForAspect(width / height), width / height, 0.2, 180);
    let dolly = dollyForAspect(width / height);
    const dollyVec = new THREE.Vector3();

    const dpr = window.devicePixelRatio || 1;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: isDesktop || dpr < 2,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      // Máy không có WebGL: hiện bản đọc thẳng (FormationMobileStory) thay cho cảnh.
      stageEl.closest('.fd-section')?.classList.add('is-no-webgl');
      return undefined;
    }
    renderer.setPixelRatio(Math.min(dpr, isDesktop ? 2 : 1.75));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    wrapEl.innerHTML = '';
    wrapEl.appendChild(renderer.domElement);

    const loader = new THREE.TextureLoader();
    const disposables = [];

    const waterTex = createWaterTexture();
    const waterGeom = new THREE.PlaneGeometry(280, 220);
    waterGeom.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshBasicMaterial({
      map: waterTex,
      transparent: false,
      depthWrite: true,
    });
    const waterMesh = new THREE.Mesh(waterGeom, waterMat);
    waterMesh.position.set(8, 0, 22);
    waterMesh.renderOrder = -10;
    scene.add(waterMesh);
    disposables.push(() => {
      waterGeom.dispose();
      waterMat.dispose();
      waterTex.dispose();
    });

    const shimmerBands = [];
    for (let i = 0; i < 14; i += 1) {
      const sGeom = new THREE.PlaneGeometry(4 + (i % 4) * 2.4, 0.045);
      sGeom.rotateX(-Math.PI / 2);
      const sMat = new THREE.MeshBasicMaterial({
        color: 0x43858a,
        transparent: true,
        opacity: 0.14,
      });
      const sMesh = new THREE.Mesh(sGeom, sMat);
      sMesh.position.set(-14 + i * 3.1, 0.015, 7 + (i % 5) * 3.2);
      scene.add(sMesh);
      shimmerBands.push({ mesh: sMesh, baseX: sMesh.position.x, phase: i * 0.9 });
      disposables.push(() => {
        sGeom.dispose();
        sMat.dispose();
      });
    }

    let propCounter = 0;
    const addProp = (url, h, pos, opts = {}) => {
      propCounter += 1;
      const numStr = String(propCounter).padStart(2, '0');
      const item = createCutout(loader, `/images/diorama/${url}`, h, opts);
      item.group.position.set(pos[0], pos[1], pos[2]);
      if (opts.rotY) item.group.rotation.y = opts.rotY;
      let tagObj = null;
      if (SHOW_DEV_TAGS) {
        const tagText = opts.tag ? `#${numStr} ${opts.tag}` : `#${numStr}`;
        tagObj = createDevTag(tagText, h + 0.32);
        item.group.add(tagObj.sprite);
        disposables.push(() => tagObj.dispose());
      }
      const parentObj = opts.parent || scene;
      parentObj.add(item.group);
      disposables.push(() => {
        item.geom.dispose();
        item.mat.dispose();
        item.tex.dispose();
      });
      return { ...item, tagSprite: tagObj?.sprite || null };
    };

    const eraFadeProps = [];
    const registerEraFade = (prop, fadeStart, fadeEnd) => {
      eraFadeProps.push({ prop, fadeStart, fadeEnd });
    };

    addProp('nui-nua-ridge.webp', 13.5, [-11, -1.6, -18], { softBlend: true, tag: 'Núi 1' });
    addProp('nui-nua-ridge.webp', 14.8, [9, -1.6, -19.5], { flipX: true, softBlend: true, tag: 'Núi 2' });
    addProp('nui-nua-ridge.webp', 13.8, [29, -1.6, -21], { softBlend: true, tag: 'Núi 3' });

    const shoreTexFar = createDistantShorelineTexture(1, 'rgba(96, 114, 104, 0.44)', 'rgba(67, 133, 138, 0.16)');
    const shoreTexMid = createDistantShorelineTexture(2, 'rgba(78, 102, 92, 0.52)', 'rgba(67, 133, 138, 0.22)');

    const shoreLayers = [
      { tex: shoreTexFar, w: 68, h: 4.8, pos: [4, 0.45, -10.5] },
      { tex: shoreTexMid, w: 58, h: 3.4, pos: [6, 0.22, -2.8] },
    ];
    shoreLayers.forEach(({ tex, w, h, pos }) => {
      const sGeom = new THREE.PlaneGeometry(w, h);
      const sMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      });
      const sMesh = new THREE.Mesh(sGeom, sMat);
      sMesh.position.set(pos[0], pos[1], pos[2]);
      sMesh.renderOrder = 1;
      scene.add(sMesh);
      disposables.push(() => {
        sGeom.dispose();
        sMat.dispose();
      });
    });
    disposables.push(() => {
      shoreTexFar.dispose();
      shoreTexMid.dispose();
    });

    const mistTex = createMistCloudTexture();
    const mistPlanes = [];
    const mistPlacements = [
      [-14.5, 0.14, 9.1, 6.4, 0.85, 0.18, 0.55],
      [-7.3, 0.14, 8.0, 5.8, 0.8, 0.15, 0.52],
      [14.2, 0.14, 14.9, 10.0, 0.85, 0.12, 0.45],
      [1.6, 0.16, 25.6, 8.5, 0.9, 0.12, 0.5],
      [15.0, 0.16, 25.6, 8.5, 0.9, -0.12, 0.5],
      [-3.0, 0.18, 34.2, 11.5, 1.0, 0.14, 0.52],
      [19.6, 0.18, 34.4, 11.5, 1.0, -0.14, 0.52],
    ];
    mistPlacements.forEach(([mx, my, mz, mw, mh, speed, opacity], idx) => {
      const mGeom = new THREE.PlaneGeometry(mw, mh);
      const mMat = new THREE.MeshBasicMaterial({
        map: mistTex,
        transparent: true,
        depthWrite: false,
        opacity,
      });
      const mMesh = new THREE.Mesh(mGeom, mMat);
      mMesh.position.set(mx, my, mz);
      scene.add(mMesh);
      mistPlanes.push({ mesh: mMesh, baseX: mx, speed, phase: idx * 1.3 });
      disposables.push(() => {
        mGeom.dispose();
        mMat.dispose();
      });
    });
    disposables.push(() => mistTex.dispose());

    const windUniformList = [];
    const registerWind = (prop) => {
      if (prop.windUniforms) windUniformList.push(prop.windUniforms);
    };

    const beat1Props = [
      addProp('mud-islet.webp', 1.25, [-14.6, -0.1, 8.8], { tag: 'Ụ đất 1', alphaTest: 0.02 }),
      addProp('mud-islet.webp', 1.15, [-7.4, -0.1, 7.6], { flipX: true, tag: 'Ụ đất 2', alphaTest: 0.02 }),
    ];
    const d1 = addProp('mangrove-tree.webp', 3.35, [-15.0, 0.12, 8.6], {
      tag: 'Đước 1',
      windSway: true,
      windAmp: 0.12,
      windSpeed: 1.25,
      windPhase: 0.2,
    });
    const d2 = addProp('mangrove-bush-wide.webp', 2.65, [-11.2, 0.05, 4.8], {
      tag: 'Lùm đước',
      alphaTest: 0.04,
      windSway: true,
      windAmp: 0.09,
      windSpeed: 1.4,
      windPhase: 1.4,
    });
    const stump = addProp('driftwood-stump.webp', 0.92, [-12.7, 0.02, 9.05], { tag: 'Gốc cây', alphaTest: 0.02 });
    const egret = addProp('egret-bush.webp', 2.25, [-7.2, 0.1, 7.8], {
      tag: 'Bụi cò',
      windSway: true,
      windAmp: 0.05,
      windSpeed: 1.1,
      windPhase: 2.2,
    });
    const d3 = addProp('mangrove-tree.webp', 2.8, [-5.2, 0.05, 4.4], {
      tag: 'Đước 3',
      windSway: true,
      windAmp: 0.1,
      windSpeed: 1.3,
      windPhase: 3.1,
    });
    const lau1 = addProp('reeds-tuft.webp', 1.7, [-16.2, -0.1, 12.2], {
      tag: 'Lau 1',
      windSway: true,
      windAmp: 0.15,
      windSpeed: 1.8,
      windPhase: 0.6,
    });

    [d1, d2, egret, d3, lau1].forEach(registerWind);
    [...beat1Props, d1, d2, stump, egret, d3, lau1].forEach((pItem) => registerEraFade(pItem, 0.42, 0.55));

    const fishProp = createCutout(loader, '/images/diorama/leaping-fish.webp', 0.44);
    if (SHOW_DEV_TAGS) {
      const fishTag = createDevTag('#F Cá nhảy', 1.15);
      fishProp.group.add(fishTag.sprite);
      disposables.push(() => fishTag.dispose());
    }
    scene.add(fishProp.group);
    disposables.push(() => {
      fishProp.geom.dispose();
      fishProp.mat.dispose();
      fishProp.tex.dispose();
    });

    const rippleGeom = new THREE.RingGeometry(0.18, 0.28, 32);
    rippleGeom.rotateX(-Math.PI / 2);
    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0x43858a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const rippleMesh = new THREE.Mesh(rippleGeom, rippleMat);
    rippleMesh.position.set(-10.1, 0.03, 10.4);
    scene.add(rippleMesh);
    disposables.push(() => {
      rippleGeom.dispose();
      rippleMat.dispose();
    });

    const birds = [];
    for (let i = 0; i < 7; i += 1) {
      const b = createBird();
      b.group.position.set(-16 + i * 1.4, 4.4 + (i % 3) * 0.65, 4.5 - (i % 2) * 1.8);
      scene.add(b.group);
      birds.push({ ...b, speed: 0.75 + (i % 3) * 0.18, phase: i * 1.1, baseY: b.group.position.y });
      disposables.push(() => b.dispose());
    }

    const nipa1 = addProp('nipa-palm.webp', 2.8, [-4.5, -0.05, 9.5], {
      tag: 'Dừa nước cao',
      windSway: true,
      windAmp: 0.12,
      windSpeed: 1.35,
      windPhase: 0.4,
    });
    const palm1 = addProp('palm-mound.webp', 3.1, [-4.0, -0.05, 10.8], {
      tag: 'Dừa nước 1',
      alphaTest: 0.02,
      windSway: true,
      windAmp: 0.12,
      windSpeed: 1.3,
      windPhase: 0.9,
    });
    const ud3 = addProp('mud-islet.webp', 1.35, [-0.8, -0.1, 9.1], { tag: 'Ụ đất 3', alphaTest: 0.02 });
    const pier = addProp('pier-people.webp', 3.05, [-0.5, 0.1, 9.25], { tag: 'Bến chia tay' });
    const dock = addProp('mooring-dock.webp', 1.6, [1.85, 0.0, 9.85], { tag: 'Cọc lưới', alphaTest: 0.02 });
    registerWind(nipa1);
    registerWind(palm1);

    const bobbingBoats = [];
    const wakeTex = createBoatWakeTexture();
    disposables.push(() => wakeTex.dispose());

    const attachBoatWake = (boatProp, wakeW, wakeD) => {
      const wGeom = new THREE.PlaneGeometry(wakeW, wakeD);
      wGeom.rotateX(-Math.PI / 2);
      const wMat = new THREE.MeshBasicMaterial({
        map: wakeTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.9,
      });
      const wMesh = new THREE.Mesh(wGeom, wMat);
      wMesh.position.set(-0.35, 0.03, 0.12);
      wMesh.renderOrder = 2;
      boatProp.group.add(wMesh);
      disposables.push(() => {
        wGeom.dispose();
        wMat.dispose();
      });
      return { mesh: wMesh, mat: wMat };
    };

    const gheBau = addProp('ghe-bau.webp', 2.4, [4.6, 0.02, 9.8], { tag: 'Ghe bầu' });
    const sampan = addProp('sampan-boat.webp', 1.8, [8.2, 0.02, 8.4], { flipX: true, tag: 'Xuồng' });
    const gheWake = attachBoatWake(gheBau, 5.4, 1.8);
    const sampanWake = attachBoatWake(sampan, 4.2, 1.45);
    bobbingBoats.push(
      { group: gheBau.group, wake: gheWake, baseY: 0.02, baseX: 4.6, sailDist: 7.4, ampY: 0.055, ampRot: 0.024, speed: 1.45, phase: 0 },
      { group: sampan.group, wake: sampanWake, baseY: 0.02, baseX: 8.2, sailDist: 8.2, ampY: 0.05, ampRot: 0.028, speed: 1.7, phase: 1.7 }
    );

    [nipa1, palm1, ud3, pier, dock, gheBau, sampan].forEach((pItem) => registerEraFade(pItem, 0.43, 0.56));

    const riseProps = [];
    const registerRise = (prop, startP, endP, baseY = 0) => {
      prop.group.scale.y = 0.001;
      prop.group.visible = false;
      riseProps.push({ prop, group: prop.group, startP, endP, baseY });
    };

    const transPalmL = addProp('nipa-palm.webp', 2.45, [7.8, -0.05, 16.2], {
      windSway: true,
      windAmp: 0.11,
      windSpeed: 1.3,
      windPhase: 0.5,
    });
    const transBushR = addProp('mangrove-bush-wide.webp', 2.15, [17.4, 0.0, 16.0], {
      flipX: true,
      windSway: true,
      windAmp: 0.09,
      windSpeed: 1.25,
      windPhase: 1.8,
    });
    const transStump = addProp('driftwood-stump.webp', 0.95, [8.8, -0.02, 16.6], { alphaTest: 0.02 });
    const transReedsR = addProp('reeds-tuft.webp', 1.45, [16.5, -0.08, 16.7], {
      flipX: true,
      windSway: true,
      windAmp: 0.13,
      windSpeed: 1.5,
      windPhase: 2.3,
    });

    registerRise(transPalmL, 0.43, 0.49, -0.05);
    registerRise(transBushR, 0.43, 0.49, 0.0);
    registerRise(transStump, 0.44, 0.50, -0.02);
    registerRise(transReedsR, 0.44, 0.50, -0.08);
    [transPalmL, transBushR, transReedsR].forEach(registerWind);
    [transPalmL, transBushR, transStump, transReedsR].forEach((pItem) => registerEraFade(pItem, 0.64, 0.72));

    const nenGiua = addProp('mud-islet.webp', 2.65, [14.2, -0.22, 14.3], { alphaTest: 0.02 });
    const nenTrai = addProp('mud-islet.webp', 1.85, [10.1, -0.2, 15.2], { alphaTest: 0.02 });
    const nenPhai = addProp('mud-islet.webp', 1.8, [18.2, -0.2, 15.6], { flipX: true, alphaTest: 0.02 });
    const nenBuilders = addProp('mud-islet.webp', 1.5, [14.2, -0.18, 16.1], { alphaTest: 0.02 });

    registerRise(nenGiua, 0.44, 0.49, -0.22);
    registerRise(nenTrai, 0.44, 0.49, -0.2);
    registerRise(nenPhai, 0.44, 0.49, -0.2);
    registerRise(nenBuilders, 0.44, 0.49, -0.18);
    registerEraFade(nenBuilders, 0.64, 0.72);

    const builders = addProp('villagers-building.webp', 2.45, [14.2, 0.1, 16.2]);
    builders.group.scale.y = 0.001;
    builders.group.visible = false;

    const cottageLeft = addProp('stilt-cottage.webp', 2.05, [10.1, 0.06, 15.6], { flipX: true });
    const cottageRight = addProp('stilt-cottage.webp', 2.2, [18.2, 0.08, 15.8]);
    const nhaLon = addProp('nha-lon-complex.webp', 4.6, [14.2, 0.22, 14.45]);

    const bambooL = addProp('bamboo-cluster.webp', 4.0, [9.7, 0.12, 14.0], {
      windSway: true,
      windAmp: 0.14,
      windSpeed: 1.45,
      windPhase: 0.4,
    });
    const bambooR = addProp('bamboo-cluster.webp', 3.85, [18.6, 0.12, 14.6], {
      flipX: true,
      windSway: true,
      windAmp: 0.13,
      windSpeed: 1.35,
      windPhase: 2.0,
    });

    registerRise(cottageLeft, 0.54, 0.60, 0.06);
    registerRise(cottageRight, 0.55, 0.60, 0.08);
    registerRise(nhaLon, 0.55, 0.62, 0.22);
    registerRise(bambooL, 0.56, 0.63, 0.12);
    registerRise(bambooR, 0.57, 0.63, 0.12);
    registerWind(bambooL);
    registerWind(bambooR);
    registerEraFade(cottageLeft, 0.66, 0.74);

    registerRise(addProp('mangrove-bush-wide.webp', 3.0, [-6.6, -0.1, 25.7], { alphaTest: 0.03 }), 0.65, 0.72, -0.1);
    registerRise(addProp('palm-mound.webp', 3.1, [-3.4, -0.18, 25.55], { alphaTest: 0.02 }), 0.65, 0.72, -0.18);
    registerRise(addProp('bank-left.webp', 4.25, [0.9, -0.25, 25.4], { alphaTest: 0.02 }), 0.65, 0.72, -0.25);

    registerRise(addProp('bank-right.webp', 4.25, [15.7, -0.25, 25.4], { alphaTest: 0.02 }), 0.66, 0.73, -0.25);
    registerRise(addProp('palm-mound.webp', 3.1, [20.1, -0.18, 25.55], { flipX: true, alphaTest: 0.02 }), 0.66, 0.73, -0.18);
    registerRise(addProp('mangrove-bush-wide.webp', 3.0, [23.3, -0.1, 25.7], { flipX: true, alphaTest: 0.03 }), 0.66, 0.73, -0.1);

    const bridgeSpan = addProp('bridge-span.webp', 2.65, [8.3, -0.25, 25.0]);
    registerRise(bridgeSpan, 0.72, 0.81, -0.25);

    const bridgeRefGeom = new THREE.PlaneGeometry(11.6, 2.2);
    bridgeRefGeom.rotateX(-Math.PI / 2);
    const bridgeRefTex = loader.load('/images/diorama/bridge-span.webp');
    bridgeRefTex.colorSpace = THREE.SRGBColorSpace;
    const bridgeRefMat = new THREE.MeshBasicMaterial({
      map: bridgeRefTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    const bridgeRefMesh = new THREE.Mesh(bridgeRefGeom, bridgeRefMat);
    bridgeRefMesh.position.set(8.3, 0.025, 26.2);
    bridgeRefMesh.scale.z = -1;
    bridgeRefMesh.renderOrder = 1;
    scene.add(bridgeRefMesh);
    disposables.push(() => {
      bridgeRefGeom.dispose();
      bridgeRefMat.dispose();
      bridgeRefTex.dispose();
    });

    registerRise(addProp('mud-islet.webp', 2.6, [-1.0, -0.28, 30.6], { alphaTest: 0.02 }), 0.83, 0.91, -0.28);
    registerRise(addProp('mud-islet.webp', 2.6, [17.6, -0.28, 30.8], { flipX: true, alphaTest: 0.02 }), 0.85, 0.93, -0.28);
    registerRise(addProp('refinery-cluster.webp', 4.4, [-0.8, 0.06, 30.8], { alphaTest: 0.02 }), 0.84, 0.93, 0.06);
    registerRise(addProp('port-cranes.webp', 4.1, [17.4, 0.06, 31.0], { alphaTest: 0.02 }), 0.86, 0.95, 0.06);
    const lau2 = addProp('reeds-tuft.webp', 2.1, [-6.8, -0.15, 38.2], {
      windSway: true,
      windAmp: 0.14,
      windSpeed: 1.5,
      windPhase: 1.1,
    });
    const lau3 = addProp('reeds-tuft.webp', 2.0, [23.4, -0.15, 38.2], {
      flipX: true,
      windSway: true,
      windAmp: 0.13,
      windSpeed: 1.4,
      windPhase: 2.5,
    });
    registerRise(lau2, 0.86, 0.94, -0.15);
    registerRise(lau3, 0.86, 0.94, -0.15);
    registerWind(lau2);
    registerWind(lau3);

    const camPosCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-11.0, 2.75, 21.8), // 0.00: Tier 1A — Wide poetic view of Mangrove island & leaping fish
      new THREE.Vector3(1.2, 2.65, 21.4),   // 0.20: Tier 1B — Frame pier + boats together
      new THREE.Vector3(4.6, 2.6, 21.4),    // 0.36: Tier 1C — Camera lingers slowly while 2 boats row briskly rightward away from pier!
      new THREE.Vector3(14.2, 3.15, 29.8),  // 0.52: Tier 2A — THEN zoom out; boats fade into mist, timber frame rises
      new THREE.Vector3(14.2, 3.4, 31.2),   // 0.64: Tier 2B — Optimal wide showcase of Nhà Lớn & cottages
      new THREE.Vector3(8.3, 4.4, 40.5),    // 0.82: Tier 3  — Wide pull-back; extended shorelines & Cha Va Bridge rise
      new THREE.Vector3(8.3, 4.9, 48.0),    // 1.00: Tier 4  — Balanced wide panorama framing Refinery, Bridge, Nhà Lớn & Port
    ]);

    const camLookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-11.0, 1.65, 6.0),
      new THREE.Vector3(1.2, 1.6, 6.0),
      new THREE.Vector3(4.6, 1.5, 6.0),
      new THREE.Vector3(14.2, 1.85, 15.0),
      new THREE.Vector3(14.2, 2.05, 15.0),
      new THREE.Vector3(8.3, 1.85, 24.0),
      new THREE.Vector3(8.3, 1.9, 29.0),
    ]);

    const progressState = { current: 0, target: 0 };
    const lookTarget = new THREE.Vector3();
    let lastBeatIdx = -1;

    const updateSceneByProgress = (p) => {
      camPosCurve.getPointAt(p, camera.position);
      camLookCurve.getPointAt(p, lookTarget);
      lookTarget.x = camera.position.x;
      if (dolly > 0) {
        // Màn dọc: lùi camera ra xa điểm nhìn để khung hẹp vẫn thấy đủ cảnh.
        dollyVec.subVectors(camera.position, lookTarget).multiplyScalar(dolly);
        camera.position.add(dollyVec);
      }
      camera.lookAt(lookTarget);

      const modernity = smoothstep(0.08, 0.78, p);
      const sepiaVal = (0.36 * (1 - modernity)).toFixed(3);
      const satVal = (0.62 + 0.42 * modernity).toFixed(3);
      const contrastVal = (0.94 + 0.07 * modernity).toFixed(3);
      renderer.domElement.style.filter = `sepia(${sepiaVal}) saturate(${satVal}) contrast(${contrastVal})`;

      scene.fog.density = 0.03 - p * 0.013;

      const buildUp = smoothstep(0.46, 0.51, p);
      const buildDown = 1 - smoothstep(0.52, 0.56, p);
      const buildScale = buildUp * buildDown;
      builders.group.visible = buildScale > 0.015;
      builders.group.scale.y = Math.max(0.001, buildScale);
      builders.group.position.y = 0.12 - (1 - buildScale) * 0.6;
      builders.mat.opacity = Math.min(1, buildDown * 1.15);

      riseProps.forEach((rp) => {
        const t = smoothstep(rp.startP, rp.endP, p);
        rp.group.visible = t > 0.01;
        rp.group.scale.y = Math.max(0.001, t);
        rp.group.position.y = rp.baseY - (1 - t) * 0.55;
      });

      bridgeRefMat.opacity = smoothstep(0.73, 0.81, p) * 0.22;

      eraFadeProps.forEach(({ prop, fadeStart, fadeEnd }) => {
        const keep = 1 - smoothstep(fadeStart, fadeEnd, p);
        prop.mat.opacity = keep;
        const isFading = keep < 0.99;
        if (prop.mat.depthWrite === isFading) {
          prop.mat.depthWrite = !isFading;
        }
        prop.group.visible = keep > 0.02;
        if (prop.tagSprite) {
          prop.tagSprite.material.opacity = keep;
          prop.tagSprite.visible = keep > 0.05;
        }
      });

      const beat1Alive = p < 0.58;
      birds.forEach((b) => {
        b.group.visible = beat1Alive;
      });
      if (!beat1Alive) {
        fishProp.group.visible = false;
        rippleMat.opacity = 0;
      }

      const beatIdx = p < 0.21 ? 0 : p < 0.43 ? 1 : p < 0.63 ? 2 : p < 0.83 ? 3 : 4;
      if (beatIdx !== lastBeatIdx) {
        lastBeatIdx = beatIdx;
        onBeatChange(beatIdx);
      }
    };

    updateSceneByProgress(0);

    const trackEl = stageEl.parentElement || stageEl;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: trackEl,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          progressState.target = self.progress;
        },
      });
    }, trackEl);

    let isVisible = true;
    let rafId = 0;
    let elapsedSec = 0;
    let lastFrameMs = performance.now();

    const renderFrame = () => {
      if (!isVisible) {
        rafId = 0;
        return;
      }

      const nowMs = performance.now();
      elapsedSec += Math.min(0.1, Math.max(0, (nowMs - lastFrameMs) * 0.001));
      lastFrameMs = nowMs;
      const t = elapsedSec;
      progressState.current += (progressState.target - progressState.current) * 0.1;
      updateSceneByProgress(progressState.current);

      for (let i = 0; i < windUniformList.length; i += 1) {
        windUniformList[i].uTime.value = t;
      }

      const sailProgress = smoothstep(0.19, 0.42, progressState.current);
      for (let i = 0; i < bobbingBoats.length; i += 1) {
        const bb = bobbingBoats[i];
        bb.group.position.x = bb.baseX + sailProgress * bb.sailDist;
        bb.group.position.y = bb.baseY + Math.sin(t * 1.15 + bb.phase) * 0.032;
        bb.group.rotation.z = Math.cos(t * 0.95 + bb.phase) * 0.016;

        if (bb.wake) {
          bb.wake.mesh.scale.x = 1 + sailProgress * 0.25;
          bb.wake.mat.opacity = 0.72 + Math.sin(sailProgress * Math.PI) * 0.2;
        }
      }

      waterTex.offset.x = (t * 0.012) % 1;
      for (let i = 0; i < shimmerBands.length; i += 1) {
        const sb = shimmerBands[i];
        sb.mesh.position.x = sb.baseX + Math.sin(t * 0.55 + sb.phase) * 0.5;
      }

      const cycle = (t % 4.2) / 4.2;
      if (progressState.current < 0.56 && cycle < 0.28) {
        const ft = cycle / 0.28; // 0..1 jump arc
        fishProp.group.visible = true;
        const arcX = -11.4 + ft * 1.1;
        const arcY = -0.22 + Math.sin(ft * Math.PI) * 0.68;
        fishProp.group.position.set(arcX, arcY, 10.6);
        fishProp.group.rotation.z = (0.5 - ft) * 1.15;
        rippleMat.opacity = 0;
      } else if (progressState.current < 0.56 && cycle < 0.62) {
        fishProp.group.visible = false;
        const rt = (cycle - 0.28) / 0.34;
        rippleMesh.position.set(-10.3, 0.03, 10.6);
        const s = 0.5 + rt * 2.6;
        rippleMesh.scale.set(s, s, 1);
        rippleMat.opacity = (1 - rt) * 0.45;
      } else {
        fishProp.group.visible = false;
        rippleMat.opacity = 0;
      }

      for (let i = 0; i < birds.length; i += 1) {
        const b = birds[i];
        const bx = -18 + (((t * b.speed + i * 2.3) % 16));
        b.group.position.x = bx;
        b.group.position.y = b.baseY + Math.sin(t * 2.2 + b.phase) * 0.18;
        const flap = Math.sin(t * 9.5 + b.phase) * 0.55;
        b.leftWing.rotation.z = flap;
        b.rightWing.rotation.z = -flap;
      }

      for (let i = 0; i < mistPlanes.length; i += 1) {
        const mp = mistPlanes[i];
        mp.mesh.position.x = mp.baseX + Math.sin(t * mp.speed + mp.phase) * 0.65;
      }

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const startLoop = () => {
      if (!rafId && isVisible) {
        lastFrameMs = performance.now();
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible) startLoop();
      },
      { rootMargin: '120px 0px' }
    );
    io.observe(stageEl);

    const onResize = () => {
      const w = wrapEl.clientWidth || window.innerWidth;
      const h = wrapEl.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.fov = fovForAspect(w / h);
      dolly = dollyForAspect(w / h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize, { passive: true });

    startLoop();

    return () => {
      isVisible = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', onResize);
      ctx.revert();
      disposables.forEach((fn) => fn());
      renderer.dispose();
      if (renderer.domElement.parentNode === wrapEl) {
        wrapEl.removeChild(renderer.domElement);
      }
    };
  }, [stageRef, beats, onBeatChange]);

  return <div ref={canvasWrapRef} className="fd-webgl-canvas" aria-hidden="true" />;
});

export default FormationDiorama3D;
