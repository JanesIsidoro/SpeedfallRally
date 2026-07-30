// Shared lane/track -> 3D world-space math, used by both the host and controller scenes.
// Each scene passes its own layout constants so visual placement can stay decoupled
// from the server's authoritative constants, mirroring the old 2D canvases' pattern.

export function laneToX(lane, { laneCount, laneWidth }) {
  const totalWidth = laneCount * laneWidth;
  return lane * laneWidth - totalWidth / 2 + laneWidth / 2;
}

// pos runs 0 (spawn, far away) -> 100+ (collision zone/near camera).
export function posToZ(pos, { trackLength }) {
  return -trackLength + (pos / 100) * trackLength;
}
