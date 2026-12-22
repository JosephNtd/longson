import * as THREE from 'three';

export function createLowPolyCutout(
  loader,
  url,
  height,
  {
    flipX = false,
    windSway = true,
    windAmp = 0.08,
    windSpeed = 1.25,
    windPhase = 0,
    reflect = true,
    ringTex = null,
    ringScale = 0.62,
    submerge = 0.34,
    footOffsets = null,
    wetRoots = true,
    maxAniso = 8,
    alphaCutout = true,
  } = {}
) {
  const group = new THREE.Group();
  const ySegs = windSway ? 10 : 1;
  const geom = new THREE.PlaneGeometry(height, height, 1, ySegs);
  geom.translate(0, height / 2, 0);

  const ringMeshes = [];
  const ringBases = [];

  const tex = loader.load(url, (loaded) => {
    const img = loaded.image;
    if (img && img.width && img.height) {
      const aspect = img.width / img.height;
      mesh.scale.x = flipX ? -aspect : aspect;
      if (refMesh) {
        refMesh.scale.x = flipX ? -aspect : aspect;
      }
      if (ringMeshes.length > 0) {
        const totalW = height * aspect;
        const perRingW = footOffsets ? totalW * 0.34 : totalW * ringScale;
        const perRingD = perRingW * 0.34;
        ringMeshes.forEach((rm, i) => {
          rm.scale.set(perRingW, perRingD, 1);
          ringBases[i] = { sx: perRingW, sy: perRingD };
        });
      }
    }
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: !alphaCutout,
    alphaTest: alphaCutout ? 0.42 : 0.02,
    depthWrite: alphaCutout,
    side: THREE.DoubleSide,
  });

  let windUniforms = null;
  if (windSway || wetRoots) {
    windUniforms = {
      uTime: { value: 0 },
      uWindAmp: { value: windSway ? windAmp : 0 },
      uWindSpeed: { value: windSpeed },
      uWindPhase: { value: windPhase },
    };
    mat.onBeforeCompile = (shader) => {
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
           uniform float uWindPhase;
           varying float vRootUvY;
           varying float vRootUvX;
           varying float vWorldY;
           varying vec2 vWorldXZ;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vRootUvY = uv.y;
           vRootUvX = uv.x;
           float canopyMask = smoothstep(0.35, 0.96, uv.y);
           float sway = sin(uTime * uWindSpeed + uWindPhase + uv.y * 2.2) * uWindAmp * canopyMask;
           transformed.x += sway;
           vec4 wp = modelMatrix * vec4(transformed, 1.0);
           vWorldY = wp.y;
           vWorldXZ = wp.xz;`
        );
      if (wetRoots) {
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vRootUvY;\nvarying float vRootUvX;\nvarying float vWorldY;\nvarying vec2 vWorldXZ;')
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
             float edgeWave = sin(vRootUvX * 16.0 + vWorldXZ.x * 1.6 + vWorldXZ.y * 1.2) * 0.11;
             float hAbove = vWorldY + edgeWave;
             float wetMask = mix(0.66, 1.0, smoothstep(0.02, 0.44, hAbove));
             float meniscusFade = smoothstep(0.0, 0.18, hAbove);
             diffuseColor.rgb *= wetMask;
             diffuseColor.a *= meniscusFade;`
          );
      }
    };
  }

  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.y = -submerge;
  group.add(mesh);

  let refMesh = null;
  let refGeom = null;
  let refMat = null;
  if (reflect) {
    refGeom = new THREE.PlaneGeometry(height, height * 0.46);
    refGeom.translate(0, height * 0.23, 0);
    refGeom.rotateX(Math.PI / 2);
    refMat = new THREE.MeshBasicMaterial({
      map: tex,
      color: 0x191b19,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    refMesh = new THREE.Mesh(refGeom, refMat);
    refMesh.position.y = 0.014;
    refMesh.renderOrder = -3;
    group.add(refMesh);
  }

  let ringGeom = null;
  let ringMat = null;
  if (ringTex) {
    ringGeom = new THREE.PlaneGeometry(1, 1);
    ringGeom.rotateX(-Math.PI / 2);
    ringMat = new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    const offsets = footOffsets || [0];
    offsets.forEach((ox) => {
      const rm = new THREE.Mesh(ringGeom, ringMat);
      rm.position.set(ox, 0.022, 0.1);
      rm.renderOrder = -1;
      group.add(rm);
      ringMeshes.push(rm);
      ringBases.push({ sx: 1, sy: 1 });
    });
  }

  return {
    group,
    mesh,
    mat,
    refMat,
    windUniforms,
    ringMeshes,
    ringBases,
    phase: windPhase,
    dispose() {
      geom.dispose();
      mat.dispose();
      tex.dispose();
      if (refGeom) refGeom.dispose();
      if (refMat) refMat.dispose();
      if (ringGeom) ringGeom.dispose();
      if (ringMat) ringMat.dispose();
    },
  };
}
