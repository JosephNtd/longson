import * as THREE from 'three';
import { createLowPolyCutout } from './cutout';

export function buildGheSamFleet({
  scene,
  loader,
  maxAniso,
  disposables,
  riverPaths,
  ringTex,
  egretTextures,
  windTargets,
}) {
  const guideEgretGeo = new THREE.PlaneGeometry(2.1 * (336 / 378), 2.1);
  const guideEgretMat = new THREE.MeshBasicMaterial({
    map: egretTextures[0],
    transparent: true,
    alphaTest: 0.02,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const guideEgretMesh = new THREE.Mesh(guideEgretGeo, guideEgretMat);
  guideEgretMesh.scale.x = -1;
  guideEgretMesh.visible = false;
  scene.add(guideEgretMesh);
  disposables.push(() => {
    guideEgretGeo.dispose();
    guideEgretMat.dispose();
  });
  const guideEgretCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-12.0, 7.6, -16.0),
    new THREE.Vector3(-1.5, 6.2, -24.0),
    new THREE.Vector3(8.0, 5.2, -32.0),
    new THREE.Vector3(18.0, 6.4, -40.0),
  ]);
  const guideEgretPos = new THREE.Vector3();

  const wakeCanvas = document.createElement('canvas');
  wakeCanvas.width = 256;
  wakeCanvas.height = 128;
  const wCtx = wakeCanvas.getContext('2d');
  wCtx.clearRect(0, 0, 256, 128);
  const wGrad = wCtx.createLinearGradient(256, 64, 0, 64);
  wGrad.addColorStop(0.0, 'rgba(245, 241, 232, 0.85)');
  wGrad.addColorStop(0.55, 'rgba(245, 241, 232, 0.42)');
  wGrad.addColorStop(1.0, 'rgba(245, 241, 232, 0.0)');
  wCtx.strokeStyle = wGrad;
  wCtx.lineCap = 'round';
  wCtx.lineWidth = 10;
  wCtx.beginPath();
  wCtx.moveTo(246, 64);
  wCtx.quadraticCurveTo(130, 32, 12, 16);
  wCtx.moveTo(246, 64);
  wCtx.quadraticCurveTo(130, 96, 12, 112);
  wCtx.stroke();
  wCtx.lineWidth = 5;
  wCtx.beginPath();
  wCtx.moveTo(234, 64);
  wCtx.quadraticCurveTo(135, 48, 34, 38);
  wCtx.moveTo(234, 64);
  wCtx.quadraticCurveTo(135, 80, 34, 90);
  wCtx.stroke();
  const wakeTex = new THREE.CanvasTexture(wakeCanvas);
  wakeTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(() => wakeTex.dispose());

  const loadBoatFrames = (prefix) =>
    [1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
      const t = loader.load(`/images/diorama-v3/${prefix}_${n}.webp`);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      return t;
    });
  const boat1Frames = loadBoatFrames('boat1');
  const boat2Frames = loadBoatFrames('boat2');
  const boat3Frames = loadBoatFrames('boat3');
  disposables.push(() => {
    boat1Frames.forEach((t) => t.dispose());
    boat2Frames.forEach((t) => t.dispose());
    boat3Frames.forEach((t) => t.dispose());
  });

  const mainRiverCurve = riverPaths[0].curve;
  const fleetSpecs = [
    { file: 'boat1_1.webp', frames: boat1Frames, h: 3.95, tOffset: -0.055, lat: 0.7, submergeFrac: 0.05, phase: 0.0, frameOffset: 0 },
    { file: 'boat2_1.webp', frames: boat2Frames, h: 3.55, tOffset: 0.005, lat: -1.8, submergeFrac: 0.085, phase: 1.3, frameOffset: 3 },
    { file: 'boat3_1.webp', frames: boat3Frames, h: 3.35, tOffset: 0.055, lat: 1.6, submergeFrac: 0.085, phase: 2.5, frameOffset: 5 },
    { file: 'boat2_1.webp', frames: boat2Frames, h: 3.1, tOffset: 0.105, lat: -1.5, submergeFrac: 0.085, phase: 3.8, frameOffset: 7 },
    { file: 'boat3_1.webp', frames: boat3Frames, h: 2.85, tOffset: 0.155, lat: 1.1, submergeFrac: 0.085, phase: 5.0, frameOffset: 2 },
  ];
  const boatPos = new THREE.Vector3();
  const boatAhead = new THREE.Vector3();

  const hullShCanvas = document.createElement('canvas');
  hullShCanvas.width = 128;
  hullShCanvas.height = 64;
  const hsCtx = hullShCanvas.getContext('2d');
  const hsGrad = hsCtx.createRadialGradient(64, 32, 6, 64, 32, 60);
  hsGrad.addColorStop(0.0, 'rgba(25, 27, 25, 0.34)');
  hsGrad.addColorStop(0.6, 'rgba(25, 27, 25, 0.14)');
  hsGrad.addColorStop(1.0, 'rgba(25, 27, 25, 0.0)');
  hsCtx.fillStyle = hsGrad;
  hsCtx.fillRect(0, 0, 128, 64);
  const hullShTex = new THREE.CanvasTexture(hullShCanvas);
  hullShTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(() => hullShTex.dispose());

  const gheSamFleet = fleetSpecs.map((spec) => {
    const item = createLowPolyCutout(loader, `/images/diorama-v3/${spec.file}`, spec.h, {
      flipX: true,
      windSway: true,
      windAmp: 0.045,
      windSpeed: 1.55,
      windPhase: spec.phase,
      reflect: false,
      ringTex: null,
      submerge: spec.h * spec.submergeFrac,
      wetRoots: true,
      alphaCutout: false,
      maxAniso,
    });

    const shGeo = new THREE.PlaneGeometry(spec.h * 1.1, spec.h * 0.36);
    shGeo.rotateX(-Math.PI / 2);
    const shMat = new THREE.MeshBasicMaterial({
      map: hullShTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const hullShadow = new THREE.Mesh(shGeo, shMat);
    hullShadow.position.set(0.0, 0.015, -0.06);
    hullShadow.renderOrder = -3;
    item.group.add(hullShadow);

    const foamGeo = new THREE.PlaneGeometry(spec.h * 1.12, spec.h * 0.12);
    foamGeo.rotateX(-Math.PI / 2);
    const foamMat = new THREE.MeshBasicMaterial({
      map: wakeTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const waterlineFoam = new THREE.Mesh(foamGeo, foamMat);
    waterlineFoam.position.set(spec.h * 0.08, 0.02, 0.03);
    waterlineFoam.rotation.y = Math.PI;
    waterlineFoam.renderOrder = -2;
    item.group.add(waterlineFoam);

    const wg = new THREE.PlaneGeometry(spec.h * 1.4, spec.h * 0.54);
    wg.rotateX(-Math.PI / 2);
    const wm = new THREE.MeshBasicMaterial({
      map: wakeTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const wakeMesh = new THREE.Mesh(wg, wm);
    wakeMesh.position.set(spec.h * 0.62, 0.022, 0.08);
    wakeMesh.rotation.y = Math.PI;
    wakeMesh.renderOrder = -2;
    item.group.add(wakeMesh);

    const bwGeo = new THREE.PlaneGeometry(1, 1);
    bwGeo.rotateX(-Math.PI / 2);
    const bwMat = new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const bowWave = new THREE.Mesh(bwGeo, bwMat);
    bowWave.position.set(-spec.h * 0.42, 0.024, 0.04);
    bowWave.renderOrder = -2;
    item.group.add(bowWave);

    item.group.visible = false;
    disposables.push(() => {
      shGeo.dispose();
      shMat.dispose();
      foamGeo.dispose();
      foamMat.dispose();
      wg.dispose();
      wm.dispose();
      bwGeo.dispose();
      bwMat.dispose();
    });

    scene.add(item.group);
    disposables.push(() => item.dispose());
    if (item.windUniforms) windTargets.push(item.windUniforms);
    return { item, hullShadow, shMat, waterlineFoam, foamMat, wakeMesh, wakeMat: wm, bowWave, bwMat, ...spec };
  });

  return {
    hullShTex,
    update(elapsed, egretFrame, { egretZoneAlpha, fleetReveal, fleetProgress, cameraPos }) {
      if (egretZoneAlpha > 0.01) {
        const cycle = (elapsed * 0.11) % 1;
        guideEgretMesh.visible = true;
        guideEgretCurve.getPointAt(cycle, guideEgretPos);
        guideEgretMesh.position.set(
          guideEgretPos.x,
          guideEgretPos.y + Math.sin(elapsed * 3.2) * 0.16,
          guideEgretPos.z
        );
        guideEgretMat.map = egretTextures[egretFrame];
        guideEgretMat.opacity = Math.sin(cycle * Math.PI) * egretZoneAlpha;
        guideEgretMesh.renderOrder = Math.round((guideEgretPos.z + 200) * 10);
      } else {
        guideEgretMesh.visible = false;
      }

      const currentDrift = Math.sin(elapsed * 0.35) * 0.008;
      const leadRiverT = 0.43 + fleetProgress * 0.16 + currentDrift;
      for (let i = 0; i < gheSamFleet.length; i += 1) {
        const b = gheSamFleet[i];
        if (fleetReveal <= 0.005) {
          b.item.group.visible = false;
          continue;
        }
        b.item.group.visible = true;
        b.item.mat.opacity = fleetReveal;
        b.shMat.opacity = 0.22 * fleetReveal;
        b.foamMat.opacity = 0.72 * fleetReveal;
        if (b.frames) {
          const boatFrame = (Math.floor(elapsed * 9) + b.frameOffset) % 8;
          b.item.mat.map = b.frames[boatFrame];
        }

        const bt = Math.max(0.08, Math.min(0.95, leadRiverT + b.tOffset));
        mainRiverCurve.getPointAt(bt, boatPos);
        mainRiverCurve.getPointAt(Math.min(0.98, bt + 0.015), boatAhead);
        const tx = boatAhead.x - boatPos.x;
        const tz = boatAhead.z - boatPos.z;
        const tLen = Math.hypot(tx, tz) || 1;
        const nx = -tz / tLen;
        const nz = tx / tLen;

        const wx = boatPos.x + nx * b.lat;
        const wz = boatPos.z + nz * b.lat;
        const bobY = Math.sin(elapsed * 1.45 + b.phase) * 0.028;
        b.item.group.position.set(wx, bobY, wz);
        const tangentYaw = Math.atan2(tz, -tx);
        const riverYaw = Math.max(-0.35, Math.min(0.35, tangentYaw * 0.42));
        const camYaw = cameraPos
          ? Math.atan2(cameraPos.x - wx, Math.max(4.5, cameraPos.z - wz))
          : 0;
        b.item.group.rotation.y = Math.max(-0.68, Math.min(0.68, riverYaw * 0.35 + camYaw * 0.65));
        b.item.group.rotation.z = Math.sin(elapsed * 1.15 + b.phase) * 0.02;

        const wakePulse = 0.9 + Math.sin(elapsed * 2.2 + b.phase) * 0.1;
        b.wakeMesh.scale.set(wakePulse, 1, 0.94 + Math.cos(elapsed * 1.9 + b.phase) * 0.06);
        b.wakeMat.opacity = (0.44 + (Math.sin(elapsed * 2.0 + b.phase) * 0.5 + 0.5) * 0.22) * fleetReveal;

        const bowT = (elapsed * 0.42 + b.phase * 0.25) % 1;
        const bwScale = 0.65 + bowT * 2.1;
        b.bowWave.scale.set(bwScale * 1.3, bwScale * 0.55, 1);
        b.bwMat.opacity = Math.sin(bowT * Math.PI) * 0.42 * fleetReveal;

        const bOrder = Math.round((wz + 200) * 10);
        b.item.group.children.forEach((child) => {
          if (child.renderOrder >= 0) child.renderOrder = bOrder;
        });
      }
    },
  };
}
