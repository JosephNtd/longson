import * as THREE from 'three';

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBackSoft(t) {
  const c1 = 0.72;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function createTexturedPart(loader, url, height, { maxAniso = 8, zOrder = 1400 } = {}) {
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

export function buildVillageArchitecture({
  parentGroup,
  loader,
  maxAniso,
  disposables,
  stiltPos,
  nlPos,
}) {
  const timberLightMat = new THREE.MeshLambertMaterial({
    color: 0xc29a73,
    emissive: 0x3c2b1c,
    emissiveIntensity: 0.45,
    flatShading: true,
    transparent: true,
    opacity: 0,
  });
  const timberDarkMat = new THREE.MeshLambertMaterial({
    color: 0xa17c58,
    emissive: 0x2e2014,
    emissiveIntensity: 0.42,
    flatShading: true,
    transparent: true,
    opacity: 0,
  });
  const stoneMat = new THREE.MeshLambertMaterial({
    color: 0xcac6bd,
    emissive: 0x45433e,
    emissiveIntensity: 0.45,
    flatShading: true,
    transparent: true,
    opacity: 0,
  });
  disposables.push(() => {
    timberLightMat.dispose();
    timberDarkMat.dispose();
    stoneMat.dispose();
  });

  const makeStickCollector = (root, zBase) => {
    const sticks = [];
    const addStick = (w, h, d, x, y, z, { rotX = 0, rotY = 0, rotZ = 0, start = 0, end = 0.2, dropY = 1.4, mat = timberLightMat } = {}) => {
      const g = new THREE.BoxGeometry(w, h, d);
      const m = new THREE.Mesh(g, mat);
      m.position.set(x, y, z);
      m.rotation.set(rotX, rotY, rotZ);
      m.renderOrder = Math.round((zBase + z + 200) * 10);
      root.add(m);
      disposables.push(() => g.dispose());
      sticks.push({
        mesh: m,
        targetX: x,
        targetY: y,
        targetZ: z,
        baseRotX: rotX,
        baseRotY: rotY,
        baseRotZ: rotZ,
        isHorizontal: w > h * 1.4 || d > h * 1.4,
        sideSign: x >= 0 ? 1 : -1,
        start,
        end,
        dropY,
      });
      return m;
    };
    return { sticks, addStick };
  };

  const [stiltX, stiltY, stiltZ] = stiltPos;
  const stiltH = 4.25;
  const stiltOrder = Math.round((stiltZ + 200) * 10);

  const stiltFrameGroup = new THREE.Group();
  stiltFrameGroup.position.set(stiltX, stiltY, stiltZ - 0.12);
  parentGroup.add(stiltFrameGroup);

  const sf = makeStickCollector(stiltFrameGroup, stiltZ - 0.12);

  const buildHutMatchsticks = (cx, tOffset) => {
    const colsX = [cx - 1.25, cx - 0.42, cx + 0.42, cx + 1.25];
    const rowsZ = [-0.55, 0.55];
    let cIdx = 0;
    colsX.forEach((px) => {
      rowsZ.forEach((pz) => {
        sf.addStick(0.08, 1.42, 0.08, px, 0.71, pz, {
          start: tOffset + cIdx * 0.022,
          end: tOffset + 0.09 + cIdx * 0.022,
          dropY: 1.25,
          mat: timberDarkMat,
        });
        cIdx += 1;
      });
    });
    sf.addStick(2.68, 0.075, 0.08, cx, 1.42, 0.55, { start: tOffset + 0.20, end: tOffset + 0.28, dropY: 1.1, mat: timberLightMat });
    sf.addStick(2.68, 0.075, 0.08, cx, 1.42, -0.55, { start: tOffset + 0.23, end: tOffset + 0.31, dropY: 1.1, mat: timberLightMat });
    colsX.forEach((px, i) => {
      sf.addStick(0.07, 0.07, 1.22, px, 1.44, 0, {
        start: tOffset + 0.26 + i * 0.02,
        end: tOffset + 0.34 + i * 0.02,
        dropY: 1.0,
        mat: timberDarkMat,
      });
    });
    let uIdx = 0;
    [cx - 1.22, cx, cx + 1.22].forEach((px) => {
      rowsZ.forEach((pz) => {
        sf.addStick(0.075, 1.18, 0.075, px, 2.04, pz, {
          start: tOffset + 0.36 + uIdx * 0.025,
          end: tOffset + 0.45 + uIdx * 0.025,
          dropY: 1.2,
          mat: timberLightMat,
        });
        uIdx += 1;
      });
    });
    sf.addStick(2.62, 0.07, 0.075, cx, 2.64, 0.55, { start: tOffset + 0.54, end: tOffset + 0.62, dropY: 1.1, mat: timberDarkMat });
    sf.addStick(2.62, 0.07, 0.075, cx, 2.64, -0.55, { start: tOffset + 0.56, end: tOffset + 0.64, dropY: 1.1, mat: timberDarkMat });
    [cx - 1.18, cx, cx + 1.18].forEach((px, i) => {
      sf.addStick(0.065, 0.065, 0.95, px, 2.98, 0.32, {
        rotX: 0.72,
        start: tOffset + 0.64 + i * 0.03,
        end: tOffset + 0.73 + i * 0.03,
        dropY: 1.3,
        mat: timberLightMat,
      });
      sf.addStick(0.065, 0.065, 0.95, px, 2.98, -0.32, {
        rotX: -0.72,
        start: tOffset + 0.66 + i * 0.03,
        end: tOffset + 0.75 + i * 0.03,
        dropY: 1.3,
        mat: timberLightMat,
      });
    });
    sf.addStick(2.70, 0.075, 0.075, cx, 3.34, 0, { start: tOffset + 0.78, end: tOffset + 0.86, dropY: 1.4, mat: timberDarkMat });
  };

  buildHutMatchsticks(-1.95, 0.0);
  buildHutMatchsticks(1.95, 0.08);
  sf.addStick(1.45, 0.06, 0.07, 0.0, 1.46, 0.22, { start: 0.34, end: 0.44, dropY: 1.0, mat: timberLightMat });
  sf.addStick(1.45, 0.06, 0.07, 0.0, 1.46, -0.22, { start: 0.36, end: 0.46, dropY: 1.0, mat: timberLightMat });
  sf.addStick(0.055, 1.55, 0.055, -2.18, 0.72, 0.85, { rotX: -0.45, start: 0.44, end: 0.54, dropY: 1.0, mat: timberDarkMat });
  sf.addStick(0.055, 1.55, 0.055, -1.78, 0.72, 0.85, { rotX: -0.45, start: 0.46, end: 0.56, dropY: 1.0, mat: timberDarkMat });

  const stiltBasePart = createTexturedPart(loader, '/images/diorama-v3/v3_stilt_part_base.webp?v=1', stiltH, { maxAniso, zOrder: stiltOrder + 1 });
  const stiltWallsPart = createTexturedPart(loader, '/images/diorama-v3/v3_stilt_part_walls.webp?v=1', stiltH, { maxAniso, zOrder: stiltOrder + 2 });
  const stiltRoofLPart = createTexturedPart(loader, '/images/diorama-v3/v3_stilt_part_roof_l.webp?v=1', stiltH, { maxAniso, zOrder: stiltOrder + 3 });
  const stiltRoofRPart = createTexturedPart(loader, '/images/diorama-v3/v3_stilt_part_roof_r.webp?v=1', stiltH, { maxAniso, zOrder: stiltOrder + 4 });
  const stiltOutlinePart = createTexturedPart(loader, '/images/diorama-v3/v3_stilt_outline.webp?v=2', stiltH, { maxAniso, zOrder: stiltOrder + 6 });
  stiltOutlinePart.mesh.position.set(stiltX, stiltY, stiltZ + 0.14);
  parentGroup.add(stiltOutlinePart.mesh);
  disposables.push(() => stiltOutlinePart.dispose());
  [stiltBasePart, stiltWallsPart, stiltRoofLPart, stiltRoofRPart].forEach((p, i) => {
    p.mesh.position.set(stiltX, stiltY, stiltZ + (i + 1) * 0.02);
    parentGroup.add(p.mesh);
    disposables.push(() => p.dispose());
  });

  const [nlX, nlY, nlZ] = nlPos;
  const nlH = 6.35;
  const nlOrder = Math.round((nlZ + 200) * 10);

  const nlFrameGroup = new THREE.Group();
  nlFrameGroup.position.set(nlX, nlY, nlZ - 0.14);
  parentGroup.add(nlFrameGroup);

  const nf = makeStickCollector(nlFrameGroup, nlZ - 0.14);
  nf.addStick(7.4, 0.56, 1.4, -1.65, 0.28, 0, { start: 0.0, end: 0.12, dropY: 0.5, mat: stoneMat });
  nf.addStick(3.3, 0.56, 1.4, 3.85, 0.28, 0, { start: 0.05, end: 0.16, dropY: 0.5, mat: stoneMat });
  [0, 1, 2, 3].forEach((stepIdx) => {
    nf.addStick(1.55, 0.14, 0.26, -1.6, 0.07 + stepIdx * 0.13, 1.05 - stepIdx * 0.18, {
      start: 0.08 + stepIdx * 0.03,
      end: 0.17 + stepIdx * 0.03,
      dropY: 0.45,
      mat: stoneMat,
    });
  });

  const mainColsX = [-5.0, -3.9, -2.8, -1.6, -0.4, 0.8, 2.0, 3.2, 4.4];
  mainColsX.forEach((px, i) => {
    nf.addStick(0.11, 2.05, 0.11, px, 1.58, 0.55, {
      start: 0.18 + i * 0.025,
      end: 0.30 + i * 0.025,
      dropY: 1.45,
      mat: timberLightMat,
    });
    nf.addStick(0.11, 2.05, 0.11, px, 1.58, -0.55, {
      start: 0.20 + i * 0.025,
      end: 0.32 + i * 0.025,
      dropY: 1.45,
      mat: timberDarkMat,
    });
  });

  nf.addStick(9.8, 0.11, 0.12, -0.3, 2.64, 0.55, { start: 0.44, end: 0.54, dropY: 1.2, mat: timberDarkMat });
  nf.addStick(9.8, 0.11, 0.12, -0.3, 2.64, -0.55, { start: 0.47, end: 0.57, dropY: 1.2, mat: timberDarkMat });
  mainColsX.forEach((px, i) => {
    nf.addStick(0.09, 0.10, 1.25, px, 2.68, 0, {
      start: 0.50 + i * 0.015,
      end: 0.59 + i * 0.015,
      dropY: 1.1,
      mat: timberLightMat,
    });
  });

  [2.55, 3.55, 4.55].forEach((px, i) => {
    nf.addStick(0.10, 1.45, 0.10, px, 3.44, 0.42, { start: 0.58 + i * 0.03, end: 0.69 + i * 0.03, dropY: 1.35, mat: timberLightMat });
    nf.addStick(0.10, 1.45, 0.10, px, 3.44, -0.42, { start: 0.60 + i * 0.03, end: 0.71 + i * 0.03, dropY: 1.35, mat: timberDarkMat });
  });
  nf.addStick(2.4, 0.10, 0.11, 3.55, 4.18, 0.42, { start: 0.70, end: 0.78, dropY: 1.2, mat: timberDarkMat });

  [-4.2, -2.5, -0.8, 0.9].forEach((px, i) => {
    nf.addStick(0.09, 0.09, 1.65, px, 3.42, 0.42, { rotX: 0.56, start: 0.72 + i * 0.03, end: 0.82 + i * 0.03, dropY: 1.4, mat: timberLightMat });
    nf.addStick(0.09, 0.09, 1.65, px, 3.42, -0.42, { rotX: -0.56, start: 0.74 + i * 0.03, end: 0.84 + i * 0.03, dropY: 1.4, mat: timberLightMat });
  });
  nf.addStick(6.2, 0.11, 0.11, -1.65, 4.02, 0, { start: 0.84, end: 0.94, dropY: 1.5, mat: timberDarkMat });
  nf.addStick(2.5, 0.10, 0.10, 3.55, 4.72, 0, { start: 0.88, end: 0.96, dropY: 1.5, mat: timberDarkMat });

  const nlPlinthPart = createTexturedPart(loader, '/images/diorama-v3/v3_nl_part_plinth.webp?v=1', nlH, { maxAniso, zOrder: nlOrder + 1 });
  const nlWallsPart = createTexturedPart(loader, '/images/diorama-v3/v3_nl_part_walls.webp?v=1', nlH, { maxAniso, zOrder: nlOrder + 2 });
  const nlRoof1Part = createTexturedPart(loader, '/images/diorama-v3/v3_nl_part_roof1.webp?v=1', nlH, { maxAniso, zOrder: nlOrder + 3 });
  const nlRoof2Part = createTexturedPart(loader, '/images/diorama-v3/v3_nl_part_roof2.webp?v=1', nlH, { maxAniso, zOrder: nlOrder + 4 });
  const nlRoof3Part = createTexturedPart(loader, '/images/diorama-v3/v3_nl_part_roof3.webp?v=1', nlH, { maxAniso, zOrder: nlOrder + 5 });
  const nlOutlinePart = createTexturedPart(loader, '/images/diorama-v3/v3_nl_outline.webp?v=2', nlH, { maxAniso, zOrder: nlOrder + 7 });
  nlOutlinePart.mesh.position.set(nlX, nlY, nlZ + 0.14);
  parentGroup.add(nlOutlinePart.mesh);
  disposables.push(() => nlOutlinePart.dispose());
  [nlPlinthPart, nlWallsPart, nlRoof1Part, nlRoof2Part, nlRoof3Part].forEach((p, i) => {
    p.mesh.position.set(nlX, nlY, nlZ + (i + 1) * 0.02);
    parentGroup.add(p.mesh);
    disposables.push(() => p.dispose());
  });

  const updateStickGroup = (sticks, localP, dismantleP, revealAlpha) => {
    for (let i = 0; i < sticks.length; i += 1) {
      const s = sticks[i];
      const tIn = Math.max(0, Math.min(1, (localP - s.start) / Math.max(0.001, s.end - s.start)));
      if (tIn <= 0.005 || revealAlpha <= 0.005) {
        s.mesh.visible = false;
        continue;
      }

      const revStart = Math.max(0, (1.0 - s.end) * 0.65);
      const tOut = dismantleP > 0
        ? Math.max(0, Math.min(1, (dismantleP - revStart) / 0.35))
        : 0;

      if (tOut >= 0.995) {
        s.mesh.visible = false;
        continue;
      }

      s.mesh.visible = true;
      const eIn = easeOutBackSoft(tIn);
      const eOut = easeOutCubic(tOut);

      const inTilt = (1 - easeOutCubic(tIn)) * 0.14 * s.sideSign;
      const inSlideX = s.isHorizontal ? (1 - easeOutCubic(tIn)) * 0.25 * s.sideSign : 0;
      const inScale = 0.45 + 0.55 * easeOutCubic(Math.min(1, tIn * 1.8));

      const outArcY = Math.sin(eOut * Math.PI) * 0.42 - eOut * 0.65;
      const outSpreadX = eOut * 0.55 * s.sideSign;
      const outSpreadZ = eOut * 0.35;
      const outTiltZ = eOut * 0.38 * -s.sideSign;
      const outScale = Math.max(0.01, 1.0 - Math.pow(eOut, 1.5));

      s.mesh.position.set(
        s.targetX + inSlideX + outSpreadX,
        s.targetY + s.dropY * (1 - eIn) + outArcY,
        s.targetZ + outSpreadZ
      );
      s.mesh.rotation.set(
        s.baseRotX + eOut * 0.22,
        s.baseRotY,
        s.baseRotZ + inTilt + outTiltZ
      );
      s.mesh.scale.setScalar(inScale * outScale);
    }
  };

  const updateDropPart = (part, baseY, progress, start, end, dropY, revealAlpha) => {
    const t = Math.max(0, Math.min(1, (progress - start) / Math.max(0.001, end - start)));
    if (t <= 0.005 || revealAlpha <= 0.005) {
      part.mesh.visible = false;
      return;
    }
    part.mesh.visible = true;
    const e = easeOutBackSoft(t);
    part.mesh.position.y = baseY + dropY * (1 - e);
    part.mat.opacity = Math.min(1, t * 3.0) * revealAlpha;
  };

  let nlOutOp = 0;
  let stiltOutOp = 0;

  return {
    update(buildProgress, revealAlpha, highlightId = null) {
      timberLightMat.opacity = revealAlpha;
      timberDarkMat.opacity = revealAlpha;
      stoneMat.opacity = revealAlpha;

      const sfP = Math.max(0, Math.min(1, (buildProgress - 0.01) / 0.26));
      const sfOut = Math.max(0, Math.min(1, (buildProgress - 0.40) / 0.12));
      updateStickGroup(sf.sticks, sfP, sfOut, revealAlpha);
      updateDropPart(stiltBasePart, stiltY, buildProgress, 0.25, 0.32, 0.18, revealAlpha);
      updateDropPart(stiltWallsPart, stiltY, buildProgress, 0.28, 0.36, 0.32, revealAlpha);
      updateDropPart(stiltRoofLPart, stiltY, buildProgress, 0.35, 0.42, 1.35, revealAlpha);
      updateDropPart(stiltRoofRPart, stiltY, buildProgress, 0.39, 0.46, 1.45, revealAlpha);

      const nfP = Math.max(0, Math.min(1, (buildProgress - 0.44) / 0.24));
      const nfOut = Math.max(0, Math.min(1, (buildProgress - 0.78) / 0.18));
      updateStickGroup(nf.sticks, nfP, nfOut, revealAlpha);
      updateDropPart(nlPlinthPart, nlY, buildProgress, 0.65, 0.72, 0.16, revealAlpha);
      updateDropPart(nlWallsPart, nlY, buildProgress, 0.69, 0.77, 0.35, revealAlpha);
      updateDropPart(nlRoof1Part, nlY, buildProgress, 0.76, 0.84, 1.55, revealAlpha);
      updateDropPart(nlRoof2Part, nlY, buildProgress, 0.83, 0.91, 1.90, revealAlpha);
      updateDropPart(nlRoof3Part, nlY, buildProgress, 0.90, 0.98, 2.05, revealAlpha);

      const nlTarget = highlightId === 'hs-nha-lon' && buildProgress > 0.78 ? 0.95 * revealAlpha : 0;
      const stiltTarget = highlightId === 'hs-stilt' && buildProgress > 0.45 ? 0.95 * revealAlpha : 0;
      nlOutOp += (nlTarget - nlOutOp) * 0.2;
      stiltOutOp += (stiltTarget - stiltOutOp) * 0.2;
      nlOutlinePart.mesh.visible = nlOutOp > 0.01;
      nlOutlinePart.mat.opacity = nlOutOp;
      stiltOutlinePart.mesh.visible = stiltOutOp > 0.01;
      stiltOutlinePart.mat.opacity = stiltOutOp;
    },
  };
}
