import * as THREE from 'three';
import { createLowPolyCutout } from './cutout';
import { getMinRiverClearance } from './terrain';

export function buildForestAndWildlife({
  scene,
  loader,
  maxAniso,
  disposables,
  riverPaths,
  ringTex,
  windTargets,
  pulsingRings,
  billboardTrees,
  excludeFarZone = null,
}) {
  const placeTree = (file, h, [x, y, z], opts = {}) => {
    const isMamSedge = file === 'v3_mam_sedge.webp';
    const isLowMound = file === 'v3_nipa.webp' || file === 'v3_fern_red_rock.webp' || isMamSedge;
    const isEgret = file === 'v3_wading_egret.webp';
    const isArch = file.startsWith('v3_arch.');
    const item = createLowPolyCutout(loader, `/images/diorama-v3/${file}`, h, {
      ringTex: opts.noRing ? null : ringTex,
      ringScale: isMamSedge ? 1.12 : file === 'v3_fern_red_rock.webp' ? 0.92 : 0.62,
      submerge: isArch ? 0.56 : isMamSedge ? 0.24 : isLowMound ? 0.12 : isEgret ? 0.08 : 0.42,
      footOffsets: isArch ? [-h * 0.42, h * 0.34] : null,
      wetRoots: (!isLowMound && !isEgret) || isMamSedge,
      maxAniso,
      windPhase: x * 0.4 + z * 0.3,
      ...opts,
    });
    item.group.position.set(x, y, z);
    if (opts.rotY) item.group.rotation.y = opts.rotY;
    if (opts.billboard) billboardTrees.push({ obj: item.group, x, z, maxYaw: opts.maxYaw || 0.72 });
    const zOrder = Math.round((z + 200) * 10);
    item.group.children.forEach((child) => {
      if (child.renderOrder >= 0) child.renderOrder = zOrder;
    });
    scene.add(item.group);
    disposables.push(() => item.dispose());
    if (item.windUniforms) windTargets.push(item.windUniforms);
    if (item.ringMeshes.length > 0) pulsingRings.push(item);
    return item;
  };

  const waterRibbons = [];
  for (let i = 0; i < 12; i += 1) {
    const rw = 0.8 + (i % 3) * 0.45;
    const rg = new THREE.PlaneGeometry(rw, 0.08);
    rg.rotateX(-Math.PI / 2);
    const rm = new THREE.MeshBasicMaterial({
      color: 0xf5f1e8,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });
    const rMesh = new THREE.Mesh(rg, rm);
    const baseX = -5.5 + (i % 4) * 3.6 + (i > 5 ? 1.1 : 0);
    const baseZ = 27.0 - i * 2.2;
    rMesh.position.set(baseX, 0.02, baseZ);
    rMesh.rotation.y = ((i % 5) - 2) * 0.14;
    rMesh.renderOrder = -2;
    scene.add(rMesh);
    waterRibbons.push({ mesh: rMesh, mat: rm, baseX, baseZ, phase: i * 1.15 });
    disposables.push(() => {
      rg.dispose();
      rm.dispose();
    });
  }

  const ambientRippleCoords = [
    { x: -1.8, z: 22.4, cycle: 5.2, offset: 0.0 },
    { x: 2.4, z: 12.6, cycle: 6.1, offset: 1.8 },
    { x: -0.9, z: 4.8, cycle: 5.6, offset: 3.4 },
    { x: 4.2, z: -2.5, cycle: 6.4, offset: 2.2 },
  ];
  const ambientRipples = ambientRippleCoords.map((rc) => {
    const rg = new THREE.PlaneGeometry(1, 1);
    rg.rotateX(-Math.PI / 2);
    const rm = new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const rMesh = new THREE.Mesh(rg, rm);
    rMesh.position.set(rc.x, 0.024, rc.z);
    rMesh.renderOrder = -2;
    scene.add(rMesh);
    disposables.push(() => {
      rg.dispose();
      rm.dispose();
    });
    return { mesh: rMesh, mat: rm, ...rc };
  });

  placeTree('v3_leaning.webp', 7.8, [-8.0, 0, 26.2], { windAmp: 0.11 });
  placeTree('v3_fern_red_rock.webp', 3.0, [-4.7, 0.14, 25.9], { windAmp: 0.08, noRing: true });
  placeTree('v3_nipa.webp', 2.7, [-6.6, 0, 23.6], { flipX: true, windAmp: 0.1, noRing: true });
  placeTree('v3_leaning.webp', 7.5, [8.8, 0, 25.8], { flipX: true, windAmp: 0.1 });
  placeTree('v3_nipa.webp', 3.4, [6.6, 0, 25.2], { flipX: true, windAmp: 0.11, noRing: true });

  placeTree('v3_arch.webp', 8.4, [0.0, 0, 16.8], { windAmp: 0.08 });
  placeTree('v3_grove.webp', 6.8, [-11.0, 0, 16.0], { windAmp: 0.07 });
  placeTree('v3_grove.webp', 6.8, [11.2, 0, 16.2], { flipX: true, windAmp: 0.07 });
  placeTree('v3_fern_red_rock.webp', 2.6, [5.8, 0, 19.2], { flipX: true, windAmp: 0.07 });

  placeTree('v3_mam_sedge.webp', 1.7, [-2.4, 0, 7.6], { windAmp: 0.05 });
  placeTree('v3_mam_sedge.webp', 1.6, [4.0, 0, 5.0], { flipX: true, windAmp: 0.05 });
  placeTree('v3_mam_sedge.webp', 1.45, [2.8, 0, 0.2], { windAmp: 0.04 });
  placeTree('v3_fern_red_rock.webp', 2.2, [-3.6, 0, -4.6], { flipX: true, windAmp: 0.06, noRing: true });
  placeTree('v3_fern_red_rock.webp', 2.1, [8.6, 0, 3.2], { windAmp: 0.06, noRing: true });

  const wadingEgret1 = placeTree('v3_wading_egret.webp', 1.6, [-0.6, 0, 4.4], { windSway: false });
  const wadingEgret2 = placeTree('v3_wading_egret.webp', 1.45, [5.6, 0, -1.6], { flipX: true, windSway: false });

  placeTree('v3_leaning.webp', 6.4, [-8.2, 0, 9.2], { flipX: true, reflect: false, billboard: true });
  placeTree('v3_nipa.webp', 3.0, [-6.4, 0, 11.4], { noRing: true, reflect: false, billboard: true });
  placeTree('v3_grove.webp', 6.8, [-13.2, 0, 4.5], { reflect: false, billboard: true });
  placeTree('v3_nipa.webp', 2.9, [-8.5, 0, 1.8], { flipX: true, noRing: true, reflect: false, billboard: true });
  placeTree('v3_grove.webp', 6.0, [-14.5, 0, -5.5], { flipX: true, reflect: false, billboard: true });
  placeTree('v3_nipa.webp', 2.8, [-11.5, 0, -2.5], { noRing: true, reflect: false, billboard: true });
  placeTree('v3_grove.webp', 5.8, [-20.5, 0, -12.0], { reflect: false, billboard: true });
  placeTree('v3_nipa.webp', 2.4, [-16.2, 0, -18.2], { flipX: true, noRing: true, reflect: false, billboard: true });
  placeTree('v3_nipa.webp', 2.2, [-9.8, 0, -15.8], { noRing: true, reflect: false, billboard: true });
  placeTree('v3_nipa.webp', 2.5, [-7.8, 0, -10.5], { flipX: true, noRing: true, reflect: false, billboard: true });
  placeTree('v3_nipa.webp', 2.4, [-2.2, 0, -4.2], { noRing: true, reflect: false, billboard: true });
  placeTree('v3_grove.webp', 4.8, [-4.8, 0, -7.8], { windAmp: 0.06, reflect: false, billboard: true });
  placeTree('v3_leaning.webp', 4.4, [-9.2, 0, -8.4], { windAmp: 0.06, reflect: false, billboard: true });
  placeTree('v3_fern_red_rock.webp', 1.85, [-6.8, 0, -13.2], { flipX: true, noRing: true, reflect: false, billboard: true });
  placeTree('v3_mam_sedge.webp', 1.4, [-12.0, 0, -14.8], { noRing: true, reflect: false, billboard: true });

  placeTree('v3_leaning.webp', 6.2, [8.6, 0, 9.5], { reflect: false, billboard: true });
  placeTree('v3_nipa.webp', 2.9, [6.8, 0, 11.2], { flipX: true, noRing: true, reflect: false, billboard: true });
  placeTree('v3_grove.webp', 6.6, [14.5, 0, 4.2], { flipX: true, reflect: false, billboard: true });
  placeTree('v3_nipa.webp', 3.0, [11.2, 0, 1.6], { noRing: true, reflect: false, billboard: true });
  placeTree('v3_nipa.webp', 3.1, [14.2, 0, -4.2], { flipX: true, noRing: true, reflect: false, billboard: true });
  placeTree('v3_grove.webp', 6.2, [19.0, 0, -6.2], { reflect: false, billboard: true });
  placeTree('v3_nipa.webp', 3.0, [16.8, 0, -12.5], { noRing: true, reflect: false, billboard: true });
  placeTree('v3_grove.webp', 5.6, [17.8, 0, -17.5], { reflect: false, billboard: true });
  placeTree('v3_nipa.webp', 2.8, [16.0, 0, -19.2], { flipX: true, noRing: true, reflect: false, billboard: true });
  placeTree('v3_mam_sedge.webp', 1.45, [15.4, 0, -22.5], { noRing: true, reflect: false, billboard: true, windAmp: 0.08 });
  placeTree('v3_nipa.webp', 2.7, [14.8, 0, -28.0], { noRing: true, reflect: false, billboard: true, windAmp: 0.28, windSpeed: 1.45 });
  placeTree('v3_mam_sedge.webp', 1.35, [9.2, 0, -35.8], { flipX: true, noRing: true, reflect: false, billboard: true, windAmp: 0.08 });
  placeTree('v3_grove.webp', 5.8, [23.8, 0, -15.5], { flipX: true, reflect: false, billboard: true });
  placeTree('v3_grove.webp', 5.4, [24.8, 0, -22.5], { reflect: false, billboard: true });
  placeTree('v3_leaning.webp', 5.0, [19.8, 0, -21.5], { flipX: true, reflect: false, billboard: true });

  [
    ['v3_nipa.webp', 2.4, [-3.6, -0.14, -24.5], true],
    ['v3_fern_red_rock.webp', 1.8, [-5.8, -0.12, -28.0], false],
    ['v3_nipa.webp', 2.5, [15.8, -0.14, -26.5], true],
    ['v3_fern_red_rock.webp', 1.9, [13.5, -0.12, -31.8], false],
    ['v3_nipa.webp', 2.3, [10.4, -0.14, -37.2], true],
    ['v3_mam_sedge.webp', 1.35, [12.8, -0.14, -28.5], false],
    ['v3_mam_sedge.webp', 1.25, [-4.4, -0.14, -26.5], true],
    ['v3_wading_egret.webp', 0.92, [15.8, -0.02, -43.2], false],
    ['v3_wading_egret.webp', 0.88, [19.5, -0.02, -47.4], true],
  ].forEach(([file, h, pos, flip]) => {
    const isSedge = file === 'v3_mam_sedge.webp';
    const isEgret = file === 'v3_wading_egret.webp';
    placeTree(file, h, pos, {
      flipX: flip,
      noRing: !isEgret,
      reflect: false,
      windAmp: isEgret ? 0 : isSedge ? 0.08 : 0.26,
      windSpeed: 1.45,
      billboard: true,
    });
  });

  placeTree('v3_leaning.webp', 8.6, [-7.2, 0, 14.2], { windAmp: 0.09, noRing: true });
  placeTree('v3_leaning.webp', 8.5, [7.3, 0, 14.3], { flipX: true, windAmp: 0.09, noRing: true });

  const seededRand = (seed) => {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const clusterDensity = (x, z) =>
    Math.sin(x * 0.095 + z * 0.075) * Math.cos(x * 0.065 - z * 0.115) +
    0.45 * Math.sin(x * 0.18 - z * 0.14);

  const farGeom = new THREE.PlaneGeometry(1, 1);
  farGeom.translate(0, 0.5, 0);
  disposables.push(() => farGeom.dispose());

  const v3TexSpecs = {
    grove: { url: '/images/diorama-v3/v3_grove.webp', aspect: 1086 / 607 },
    leaning: { url: '/images/diorama-v3/v3_leaning.webp', aspect: 659 / 859 },
    nipa: { url: '/images/diorama-v3/v3_nipa.webp', aspect: 776 / 756 },
    sedge: { url: '/images/diorama-v3/v3_mam_sedge.webp', aspect: 1118 / 338 },
  };
  const sharedTex = {};
  Object.entries(v3TexSpecs).forEach(([k, spec]) => {
    const t = loader.load(spec.url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    sharedTex[k] = t;
    disposables.push(() => t.dispose());
  });

  const tintColors = [0xffffff, 0xe8efe2, 0xd4dfd0, 0xc7d4c2, 0xf7f8ee, 0xd0d9c8];
  const sharedMats = {};
  Object.keys(v3TexSpecs).forEach((k) => {
    sharedMats[k] = tintColors.map((c) => {
      const m = new THREE.MeshBasicMaterial({
        map: sharedTex[k],
        color: c,
        transparent: false,
        alphaTest: 0.42,
        depthWrite: true,
        side: THREE.DoubleSide,
      });
      if (k === 'grove' || k === 'leaning') {
        m.onBeforeCompile = (shader) => {
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying float vFarWorldY;\nvarying float vFarUvX;\nvarying vec2 vFarWorldXZ;')
            .replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>
               vFarUvX = uv.x;
               vec4 wp = modelMatrix * vec4(transformed, 1.0);
               vFarWorldY = wp.y;
               vFarWorldXZ = wp.xz;`
            );
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying float vFarWorldY;\nvarying float vFarUvX;\nvarying vec2 vFarWorldXZ;')
            .replace(
              '#include <color_fragment>',
              `#include <color_fragment>
               float edgeWave = sin(vFarUvX * 15.0 + vFarWorldXZ.x * 1.5 + vFarWorldXZ.y * 1.1) * 0.14
                              + sin(vFarUvX * 29.0 - vFarWorldXZ.x * 2.1) * 0.06;
               float hAbove = vFarWorldY + edgeWave;
               float wetShade = mix(0.62, 1.0, smoothstep(0.02, 0.50, hAbove));
               float rootFeather = smoothstep(0.0, 0.26, hAbove);
               diffuseColor.rgb *= wetShade;
               diffuseColor.a *= rootFeather;`
            );
        };
      }
      disposables.push(() => m.dispose());
      return m;
    });
  });

  const placeFarV3 = (kind, h, x, z, flipX, tintIdx, widthStretch = 1.0, seedIdx = 0) => {
    const mesh = new THREE.Mesh(farGeom, sharedMats[kind][tintIdx % tintColors.length]);
    const aspect = v3TexSpecs[kind].aspect * widthStretch;
    mesh.scale.set(h * aspect * (flipX ? -1 : 1), h, 1);
    const ySink = kind === 'nipa' || kind === 'sedge'
      ? -0.05 - seededRand(seedIdx + 23) * 0.08
      : -0.18 - seededRand(seedIdx + 23) * 0.24;
    mesh.position.set(x, ySink, z);
    mesh.rotation.y = (seededRand(seedIdx + 29) - 0.5) * 0.42;
    mesh.renderOrder = Math.round((z + 200) * 10);
    scene.add(mesh);
    if (z > -75) billboardTrees.push({ obj: mesh, x, z, maxYaw: 0.58 });
  };

  const placedFar = [];
  const tryPlaceFar = (kind, h, x, z, minTreeDist, minWaterClear, seedIdx, clusterTone = 0) => {
    const widthStretch = 0.96 + seededRand(seedIdx + 19) * 0.08;
    const trunkMargin = kind === 'sedge' ? 0.1 : h * v3TexSpecs[kind].aspect * widthStretch * 0.14;
    if (getMinRiverClearance(riverPaths, x, z) < minWaterClear + trunkMargin) return false;
    for (let i = 0; i < placedFar.length; i += 1) {
      const pt = placedFar[i];
      if (Math.hypot(x - pt.x, z - pt.z) < minTreeDist) return false;
    }
    placedFar.push({ x, z });
    const distRatio = Math.max(0, Math.min(1, (-z - 12) / 78));
    const baseDepthIdx = Math.min(3, Math.floor(distRatio * 3.5));
    const tintIdx =
      distRatio < 0.55 && clusterTone > 0.35
        ? 4
        : distRatio < 0.65 && clusterTone < -0.35
          ? 5
          : baseDepthIdx;
    placeFarV3(kind, h, x, z, seededRand(seedIdx + 7) > 0.5, tintIdx, widthStretch, seedIdx);
    return true;
  };

  for (let i = 0; i < 2350; i += 1) {
    const rx = (seededRand(1200 + i * 5 + 1) - 0.5) * 168;
    const rz = 12 - seededRand(1200 + i * 5 + 2) * 108;
    if (rz > 4 && Math.abs(rx) < 12.5) continue;
    if (excludeFarZone && excludeFarZone(rx, rz)) continue;

    const density = clusterDensity(rx, rz);
    const isMarshPocket = density < -0.58 && rz < -14 && rz > -72;
    const rKind = seededRand(1200 + i * 5 + 3);
    const kind = isMarshPocket
      ? rKind < 0.55
        ? 'sedge'
        : 'nipa'
      : rKind < 0.68
        ? 'grove'
        : rKind < 0.9
          ? 'leaning'
          : rKind < 0.96
            ? 'nipa'
            : 'sedge';

    const farFactor = Math.max(0, Math.min(1, (-rz - 8) / 88));
    const rEmergent = seededRand(1200 + i * 5 + 6);
    const emergentBoost = rEmergent > 0.94 ? 2.1 : rEmergent > 0.85 ? 1.05 : 0;
    const h =
      kind === 'sedge'
        ? 1.05 + seededRand(1200 + i * 5 + 4) * 0.3
        : kind === 'nipa'
          ? 2.4 - farFactor * 0.65 + seededRand(1200 + i * 5 + 4) * 0.5
          : 4.7 - farFactor * 2.15 + seededRand(1200 + i * 5 + 4) * 1.15 + emergentBoost;

    if (kind === 'nipa' && rx > 8 && rx < 28 && rz < -36 && rz > -60) {
      if (getMinRiverClearance(riverPaths, rx, rz) >= 1.15) {
        let tooClose = false;
        for (let k = 0; k < placedFar.length; k += 1) {
          if (Math.hypot(rx - placedFar[k].x, rz - placedFar[k].z) < 1.5) {
            tooClose = true;
            break;
          }
        }
        if (!tooClose) {
          placedFar.push({ x: rx, z: rz });
          placeTree('v3_nipa.webp', h, [rx, 0, rz], {
            flipX: seededRand(2000 + i * 17 + 7) > 0.5,
            noRing: true,
            reflect: false,
            windAmp: 0.24,
            windSpeed: 1.45,
            billboard: true,
          });
        }
      }
      continue;
    }

    const spacing = (density > 0.15 ? 1.5 : 2.25) - farFactor * 0.45;
    const farBendExtra = rz < -42 && rz > -68 && Math.abs(rx) < 16 ? 0.48 : 0;
    const bankMargin = (kind === 'nipa' || kind === 'sedge' ? 1.15 : 0.58) + farBendExtra;
    tryPlaceFar(kind, h, rx, rz, Math.max(1.05, spacing), bankMargin, 2000 + i * 17, density);
  }

  const driftwoodSpots = [
    { x: -1.8, z: 21.6, h: 0.28, flipX: false, rotZ: 0.52, submerge: 0.08, phase: 0.3 },
    { x: 1.9, z: 14.4, h: 0.24, flipX: true, rotZ: -0.78, submerge: 0.09, phase: 1.7 },
    { x: -6.9, z: 1.6, h: 0.31, flipX: false, rotZ: -0.18, submerge: 0.05, phase: 3.1 },
    { x: 7.1, z: 1.9, h: 0.26, flipX: true, rotZ: 0.68, submerge: 0.09, phase: 4.5 },
    { x: 15.2, z: -42.5, h: 0.38, flipX: false, rotZ: 0.38, submerge: 0.08, phase: 0.9 },
    { x: 19.4, z: -47.2, h: 0.36, flipX: true, rotZ: -0.45, submerge: 0.08, phase: 2.8 },
  ];
  const bobbingDriftwood = driftwoodSpots.map((dc) => {
    const item = createLowPolyCutout(loader, '/images/diorama-v3/v3_driftwood.webp', dc.h, {
      flipX: dc.flipX,
      windSway: false,
      reflect: true,
      ringTex,
      submerge: dc.submerge,
      wetRoots: false,
      maxAniso,
    });
    item.group.position.set(dc.x, 0, dc.z);
    item.mesh.rotation.z = dc.rotZ;
    const zOrder = Math.round((dc.z + 200) * 10);
    item.group.children.forEach((child) => {
      if (child.renderOrder >= 0) child.renderOrder = zOrder;
    });
    scene.add(item.group);
    disposables.push(() => item.dispose());
    if (item.ringMeshes.length > 0) pulsingRings.push(item);
    return { item, baseX: dc.x, baseZ: dc.z, baseRotZ: dc.rotZ, phase: dc.phase };
  });

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(0.22, 0.06);
  wingShape.lineTo(0.08, -0.05);
  wingShape.closePath();
  const wingGeo = new THREE.ShapeGeometry(wingShape);
  const birdMat = new THREE.MeshBasicMaterial({
    color: 0x4f534e,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const distantBirds = [
    { x: -11, y: 7.4, z: -28, s: 1.15, speed: 0.75, flapSpeed: 5.5, phase: 0.2 },
    { x: -8.5, y: 8.1, z: -30, s: 0.95, speed: 0.72, flapSpeed: 6.1, phase: 1.4 },
    { x: -4.2, y: 8.8, z: -33, s: 0.85, speed: 0.68, flapSpeed: 5.8, phase: 2.6 },
    { x: 2.5, y: 7.9, z: -29, s: 1.05, speed: 0.78, flapSpeed: 6.4, phase: 0.9 },
    { x: 6.4, y: 8.6, z: -32, s: 0.9, speed: 0.7, flapSpeed: 5.7, phase: 3.3 },
    { x: 10.2, y: 7.2, z: -27, s: 1.1, speed: 0.74, flapSpeed: 6.0, phase: 4.1 },
  ].map((b) => {
    const group = new THREE.Group();
    const leftWing = new THREE.Mesh(wingGeo, birdMat);
    leftWing.scale.x = -1;
    const rightWing = new THREE.Mesh(wingGeo, birdMat);
    group.add(leftWing, rightWing);
    group.scale.setScalar(b.s);
    group.position.set(b.x, b.y, b.z);
    scene.add(group);
    return { group, leftWing, rightWing, ...b };
  });

  const bflyWingShape = new THREE.Shape();
  bflyWingShape.moveTo(0, 0);
  bflyWingShape.quadraticCurveTo(0.06, 0.05, 0.07, 0.01);
  bflyWingShape.quadraticCurveTo(0.05, -0.04, 0, -0.02);
  bflyWingShape.closePath();
  const bflyWingGeo = new THREE.ShapeGeometry(bflyWingShape, 3);
  const bflyMats = [
    new THREE.MeshBasicMaterial({ color: 0xe8dfd0, side: THREE.DoubleSide }),
    new THREE.MeshBasicMaterial({ color: 0xd9b882, side: THREE.DoubleSide }),
    new THREE.MeshBasicMaterial({ color: 0xc97b5d, side: THREE.DoubleSide }),
  ];
  const butterflies = [
    { cx: -3.8, cy: 1.4, cz: 22.8, rx: 1.1, rz: 0.8, speed: 0.85, flap: 15, phase: 0.4, matIdx: 0 },
    { cx: 3.6, cy: 1.5, cz: 22.2, rx: 0.9, rz: 0.7, speed: 0.92, flap: 16, phase: 1.9, matIdx: 1 },
    { cx: -1.6, cy: 2.1, cz: 15.6, rx: 1.3, rz: 0.9, speed: 0.78, flap: 14, phase: 3.1, matIdx: 0 },
    { cx: 2.2, cy: 1.8, cz: 9.2, rx: 1.0, rz: 0.8, speed: 0.88, flap: 17, phase: 4.4, matIdx: 2 },
    { cx: -4.4, cy: 1.6, cz: 4.5, rx: 0.9, rz: 0.7, speed: 0.82, flap: 15, phase: 2.2, matIdx: 1 },
    { cx: 4.2, cy: 1.7, cz: 2.4, rx: 1.1, rz: 0.8, speed: 0.9, flap: 16, phase: 5.0, matIdx: 0 },
    { cx: 14.5, cy: 1.6, cz: -42.5, rx: 1.4, rz: 1.0, speed: 0.84, flap: 15, phase: 0.8, matIdx: 0, s: 2.5 },
    { cx: 18.2, cy: 1.9, cz: -44.8, rx: 1.2, rz: 0.9, speed: 0.91, flap: 16, phase: 2.6, matIdx: 1, s: 2.6 },
    { cx: 16.4, cy: 1.5, cz: -47.6, rx: 1.3, rz: 0.8, speed: 0.80, flap: 14, phase: 4.1, matIdx: 2, s: 2.5 },
    { cx: 20.6, cy: 2.1, cz: -43.2, rx: 1.1, rz: 0.8, speed: 0.88, flap: 17, phase: 1.5, matIdx: 0, s: 2.4 },
    { cx: 17.0, cy: 1.7, cz: -40.8, rx: 1.2, rz: 0.9, speed: 0.86, flap: 15, phase: 3.7, matIdx: 1, s: 2.5 },
    { cx: 21.8, cy: 1.4, cz: -48.5, rx: 1.0, rz: 0.8, speed: 0.78, flap: 15, phase: 5.1, matIdx: 2, s: 2.6 },
  ].map((bf) => {
    const group = new THREE.Group();
    const mat = bflyMats[bf.matIdx];
    const leftWing = new THREE.Mesh(bflyWingGeo, mat);
    leftWing.scale.x = -1;
    const rightWing = new THREE.Mesh(bflyWingGeo, mat);
    group.add(leftWing, rightWing);
    if (bf.s) group.scale.setScalar(bf.s);
    group.position.set(bf.cx, bf.cy, bf.cz);
    scene.add(group);
    return { group, leftWing, rightWing, ...bf };
  });

  disposables.push(() => {
    wingGeo.dispose();
    birdMat.dispose();
    bflyWingGeo.dispose();
    bflyMats.forEach((m) => m.dispose());
  });

  const schoolGeo = new THREE.ConeGeometry(0.07, 0.38, 4);
  schoolGeo.rotateX(Math.PI / 2);
  schoolGeo.scale(1, 0.2, 1);
  const schoolMat = new THREE.MeshBasicMaterial({
    color: 0x3b4f44,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  const fishSchool = Array.from({ length: 5 }, (_, idx) => {
    const m = new THREE.Mesh(schoolGeo, schoolMat);
    m.position.set(-1.5 + idx * 0.75, 0.017, 13.5 - idx * 0.9);
    m.renderOrder = -2;
    scene.add(m);
    return { mesh: m, radiusX: 2.0 + (idx % 3) * 0.5, radiusZ: 1.3 + (idx % 2) * 0.4, centerZ: 12.2 - idx * 1.6, speed: 0.45 + idx * 0.04, phase: idx * 1.25 };
  });
  disposables.push(() => {
    schoolGeo.dispose();
    schoolMat.dispose();
  });

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, -0.09);
  leafShape.quadraticCurveTo(0.055, 0, 0, 0.09);
  leafShape.quadraticCurveTo(-0.055, 0, 0, -0.09);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 4);
  const oliveLeafMat = new THREE.MeshBasicMaterial({ color: 0x677d57, side: THREE.DoubleSide });
  const paleLeafMat = new THREE.MeshBasicMaterial({ color: 0x8ea077, side: THREE.DoubleSide });
  const fallingLeaves = Array.from({ length: 24 }, (_, i) => {
    const m = new THREE.Mesh(leafGeo, i % 3 === 0 ? paleLeafMat : oliveLeafMat);
    const isMidBend = i >= 14;
    const baseX = isMidBend ? 13.0 + ((i - 14) * 1.15) : -9 + ((i * 3.7) % 18);
    const baseZ = isMidBend ? -40.5 - ((i - 14) % 5) * 2.6 : 24 - (i % 5) * 5.0;
    const maxH = isMidBend ? 4.2 + (i % 3) * 0.8 : 6.2 + (i % 4) * 1.2;
    if (isMidBend) m.scale.setScalar(2.1);
    m.position.set(baseX, (i * 0.7) % maxH, baseZ);
    scene.add(m);
    return { mesh: m, baseX, baseZ, maxH, speed: 0.36 + (i % 5) * 0.08, phase: i * 1.4 };
  });
  disposables.push(() => {
    leafGeo.dispose();
    oliveLeafMat.dispose();
    paleLeafMat.dispose();
  });

  const moteCount = 46;
  const motePositions = new Float32Array(moteCount * 3);
  const moteBase = [];
  for (let i = 0; i < moteCount; i += 1) {
    const mx = Math.sin(i * 12.7) * 0.5 * 26;
    const my = 0.8 + ((i * 1.37) % 6.8);
    const mz = 26 - ((i * 2.3) % 44);
    motePositions[i * 3] = mx;
    motePositions[i * 3 + 1] = my;
    motePositions[i * 3 + 2] = mz;
    moteBase.push({ mx, my, mz, phase: i * 0.9 });
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xfff8e6,
    size: 0.14,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const motePoints = new THREE.Points(moteGeo, moteMat);
  scene.add(motePoints);
  disposables.push(() => {
    moteGeo.dispose();
    moteMat.dispose();
  });

  const crabTextures = [1, 2, 3, 4].map((n) => {
    const t = loader.load(`/images/diorama-v2/crab_${n}.webp`);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
  disposables.push(() => crabTextures.forEach((t) => t.dispose()));

  const crabCoords = [
    { x: 2.5, z: 25.3, s: 0.45, phase: 0 },
    { x: 3.5, z: 24.7, s: 0.41, phase: 1 },
    { x: 4.3, z: 25.5, s: 0.43, phase: 2, flip: true },
    { x: 5.0, z: 24.9, s: 0.38, phase: 3 },
  ];
  const crabs = crabCoords.map((c) => {
    const group = new THREE.Group();
    const g = new THREE.PlaneGeometry(c.s, c.s);
    g.translate(0, c.s * 0.42, 0);
    const m = new THREE.MeshBasicMaterial({
      map: crabTextures[0],
      color: 0xd8bdb0,
      transparent: true,
      alphaTest: 0.02,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.renderOrder = Math.round((c.z + 200) * 10);
    if (c.flip) mesh.scale.x = -1;
    group.add(mesh);

    const sg = new THREE.CircleGeometry(c.s * 0.36, 12);
    sg.rotateX(-Math.PI / 2);
    const sm = new THREE.MeshBasicMaterial({
      color: 0x191b19,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(sg, sm);
    shadow.position.y = 0.01;
    group.add(shadow);

    group.position.set(c.x, 0.26, c.z);
    scene.add(group);
    disposables.push(() => {
      g.dispose();
      m.dispose();
      sg.dispose();
      sm.dispose();
    });
    return { group, mesh, mat: m, baseX: c.x, phase: c.phase };
  });

  const rockItem = createLowPolyCutout(loader, '/images/diorama-v2/rocks_tuft.webp', 1.25, {
    windSway: false,
    reflect: false,
    submerge: 0.05,
    wetRoots: false,
    maxAniso,
  });
  rockItem.group.position.set(5.4, 0.26, 25.1);
  rockItem.group.children.forEach((child) => {
    if (child.renderOrder >= 0) child.renderOrder = Math.round((25.1 + 200) * 10);
  });
  scene.add(rockItem.group);
  disposables.push(() => rockItem.dispose());

  const fishTextures = [1, 2, 3, 4].map((n) => {
    const t = loader.load(`/images/diorama-v2/fish_${n}.webp`);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
  disposables.push(() => fishTextures.forEach((t) => t.dispose()));

  const fishGeom = new THREE.PlaneGeometry(0.82, 0.82);
  const fishMat = new THREE.MeshBasicMaterial({
    map: fishTextures[0],
    transparent: true,
    alphaTest: 0.02,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const fishMesh = new THREE.Mesh(fishGeom, fishMat);
  fishMesh.position.set(0, -1, 16.4);
  fishMesh.renderOrder = Math.round((16.4 + 200) * 10);
  scene.add(fishMesh);
  disposables.push(() => {
    fishGeom.dispose();
    fishMat.dispose();
  });

  const leapRipples = [0, 1, 2].map((idx) => {
    const rg = new THREE.PlaneGeometry(1, 1);
    rg.rotateX(-Math.PI / 2);
    const rm = new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const rMesh = new THREE.Mesh(rg, rm);
    rMesh.position.set(0.4, 0.03, 18.2);
    scene.add(rMesh);
    disposables.push(() => {
      rg.dispose();
      rm.dispose();
    });
    return { mesh: rMesh, mat: rm, delay: idx * 0.16 };
  });

  const egretTextures = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
    const t = loader.load(`/images/diorama-v2/egret8_${n}.webp`);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
  disposables.push(() => egretTextures.forEach((t) => t.dispose()));

  const egretSpecs = [
    { y: 5.8, z: -8.0, scale: 1.65, speed: 2.2, offsetX: -14, phase: 0 },
    { y: 6.3, z: -14.0, scale: 1.45, speed: 2.05, offsetX: -20, phase: 3 },
    { y: 9.8, z: -24.0, scale: 1.75, speed: 2.15, offsetX: -12, phase: 1 },
    { y: 10.5, z: -28.0, scale: 1.55, speed: 2.05, offsetX: -16.5, phase: 4 },
    { y: 9.3, z: -22.0, scale: 1.65, speed: 2.2, offsetX: -7.5, phase: 6 },
    { y: 11.2, z: -36.0, scale: 1.38, speed: 1.95, offsetX: 4.0, phase: 2 },
    { y: 11.7, z: -40.0, scale: 1.28, speed: 1.9, offsetX: 0.8, phase: 5 },
    { y: 10.7, z: -34.0, scale: 1.35, speed: 2.0, offsetX: 7.2, phase: 7 },
  ];
  const egrets = egretSpecs.map((sp) => {
    const eg = new THREE.PlaneGeometry(sp.scale * (336 / 378), sp.scale);
    const em = new THREE.MeshBasicMaterial({
      map: egretTextures[0],
      transparent: true,
      alphaTest: 0.02,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(eg, em);
    mesh.renderOrder = Math.round((sp.z + 200) * 10);
    mesh.scale.x = -1;
    mesh.position.set(sp.offsetX, sp.y, sp.z);
    scene.add(mesh);
    disposables.push(() => {
      eg.dispose();
      em.dispose();
    });
    return { mesh, mat: em, ...sp };
  });

  let lastFishCycleIdx = -1;
  let splashedThisCycle = false;

  return {
    egretTextures,
    update(elapsed, cameraPos = null) {
      for (let i = 0; i < waterRibbons.length; i += 1) {
        const wr = waterRibbons[i];
        wr.mesh.position.x = wr.baseX + Math.sin(elapsed * 0.7 + wr.phase) * 0.65;
        wr.mesh.position.z = wr.baseZ + Math.cos(elapsed * 0.45 + wr.phase) * 0.35;
        wr.mat.opacity = 0.28 + (Math.sin(elapsed * 1.3 + wr.phase) * 0.5 + 0.5) * 0.32;
      }
      for (let i = 0; i < ambientRipples.length; i += 1) {
        const ar = ambientRipples[i];
        const t = ((elapsed + ar.offset) % ar.cycle) / ar.cycle;
        if (t < 0.55) {
          const n = t / 0.55;
          const s = 0.45 + n * 2.6;
          ar.mesh.scale.set(s, s, 1);
          ar.mat.opacity = Math.sin(n * Math.PI) * 0.42;
        } else {
          ar.mat.opacity = 0;
        }
      }

      const crabFrame = Math.floor(elapsed * 1.65) % 4;
      for (let i = 0; i < crabs.length; i += 1) {
        const c = crabs[i];
        c.mat.map = crabTextures[(crabFrame + c.phase) % 4];
        c.group.position.x = c.baseX + Math.sin(elapsed * 0.75 + c.phase * 1.7) * 0.18;
        c.mesh.rotation.z = Math.sin(elapsed * 3.2 + c.phase * 2.0) * 0.045;
      }
      wadingEgret1.group.rotation.z = Math.sin(elapsed * 1.2) * 0.025;
      wadingEgret2.group.rotation.z = Math.sin(elapsed * 1.05 + 1.8) * 0.025;

      const fishCycleIdx = Math.floor(elapsed / 4.2);
      if (fishCycleIdx !== lastFishCycleIdx) {
        lastFishCycleIdx = fishCycleIdx;
        splashedThisCycle = false;
      }
      const fishCycle = (elapsed % 4.2) / 4.2;
      let fishSplashed = false;
      if (fishCycle >= 0.27 && !splashedThisCycle) {
        splashedThisCycle = true;
        fishSplashed = true;
      }
      if (fishCycle < 0.34) {
        const t = fishCycle / 0.34;
        fishMesh.visible = true;
        fishMesh.position.x = -0.8 + t * 1.6;
        fishMesh.position.y = Math.sin(t * Math.PI) * 1.65 - 0.15;
        fishMat.map = fishTextures[Math.min(3, Math.floor(t * 4))];
        fishMat.opacity = Math.sin(t * Math.PI) * 1.3;
      } else {
        fishMesh.visible = false;
      }

      leapRipples.forEach((rp) => {
        const rt = fishCycle - 0.28 - rp.delay;
        if (rt > 0 && rt < 0.52) {
          const norm = rt / 0.52;
          const s = 0.6 + norm * 4.4;
          rp.mesh.scale.set(s, s, 1);
          rp.mat.opacity = (1 - norm) * 0.72;
        } else {
          rp.mat.opacity = 0;
        }
      });

      const egretFrame = Math.floor(elapsed * 12) % 8;
      let nearestEgretDist = 999;
      let nearestEgretX = 0;
      for (let i = 0; i < egrets.length; i += 1) {
        const eg = egrets[i];
        eg.mat.map = egretTextures[(egretFrame + eg.phase) % 8];
        const span = 44;
        const rawX = ((elapsed * eg.speed + eg.offsetX + span / 2) % span) - span / 2;
        eg.mesh.position.x = rawX;
        eg.mesh.position.y = eg.y + Math.sin(elapsed * 2.1 + eg.phase) * 0.18;
        if (cameraPos) {
          const d = Math.hypot(cameraPos.x - rawX, cameraPos.y - eg.mesh.position.y, cameraPos.z - eg.mesh.position.z);
          if (d < nearestEgretDist) {
            nearestEgretDist = d;
            nearestEgretX = rawX;
          }
        }
      }

      for (let i = 0; i < bobbingDriftwood.length; i += 1) {
        const d = bobbingDriftwood[i];
        d.item.group.position.set(
          d.baseX + Math.sin(elapsed * 0.55 + d.phase) * 0.05,
          Math.sin(elapsed * 1.35 + d.phase) * 0.012,
          d.baseZ + Math.cos(elapsed * 0.45 + d.phase) * 0.03
        );
        d.item.mesh.rotation.z = d.baseRotZ + Math.sin(elapsed * 1.1 + d.phase) * 0.035;
      }

      for (let i = 0; i < distantBirds.length; i += 1) {
        const b = distantBirds[i];
        const span = 38;
        const bx = ((elapsed * b.speed + b.x + span / 2) % span) - span / 2;
        const by = b.y + Math.sin(elapsed * 1.2 + b.phase) * 0.25;
        b.group.position.set(bx, by, b.z);
        const flap = Math.sin(elapsed * b.flapSpeed + b.phase) * 0.55;
        b.leftWing.rotation.z = -flap;
        b.rightWing.rotation.z = flap;
      }

      for (let i = 0; i < butterflies.length; i += 1) {
        const bf = butterflies[i];
        const t = elapsed * bf.speed + bf.phase;
        const bx = bf.cx + Math.sin(t) * bf.rx;
        const by = bf.cy + Math.sin(t * 2.1) * 0.35;
        const bz = bf.cz + Math.cos(t * 0.8) * bf.rz;
        bf.group.position.set(bx, by, bz);
        bf.group.rotation.y = Math.atan2(Math.cos(t) * bf.rx, -Math.sin(t * 0.8) * bf.rz * 0.8);
        const flap = Math.sin(elapsed * bf.flap + bf.phase) * 0.95;
        bf.leftWing.rotation.y = flap;
        bf.rightWing.rotation.y = -flap;
      }

      for (let i = 0; i < fishSchool.length; i += 1) {
        const fs = fishSchool[i];
        const ang = elapsed * fs.speed + fs.phase;
        const nx = Math.sin(ang) * fs.radiusX;
        const nz = fs.centerZ + Math.cos(ang * 0.7) * fs.radiusZ;
        const dx = Math.cos(ang) * fs.radiusX * fs.speed;
        const dz = -Math.sin(ang * 0.7) * fs.radiusZ * fs.speed * 0.7;
        fs.mesh.position.set(nx, 0.017, nz);
        fs.mesh.rotation.y = Math.atan2(dx, dz);
      }

      for (let i = 0; i < fallingLeaves.length; i += 1) {
        const fl = fallingLeaves[i];
        const y = fl.maxH - ((elapsed * fl.speed + fl.phase) % fl.maxH);
        fl.mesh.position.set(
          fl.baseX + Math.sin(elapsed * 1.2 + fl.phase) * 0.9,
          y,
          fl.baseZ + Math.cos(elapsed * 0.9 + fl.phase) * 0.4
        );
        fl.mesh.rotation.set(elapsed * 1.4 + fl.phase, elapsed * 1.9, Math.sin(elapsed + fl.phase));
      }

      const mPos = moteGeo.attributes.position;
      for (let i = 0; i < moteBase.length; i += 1) {
        const mb = moteBase[i];
        mPos.setXYZ(
          i,
          mb.mx + Math.sin(elapsed * 0.4 + mb.phase) * 0.55,
          mb.my + Math.cos(elapsed * 0.55 + mb.phase) * 0.32,
          mb.mz
        );
      }
      mPos.needsUpdate = true;

      const fishDist = cameraPos
        ? Math.hypot(cameraPos.x - fishMesh.position.x, cameraPos.y - 0.5, cameraPos.z - 16.4)
        : 999;
      const fishPan = cameraPos
        ? Math.max(-0.75, Math.min(0.75, (fishMesh.position.x - cameraPos.x) / 10.0))
        : 0;
      const egretPan = cameraPos
        ? Math.max(-0.75, Math.min(0.75, (nearestEgretX - cameraPos.x) / 14.0))
        : 0;

      return { egretFrame, fishSplashed, fishDist, fishPan, nearestEgretDist, egretPan };
    },
  };
}
