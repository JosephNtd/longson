import * as THREE from 'three';
import { createLowPolyCutout } from './cutout';
import { createNuaMountainLayerTexture } from './terrain';
import { buildVillageArchitecture } from './buildings3d';

export const COVE_SHIFT_X = 16.0;
export const COVE_CENTER_X = 58.0;
export const COVE_CENTER_Z = -63.0;

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function createSmokePuffTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  g.addColorStop(0.0, 'rgba(247, 243, 235, 0.68)');
  g.addColorStop(0.55, 'rgba(238, 232, 222, 0.30)');
  g.addColorStop(1.0, 'rgba(238, 232, 222, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createArchLayer(loader, url, height, { maxAniso = 8, zOrder = 1400 } = {}) {
  const geom = new THREE.PlaneGeometry(height, height);
  geom.translate(0, height / 2, 0);
  const tex = loader.load(url, (loaded) => {
    const img = loaded.image;
    if (img && img.width && img.height) {
      mesh.scale.x = img.width / img.height;
    }
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0,
    alphaTest: 0.01,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.renderOrder = zOrder;
  mesh.visible = false;
  return {
    mesh,
    mat,
    dispose() {
      geom.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

export function buildBaTraoVillage({
  scene,
  loader,
  maxAniso,
  disposables,
  windTargets,
  billboardTrees,
  hullShTex,
  ringTex = null,
  egretTextures = null,
}) {
  const villageRoot = new THREE.Group();
  villageRoot.visible = false;
  scene.add(villageRoot);

  const islandGroup = new THREE.Group();
  islandGroup.position.x = COVE_SHIFT_X;
  villageRoot.add(islandGroup);

  const smoothstep = (edge0, edge1, x) => {
    const denom = edge1 - edge0;
    if (Math.abs(denom) < 1e-5) return x >= edge1 ? 1 : 0;
    const t = Math.max(0, Math.min(1, (x - edge0) / denom));
    return t * t * (3 - 2 * t);
  };

  const getShoreX = (wz) => {
    const tShore = 1 / (1 + Math.exp(-(wz + 54.0) / 10.5));
    return 40.8 + tShore * 14.8 + 1.35 * Math.sin(wz * 0.16 + 0.5) + 0.45 * Math.cos(wz * 0.34 - 0.3);
  };

  const getTerrainY = (wx, wz) => {
    const dx = wx - getShoreX(wz);
    if (dx <= 0) return 0.01;
    let y = 0.01 + 0.15 * smoothstep(0, 4.5, dx);

    const distNl = Math.hypot((wx - 61.4) / 11.4, (wz - -63.6) / 4.8);
    const nlFlat = 1 - smoothstep(0.75, 1.15, distNl);
    const meadowWave =
      0.06 + 0.045 * Math.sin(wx * 0.28 + wz * 0.24) + 0.03 * Math.cos(wx * 0.45 - wz * 0.38);
    y += meadowWave * smoothstep(2.5, 6.5, dx) * (1 - nlFlat);
    y = y * (1 - nlFlat) + 0.22 * nlFlat;
    return y;
  };

  const coveGroundTex = loader.load('/images/diorama-v3/v3_cove_ground.webp?v=8');
  coveGroundTex.colorSpace = THREE.SRGBColorSpace;
  coveGroundTex.anisotropy = maxAniso;
  coveGroundTex.generateMipmaps = true;
  coveGroundTex.minFilter = THREE.LinearMipmapLinearFilter;
  coveGroundTex.magFilter = THREE.LinearFilter;

  const coveTerrainGeom = new THREE.PlaneGeometry(102, 57.4, 46, 36);
  coveTerrainGeom.rotateX(-Math.PI / 2);
  const gPos = coveTerrainGeom.attributes.position;
  for (let i = 0; i < gPos.count; i += 1) {
    const wx = 52.8 + gPos.getX(i);
    const wz = -61.0 + gPos.getZ(i);
    gPos.setY(i, getTerrainY(wx, wz));
  }
  gPos.needsUpdate = true;
  coveTerrainGeom.computeVertexNormals();

  const coveTerrainMat = new THREE.MeshBasicMaterial({
    map: coveGroundTex,
    transparent: true,
    opacity: 0,
    depthWrite: true,
  });
  const coveTerrain = new THREE.Mesh(coveTerrainGeom, coveTerrainMat);
  coveTerrain.position.set(56.2, 0.0, -61.0);
  coveTerrain.renderOrder = -8;
  islandGroup.add(coveTerrain);

  const getHillY = (wx, wz) => {
    const backT = smoothstep(-66.0, -79.5, wz);
    if (backT <= 0.001) return 0.0;
    const xEnvelope = smoothstep(26.0, 42.0, wx) * (1 - smoothstep(84.0, 98.0, wx));
    const ridgeMain =
      4.6 * Math.exp(-Math.pow((wx - 64.5) / 21.0, 2)) +
      2.8 * Math.exp(-Math.pow((wx - 46.5) / 14.0, 2)) +
      3.4 * Math.exp(-Math.pow((wx - 79.0) / 15.0, 2));
    const crest = 1 - smoothstep(-82.5, -91.0, wz);
    const facets =
      0.45 * Math.sin(wx * 0.24 + wz * 0.22) +
      0.30 * Math.cos(wx * 0.43 - wz * 0.36 + 0.9);
    return Math.max(0, (ridgeMain + facets) * backT * crest * xEnvelope);
  };

  const buildBackHillMesh = () => {
    const minX = 26.0;
    const maxX = 98.0;
    const minZ = -90.0;
    const maxZ = -65.5;
    const cols = 42;
    const rows = 16;
    const dxS = (maxX - minX) / cols;
    const dzS = (maxZ - minZ) / rows;
    const grid = [];
    for (let r = 0; r <= rows; r += 1) {
      const row = [];
      for (let c = 0; c <= cols; c += 1) {
        const seed = r * 89 + c * 43;
        const jx = c === 0 || c === cols ? 0 : Math.sin(seed * 12.9898) * 0.35 * dxS;
        const jz = r === 0 || r === rows ? 0 : Math.cos(seed * 78.233) * 0.35 * dzS;
        const wx = minX + c * dxS + jx;
        const wz = minZ + r * dzS + jz;
        const wy = getHillY(wx, wz) - 0.15;
        row.push({ wx, wy, wz });
      }
      grid.push(row);
    }

    const pos = [];
    const colsArr = [];
    const sunDir = new THREE.Vector3(-0.52, 0.64, 0.56).normalize();
    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    const vC = new THREE.Vector3();
    const e1 = new THREE.Vector3();
    const e2 = new THREE.Vector3();
    const norm = new THREE.Vector3();
    const baseGreen = new THREE.Color(0x768b61);
    const highMist = new THREE.Color(0xa6b99d);
    const tmpC = new THREE.Color();

    let tIdx = 0;
    const pushTri = (p1, p2, p3) => {
      pos.push(p1.wx, p1.wy, p1.wz, p2.wx, p2.wy, p2.wz, p3.wx, p3.wy, p3.wz);
      vA.set(p1.wx, p1.wy, p1.wz);
      vB.set(p2.wx, p2.wy, p2.wz);
      vC.set(p3.wx, p3.wy, p3.wz);
      e1.subVectors(vB, vA);
      e2.subVectors(vC, vA);
      norm.crossVectors(e1, e2).normalize();
      if (norm.y < 0) norm.negate();

      const avgY = (p1.wy + p2.wy + p3.wy) / 3;
      const dot = norm.dot(sunDir);
      const jitter = Math.sin(tIdx * 13.7 + p1.wx) * 0.015;
      const shade = Math.max(0.86, Math.min(1.08, 0.96 + (dot - 0.64) * 0.45 + jitter));
      tIdx += 1;

      tmpC.copy(baseGreen).lerp(highMist, Math.min(1, avgY / 6.5)).multiplyScalar(shade);
      colsArr.push(tmpC.r, tmpC.g, tmpC.b, tmpC.r, tmpC.g, tmpC.b, tmpC.r, tmpC.g, tmpC.b);
    };

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const a = grid[r][c];
        const b = grid[r][c + 1];
        const cPt = grid[r + 1][c + 1];
        const d = grid[r + 1][c];
        if ((r + c) % 2 === 0) {
          pushTri(a, d, b);
          pushTri(b, d, cPt);
        } else {
          pushTri(a, d, cPt);
          pushTri(a, cPt, b);
        }
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colsArr, 3));
    geom.computeVertexNormals();
    return geom;
  };

  const hillGeom = buildBackHillMesh();
  const hillMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: true,
  });
  const backHillMesh = new THREE.Mesh(hillGeom, hillMat);
  backHillMesh.renderOrder = -7;
  islandGroup.add(backHillMesh);

  const hillRockGeo = new THREE.DodecahedronGeometry(1.4, 0);
  const hillRockMat = new THREE.MeshLambertMaterial({ color: 0xb5b3aa, flatShading: true });
  const hillRockGroup = new THREE.Group();
  [
    [56.5, -72.8, 1.35, 0.72, 1.0, 0.3],
    [68.2, -73.5, 1.50, 0.78, 1.1, 1.1],
    [76.8, -72.0, 1.20, 0.68, 0.9, 2.0],
    [47.8, -71.5, 0.95, 0.58, 0.8, 0.7],
  ].forEach(([rx, rz, sx, sy, sz, rot]) => {
    const rMesh = new THREE.Mesh(hillRockGeo, hillRockMat);
    rMesh.position.set(rx, getHillY(rx, rz) - 0.35, rz);
    rMesh.scale.set(sx, sy, sz);
    rMesh.rotation.set(0.15, rot, 0.1);
    rMesh.renderOrder = Math.round((rz + 200) * 10);
    hillRockGroup.add(rMesh);
  });
  islandGroup.add(hillRockGroup);

  disposables.push(() => {
    coveTerrainGeom.dispose();
    coveTerrainMat.dispose();
    coveGroundTex.dispose();
    hillGeom.dispose();
    hillMat.dispose();
    hillRockGeo.dispose();
    hillRockMat.dispose();
  });

  const coveMtnSpecs = [
    { kind: 'near', w: 220, h: 12.2, y: -0.3, z: -72.5, op: 1.0 },
    { kind: 'mid', w: 245, h: 16.5, y: -0.4, z: -85.0, op: 1.0 },
    { kind: 'far', w: 270, h: 22.0, y: -0.5, z: -98.0, op: 1.0 },
  ];
  const coveMtns = coveMtnSpecs.map((spec) => {
    const rawTex = createNuaMountainLayerTexture(spec.kind);
    const mc = document.createElement('canvas');
    mc.width = 2048;
    mc.height = 640;
    const mCtx = mc.getContext('2d');
    mCtx.drawImage(rawTex.image, 0, 0);
    mCtx.globalCompositeOperation = 'destination-in';
    const sideFade = mCtx.createLinearGradient(0, 0, 2048, 0);
    sideFade.addColorStop(0.0, 'rgba(0,0,0,0)');
    sideFade.addColorStop(0.12, 'rgba(0,0,0,1)');
    sideFade.addColorStop(0.88, 'rgba(0,0,0,1)');
    sideFade.addColorStop(1.0, 'rgba(0,0,0,0)');
    mCtx.fillStyle = sideFade;
    mCtx.fillRect(0, 0, 2048, 640);
    rawTex.dispose();

    const mTex = new THREE.CanvasTexture(mc);
    mTex.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.PlaneGeometry(spec.w, spec.h);
    g.translate(0, spec.h * 0.48, 0);
    const m = new THREE.MeshBasicMaterial({
      map: mTex,
      transparent: true,
      opacity: 0,
      alphaTest: 0.15,
      depthWrite: true,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(COVE_CENTER_X + 2.0, spec.y, spec.z);
    mesh.renderOrder = Math.round((spec.z + 200) * 10);
    islandGroup.add(mesh);
    disposables.push(() => {
      g.dispose();
      m.dispose();
      mTex.dispose();
    });
    return { mesh, mat: m, baseOp: spec.op };
  });

  const postMat = new THREE.MeshLambertMaterial({ color: 0x6d5037, flatShading: true });
  const jettyGroup = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(0.06, 0.075, 0.95, 6);
  [
    [43.4, 0.35, -56.4],
    [43.1, 0.35, -57.6],
    [44.4, 0.32, -57.2],
  ].forEach(([px, py, pz]) => {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(px, py, pz);
    jettyGroup.add(post);
  });
  const plankGeo = new THREE.BoxGeometry(2.1, 0.08, 0.72);
  const plank = new THREE.Mesh(plankGeo, postMat);
  plank.position.set(43.8, 0.24, -57.0);
  plank.rotation.y = 0.22;
  jettyGroup.add(plank);
  islandGroup.add(jettyGroup);
  disposables.push(() => {
    postGeo.dispose();
    plankGeo.dispose();
    postMat.dispose();
  });

  const mooredBoats = [
    {
      file: 'boat1_1.webp',
      h: 3.3,
      startPos: [37.8, 0, -54.0],
      dockPos: [42.0, 0, -56.4],
      flipX: false,
      phase: 0.4,
    },
    {
      file: 'boat2_1.webp',
      h: 2.65,
      startPos: [36.2, 0, -58.6],
      dockPos: [40.2, 0, -60.2],
      flipX: false,
      phase: 1.9,
    },
  ].map((mb) => {
    const item = createLowPolyCutout(loader, `/images/diorama-v3/${mb.file}`, mb.h, {
      flipX: mb.flipX,
      windSway: true,
      windAmp: 0.032,
      reflect: false,
      ringTex: null,
      submerge: mb.h * 0.06,
      wetRoots: true,
      alphaCutout: false,
      maxAniso,
    });
    item.group.position.set(...mb.startPos);
    const zOrder = Math.round((mb.dockPos[2] + 200) * 10);
    item.group.children.forEach((child) => {
      if (child.renderOrder >= 0) child.renderOrder = zOrder;
    });
    if (hullShTex) {
      const shG = new THREE.PlaneGeometry(mb.h * 1.08, mb.h * 0.36);
      shG.rotateX(-Math.PI / 2);
      const shM = new THREE.MeshBasicMaterial({ map: hullShTex, transparent: true, opacity: 0.30, depthWrite: false });
      const shMesh = new THREE.Mesh(shG, shM);
      shMesh.position.set(0, 0.05, 0);
      shMesh.renderOrder = -3;
      item.group.add(shMesh);
      disposables.push(() => {
        shG.dispose();
        shM.dispose();
      });
    }
    islandGroup.add(item.group);
    disposables.push(() => item.dispose());
    if (item.windUniforms) windTargets.push(item.windUniforms);
    return { item, ...mb };
  });

  const boat1Outline = createLowPolyCutout(loader, '/images/diorama-v3/v3_boat1_outline.webp?v=2', mooredBoats[0].h, {
    flipX: mooredBoats[0].flipX,
    windSway: true,
    windAmp: 0.032,
    reflect: false,
    ringTex: null,
    submerge: mooredBoats[0].h * 0.06,
    wetRoots: false,
    alphaCutout: false,
    maxAniso,
  });
  boat1Outline.group.position.set(0, 0, 0.06);
  boat1Outline.group.visible = false;
  boat1Outline.mat.opacity = 0;
  const boat1ZOrder = Math.round((mooredBoats[0].dockPos[2] + 200) * 10) + 4;
  boat1Outline.group.children.forEach((child) => {
    if (child.renderOrder >= 0) child.renderOrder = boat1ZOrder;
  });
  mooredBoats[0].item.group.add(boat1Outline.group);
  disposables.push(() => boat1Outline.dispose());
  if (boat1Outline.windUniforms) windTargets.push(boat1Outline.windUniforms);
  let boat1OutOp = 0;

  const villagers = createLowPolyCutout(loader, '/images/diorama-v3/v3_villagers_working.webp?v=2', 1.28, {
    windSway: false,
    reflect: false,
    ringTex: null,
    submerge: 0.05,
    wetRoots: false,
    alphaCutout: false,
    maxAniso,
  });
  villagers.group.position.set(56.5, getTerrainY(56.5, -61.8), -61.8);
  villagers.group.children.forEach((c) => {
    if (c.renderOrder >= 0) c.renderOrder = Math.round((-61.8 + 200) * 10);
  });
  islandGroup.add(villagers.group);
  disposables.push(() => villagers.dispose());

  const stiltX = 49.4;
  const stiltZ = -60.2;
  const stiltGroundY = getTerrainY(stiltX, stiltZ);
  const stiltOrder = Math.round((stiltZ + 200) * 10);

  const nlX = 61.2;
  const nlZ = -65.0;
  const nlGroundY = getTerrainY(nlX, nlZ);

  const villageArch = buildVillageArchitecture({
    parentGroup: islandGroup,
    loader,
    maxAniso,
    disposables,
    stiltPos: [stiltX, stiltGroundY - 0.10, stiltZ],
    nlPos: [nlX, nlGroundY - 0.09, nlZ],
  });

  const coveFoliage = [];
  const addCoveFoliage = (file, h, [x, y, z], opts = {}) => {
    const item = createLowPolyCutout(loader, `/images/diorama-v3/${file}`, h, {
      reflect: false,
      ringTex: null,
      submerge: opts.submerge ?? 0.06,
      wetRoots: false,
      windSway: true,
      windAmp: opts.windAmp ?? 0.045,
      alphaCutout: false,
      maxAniso,
      ...opts,
    });
    const gy = opts.useTerrainY === false ? y : getTerrainY(x, z);
    item.group.position.set(x, gy, z);
    const zOrder = Math.round((z + 200) * 10);
    item.group.children.forEach((child) => {
      if (child.renderOrder >= 0) child.renderOrder = zOrder;
    });
    if (opts.tint) item.mat.color.setHex(opts.tint);
    const parentGroup = opts.onLeftBank ? villageRoot : islandGroup;
    parentGroup.add(item.group);
    disposables.push(() => item.dispose());
    if (item.windUniforms) windTargets.push(item.windUniforms);
    const worldX = opts.onLeftBank ? x : x + COVE_SHIFT_X;
    if (opts.billboard) billboardTrees.push({ obj: item.group, x: worldX, z, maxYaw: 0.34 });
    coveFoliage.push(item);
    return item;
  };

  addCoveFoliage('v3_upland_trees_rock.webp?v=2', 5.2, [52.2, 0.04, -65.4], { billboard: true, submerge: 0.20 });
  addCoveFoliage('v3_upland_trees_rock.webp?v=2', 5.6, [71.8, 0.04, -65.6], { flipX: true, billboard: true, submerge: 0.20 });
  addCoveFoliage('v3_upland_trees_rock.webp?v=2', 4.6, [44.2, 0.04, -64.8], { flipX: true, billboard: true, submerge: 0.20 });
  addCoveFoliage('v3_upland_trees_rock.webp?v=2', 4.2, [38.5, 0.04, -65.2], { billboard: true, submerge: 0.20 });
  addCoveFoliage('v3_upland_trees_rock.webp?v=2', 5.1, [76.5, 0.04, -64.8], { billboard: true, submerge: 0.20 });
  addCoveFoliage('v3_upland_trees_rock.webp?v=2', 4.9, [82.0, 0.04, -65.8], { flipX: true, billboard: true, submerge: 0.20 });

  [
    [40.5, 4.3, -70.2, false],
    [46.8, 4.5, -71.0, true],
    [74.5, 4.6, -71.6, true],
    [80.2, 4.4, -71.0, false],
  ].forEach(([tx, th, tz, flip]) => {
    const hillY = Math.max(getTerrainY(tx, tz), getHillY(tx, tz)) - 0.65;
    addCoveFoliage('v3_upland_trees_rock.webp?v=2', th, [tx, hillY, tz], {
      flipX: flip,
      billboard: true,
      submerge: 0.35,
      useTerrainY: false,
      tint: 0xeef3ea,
    });
  });

  addCoveFoliage('v3_village_palms.webp?v=2', 4.3, [55.2, 0.04, -62.8], { billboard: true, submerge: 0.08 });
  addCoveFoliage('v3_village_palms.webp?v=2', 4.05, [69.6, 0.04, -63.6], { flipX: true, billboard: true, submerge: 0.08 });
  addCoveFoliage('v3_upland_trees_rock.webp?v=2', 3.55, [72.2, 0.04, -48.8], { flipX: true, submerge: 0.05, windAmp: 0.05 });

  const fgShadowMats = [];
  const fgShadowGroup = new THREE.Group();
  if (hullShTex) {
    const addGroundShadow = (sx, sz, w, d, op) => {
      const sg = new THREE.PlaneGeometry(w, d);
      sg.rotateX(-Math.PI / 2);
      const sm = new THREE.MeshBasicMaterial({ map: hullShTex, transparent: true, opacity: op, depthWrite: false });
      const smesh = new THREE.Mesh(sg, sm);
      smesh.position.set(sx, getTerrainY(sx, sz) + 0.03, sz);
      smesh.renderOrder = -4;
      fgShadowGroup.add(smesh);
      fgShadowMats.push({ mat: sm, baseOp: op });
      disposables.push(() => {
        sg.dispose();
        sm.dispose();
      });
    };
    addGroundShadow(56.8, -55.3, 2.3, 1.15, 0.44);
    addGroundShadow(60.5, -50.3, 2.4, 1.20, 0.46);
    addGroundShadow(65.2, -52.3, 2.3, 1.15, 0.44);
    addGroundShadow(55.2, -62.8, 2.5, 1.25, 0.42);
    addGroundShadow(69.6, -63.6, 2.5, 1.25, 0.44);
    addGroundShadow(72.2, -48.8, 4.0, 1.80, 0.50);
  }
  islandGroup.add(fgShadowGroup);

  [
    ['v3_fern_red_rock.webp', 1.45, [56.8, 0.04, -55.4], false],
    ['v3_fern_red_rock.webp', 1.15, [60.6, 0.04, -50.4], true],
    ['v3_fern_red_rock.webp', 1.30, [65.3, 0.04, -52.4], false],
  ].forEach(([f, h, pos, flip]) => {
    addCoveFoliage(f, h, pos, { flipX: flip, submerge: 0.05, billboard: true, windAmp: 0.03 });
  });

  [
    ['v3_grove.webp', 2.45, [4.2, 0.0, -59.5], true],
    ['v3_arch.webp', 2.55, [7.8, 0.0, -59.8], false],
    ['v3_grove.webp', 2.50, [11.4, 0.0, -59.2], false],
    ['v3_leaning.webp', 2.40, [14.8, 0.0, -59.6], true],
    ['v3_grove.webp', 2.45, [18.0, 0.0, -59.0], true],
    ['v3_leaning.webp', 2.35, [21.0, 0.0, -59.5], false],
    ['v3_leaning.webp', 2.75, [2.8, 0.0, -63.0], false],
    ['v3_grove.webp', 2.85, [6.2, 0.0, -63.2], true],
    ['v3_grove.webp', 2.95, [9.8, 0.0, -62.8], false],
    ['v3_arch.webp', 2.80, [13.5, 0.0, -63.4], true],
    ['v3_grove.webp', 2.75, [16.8, 0.0, -62.9], false],
    ['v3_leaning.webp', 2.65, [20.2, 0.0, -63.3], true],
    ['v3_grove.webp', 3.05, [4.5, 0.0, -66.8], true],
    ['v3_arch.webp', 3.10, [8.6, 0.0, -67.2], false],
    ['v3_grove.webp', 3.00, [12.4, 0.0, -66.6], true],
    ['v3_leaning.webp', 2.90, [16.2, 0.0, -67.0], false],
    ['v3_grove.webp', 2.85, [19.8, 0.0, -66.5], true],
    ['v3_grove.webp', 2.75, [23.0, 0.0, -66.2], false],
  ].forEach(([f, h, pos, flip]) => {
    const item = createLowPolyCutout(loader, `/images/diorama-v3/${f}`, h, {
      flipX: flip,
      windSway: true,
      windAmp: 0.020,
      reflect: false,
      ringTex: null,
      submerge: 0.36,
      wetRoots: true,
      alphaCutout: false,
      maxAniso,
    });
    item.group.position.set(...pos);
    const zOrder = Math.round((pos[2] + 200) * 10);
    item.group.children.forEach((child) => {
      if (child.renderOrder >= 0) child.renderOrder = zOrder;
    });
    villageRoot.add(item.group);
    disposables.push(() => item.dispose());
    if (item.windUniforms) windTargets.push(item.windUniforms);
    if (billboardTrees) billboardTrees.push({ obj: item.group, x: pos[0], z: pos[2], maxYaw: 0.28 });
    coveFoliage.push(item);
  });

  const pebbleGeo = new THREE.DodecahedronGeometry(0.28, 0);
  const pebbleMat = new THREE.MeshLambertMaterial({ color: 0x94978b, flatShading: true });
  const pebbleGroup = new THREE.Group();
  [
    [56.3, -55.1, 1.15, 0.58, 0.92],
    [57.2, -55.0, 0.72, 0.45, 0.72],
    [59.9, -50.1, 1.30, 0.62, 0.98],
    [60.9, -49.9, 0.80, 0.46, 0.80],
    [64.7, -52.1, 1.20, 0.58, 0.95],
    [65.6, -52.0, 0.75, 0.44, 0.75],
  ].forEach(([px, pz, sx, sy, sz], idx) => {
    const m = new THREE.Mesh(pebbleGeo, pebbleMat);
    m.position.set(px, getTerrainY(px, pz) + 0.09, pz);
    m.scale.set(sx, sy, sz);
    m.rotation.y = idx * 0.9;
    pebbleGroup.add(m);
  });
  islandGroup.add(pebbleGroup);

  const bayRipples = [];
  if (ringTex) {
    const rGeo = new THREE.PlaneGeometry(1, 1);
    rGeo.rotateX(-Math.PI / 2);
    disposables.push(() => rGeo.dispose());
    [
      { x: 42.0, z: -56.4, minS: 2.8, maxS: 4.8, offset: 0.0, cycle: 3.4 },
      { x: 40.2, z: -60.2, minS: 2.4, maxS: 4.2, offset: 1.5, cycle: 3.4 },
      { x: 43.8, z: -57.2, minS: 1.4, maxS: 2.8, offset: 2.4, cycle: 3.0 },
    ].forEach((rp) => {
      const rm = new THREE.MeshBasicMaterial({
        map: ringTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(rGeo, rm);
      rMesh.position.set(rp.x, 0.028, rp.z);
      rMesh.renderOrder = -4;
      islandGroup.add(rMesh);
      disposables.push(() => rm.dispose());
      bayRipples.push({ mesh: rMesh, mat: rm, ...rp });
    });
  }

  const bayGlints = [];
  const gGeo = new THREE.PlaneGeometry(1.4, 0.09);
  gGeo.rotateX(-Math.PI / 2);
  disposables.push(() => gGeo.dispose());
  for (let i = 0; i < 14; i += 1) {
    const gm = new THREE.MeshBasicMaterial({
      color: 0xf7f4ec,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const gMesh = new THREE.Mesh(gGeo, gm);
    const bx = 18.0 + ((i * 7.3) % 21.0);
    const bz = -68.0 + ((i * 5.7) % 28.0);
    gMesh.position.set(bx, 0.030, bz);
    gMesh.scale.x = 0.65 + (i % 3) * 0.45;
    gMesh.rotation.y = ((i % 5) - 2) * 0.08;
    gMesh.renderOrder = -4;
    islandGroup.add(gMesh);
    disposables.push(() => gm.dispose());
    bayGlints.push({ mesh: gMesh, mat: gm, baseX: bx, baseZ: bz, phase: i * 1.15 });
  }

  disposables.push(() => {
    pebbleGeo.dispose();
    pebbleMat.dispose();
  });

  addCoveFoliage('v3_leaning.webp', 5.2, [33.8, 0, -40.2], { flipX: true, windAmp: 0.08, useTerrainY: false, onLeftBank: true });
  addCoveFoliage('v3_grove.webp', 4.8, [37.5, 0, -44.0], { windAmp: 0.06, useTerrainY: false, onLeftBank: true });

  const smokeTex = createSmokePuffTexture();
  const smokeGeo = new THREE.PlaneGeometry(1, 1);
  disposables.push(() => {
    smokeTex.dispose();
    smokeGeo.dispose();
  });
  const smokePuffs = Array.from({ length: 8 }, (_, idx) => {
    const m = new THREE.MeshBasicMaterial({
      map: smokeTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(smokeGeo, m);
    mesh.renderOrder = stiltOrder - 2;
    islandGroup.add(mesh);
    disposables.push(() => m.dispose());
    return {
      mesh,
      mat: m,
      originX: idx % 2 === 0 ? stiltX - 1.3 : stiltX + 1.4,
      originZ: stiltZ - 0.8,
      offset: idx * 0.125,
    };
  });

  const applyLayer = (layer, progress, start, end, { baseY = 0.04, dropY = 0, scaleYFrom = 1, fadeOutStart = 2, fadeOutEnd = 2 } = {}) => {
    const tIn = Math.max(0, Math.min(1, (progress - start) / Math.max(0.001, end - start)));
    const tOut = fadeOutStart < 1.5 ? Math.max(0, Math.min(1, (progress - fadeOutStart) / Math.max(0.001, fadeOutEnd - fadeOutStart))) : 0;
    const alpha = easeOutCubic(tIn) * (1 - tOut);
    if (alpha <= 0.005) {
      layer.mesh.visible = false;
      return;
    }
    layer.mesh.visible = true;
    layer.mat.opacity = alpha;
    const e = easeOutCubic(tIn);
    layer.mesh.position.y = baseY + dropY * (1 - e);
    layer.mesh.scale.y = scaleYFrom + (1 - scaleYFrom) * Math.max(0.02, e);
  };

  return {
    update(elapsed, buildProgress, revealAlpha, dockProgress = buildProgress, highlightId = null) {
      if (revealAlpha <= 0.005) {
        villageRoot.visible = false;
        return;
      }
      villageRoot.visible = true;
      coveTerrainMat.opacity = revealAlpha;
      hillMat.opacity = revealAlpha;
      hillRockGroup.visible = revealAlpha > 0.15;
      jettyGroup.visible = revealAlpha > 0.15;
      pebbleGroup.visible = revealAlpha > 0.15;
      fgShadowGroup.visible = revealAlpha > 0.15;
      for (let i = 0; i < fgShadowMats.length; i += 1) {
        fgShadowMats[i].mat.opacity = fgShadowMats[i].baseOp * revealAlpha;
      }

      for (let i = 0; i < coveMtns.length; i += 1) {
        coveMtns[i].mat.opacity = coveMtns[i].baseOp * revealAlpha;
      }
      for (let i = 0; i < coveFoliage.length; i += 1) {
        coveFoliage[i].mat.opacity = revealAlpha;
      }

      for (let i = 0; i < bayRipples.length; i += 1) {
        const br = bayRipples[i];
        const t = ((elapsed + br.offset) % br.cycle) / br.cycle;
        const s = br.minS + (br.maxS - br.minS) * t;
        br.mesh.scale.set(s, s * 0.42, 1);
        br.mat.opacity = Math.sin(t * Math.PI) * 0.45 * revealAlpha;
      }
      for (let i = 0; i < bayGlints.length; i += 1) {
        const bg = bayGlints[i];
        bg.mesh.position.x = bg.baseX + Math.sin(elapsed * 0.55 + bg.phase) * 0.75;
        bg.mesh.position.z = bg.baseZ + Math.cos(elapsed * 0.4 + bg.phase) * 0.25;
        bg.mat.opacity = (0.18 + (Math.sin(elapsed * 1.4 + bg.phase) * 0.5 + 0.5) * 0.34) * revealAlpha;
      }

      const dockT = easeInOutQuad(Math.max(0, Math.min(1, dockProgress)));
      for (let i = 0; i < mooredBoats.length; i += 1) {
        const mb = mooredBoats[i];
        const bx = mb.startPos[0] + (mb.dockPos[0] - mb.startPos[0]) * dockT;
        const bz = mb.startPos[2] + (mb.dockPos[2] - mb.startPos[2]) * dockT;
        const bobY = Math.sin(elapsed * 1.25 + mb.phase) * 0.025;
        mb.item.group.position.set(bx, bobY, bz);
        mb.item.group.rotation.z = Math.sin(elapsed * 1.0 + mb.phase) * 0.015;
        mb.item.mat.opacity = revealAlpha;
      }

      const vilAlpha = easeOutCubic(Math.max(0, Math.min(1, (buildProgress - 0.40) / 0.10))) * revealAlpha;
      villagers.group.visible = vilAlpha > 0.01;
      villagers.mat.opacity = vilAlpha;

      villageArch.update(buildProgress, revealAlpha, highlightId);

      const boatTarget = highlightId === 'hs-ghe-sam' ? 0.95 * revealAlpha : 0;
      boat1OutOp += (boatTarget - boat1OutOp) * 0.2;
      boat1Outline.group.visible = boat1OutOp > 0.01;
      boat1Outline.mat.opacity = boat1OutOp;

      const smokeStrength = Math.max(0, Math.min(1, (buildProgress - 0.42) / 0.10)) * revealAlpha;
      for (let i = 0; i < smokePuffs.length; i += 1) {
        const sp = smokePuffs[i];
        if (smokeStrength <= 0.01) {
          sp.mesh.visible = false;
          continue;
        }
        sp.mesh.visible = true;
        const t = (elapsed * 0.12 + sp.offset) % 1;
        sp.mesh.position.set(
          sp.originX + Math.sin(t * Math.PI * 2 + i) * 0.3 + t * 0.85,
          stiltGroundY + 3.4 + t * 2.8,
          sp.originZ
        );
        const s = 0.45 + t * 1.35;
        sp.mesh.scale.set(s, s, 1);
        sp.mat.opacity = Math.sin(t * Math.PI) * 0.44 * smokeStrength;
      }
    },
  };
}
