import * as THREE from 'three';

// Ports the exact body outline from the old drawCar.js 2D path (moveTo/lineTo/
// quadraticCurveTo are valid on THREE.Shape too) and extrudes it into a car body.
// bodyWRatio/noseWRatio/noseTaper/tailTaper let different model archetypes reuse
// this same construction with a different silhouette (boxy truck vs. tapered sedan).
export function buildCarBodyGeometry({
  w,
  h,
  bodyHeight = 0.5,
  bodyWRatio = 0.82,
  noseWRatio = 0.5,
  noseTaper = 0.32,
  tailTaper = 0.12,
}) {
  const bodyW = w * bodyWRatio;
  const noseW = w * noseWRatio;
  const front = -h * 0.5;
  const back = h * 0.5;

  const shape = new THREE.Shape();
  shape.moveTo(-noseW / 2, front);
  shape.lineTo(noseW / 2, front);
  shape.lineTo(bodyW / 2, front + h * noseTaper);
  shape.lineTo(bodyW / 2, back - h * tailTaper);
  shape.quadraticCurveTo(bodyW / 2, back, bodyW / 2 - h * 0.08, back);
  shape.lineTo(-(bodyW / 2 - h * 0.08), back);
  shape.quadraticCurveTo(-bodyW / 2, back, -bodyW / 2, back - h * tailTaper);
  shape.lineTo(-bodyW / 2, front + h * noseTaper);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: bodyHeight,
    bevelEnabled: false,
    curveSegments: 6,
  });
  // rotateX(-90deg) maps shape-Y (front=-h/2..back=+h/2) to world Z as z'=-y, which
  // puts the nose (y=-h/2) at +Z. Cars should face -Z (away from the camera, toward
  // oncoming obstacles which spawn at pos=0 -> z=-trackLength), so flip with rotateY.
  geometry.rotateX(-Math.PI / 2);
  geometry.center();
  geometry.rotateY(Math.PI);
  return geometry;
}

// Car dimensions are fixed per-view/per-model constants (not per-player), so share
// one geometry instance across every car of the same size+model instead of rebuilding.
const geometryCache = new Map();

export function getCarBodyGeometry(params) {
  const { w, h, bodyHeight = 0.5, bodyWRatio = 0.82, noseWRatio = 0.5, noseTaper = 0.32, tailTaper = 0.12 } = params;
  const key = [w, h, bodyHeight, bodyWRatio, noseWRatio, noseTaper, tailTaper].join(':');
  let geometry = geometryCache.get(key);
  if (!geometry) {
    geometry = buildCarBodyGeometry(params);
    geometryCache.set(key, geometry);
  }
  return geometry;
}
