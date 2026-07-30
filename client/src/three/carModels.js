// Procedural car archetypes: each is a set of proportions/decorations layered on
// top of the same primitive-geometry construction used by the original car shape,
// so no model assets/GLTFs are needed for visual variety.
export const CAR_MODELS = {
  sedan: {
    label: 'Sedan',
    bodyWRatio: 0.82,
    noseWRatio: 0.5,
    noseTaper: 0.32,
    tailTaper: 0.12,
    bodyHeight: 0.5,
    wheelScale: 1,
    roofStyle: 'sedan',
    hasSpoiler: false,
    hasBedRail: false,
  },
  muscle: {
    label: 'Muscle',
    bodyWRatio: 0.9,
    noseWRatio: 0.62,
    noseTaper: 0.42,
    tailTaper: 0.1,
    bodyHeight: 0.38,
    wheelScale: 1.18,
    roofStyle: 'low',
    hasSpoiler: true,
    hasBedRail: false,
  },
  truck: {
    label: 'Truck',
    bodyWRatio: 0.94,
    noseWRatio: 0.8,
    noseTaper: 0.14,
    tailTaper: 0.04,
    bodyHeight: 0.78,
    wheelScale: 1.35,
    roofStyle: 'cab',
    hasSpoiler: false,
    hasBedRail: true,
  },
  compact: {
    label: 'Compact',
    bodyWRatio: 0.76,
    noseWRatio: 0.6,
    noseTaper: 0.4,
    tailTaper: 0.28,
    bodyHeight: 0.56,
    wheelScale: 0.85,
    roofStyle: 'bubble',
    hasSpoiler: false,
    hasBedRail: false,
  },
};

export const CAR_MODEL_IDS = Object.keys(CAR_MODELS);

export function getCarModel(id) {
  return CAR_MODELS[id] || CAR_MODELS[CAR_MODEL_IDS[0]];
}
